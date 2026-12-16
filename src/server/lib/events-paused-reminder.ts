import { and, asc, eq, gt, gte, inArray, isNull, lt, lte, max, or, sql } from "drizzle-orm";

import { effectivePlan } from "@/lib/billing/entitlements";
import { getSubscriptionMode } from "@/lib/billing/plans";
import { getActivePromo } from "@/lib/billing/promo";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { subscription, user, weeklySummaryEmail } from "@/server/db/schema";

import { nextEventCountReset } from "./event-usage";
import {
  sendEventsPausedReminder,
  type SendEventsPausedReminderInput,
} from "./notifications/events-paused-reminder";
import { isSuppressedSql } from "./notifications/suppression";

import type { Plan, SubscriptionMode } from "@/lib/billing/plans";
import type { Promo } from "@/lib/billing/promo";

const log = logger.child({ component: "events-paused-reminder" });

const HOUR_MS = 60 * 60 * 1000;
/** How long after tracking pauses the reminder goes out, so the dropped count means something. */
export const PAUSED_REMINDER_DELAY_MS = 72 * HOUR_MS;
/** Held plus dropped clicks before an account is reminded. */
export const PAUSED_REMINDER_MIN_DROPPED = 100;
/** No reminder within this long of a weekly summary, so no one gets two in a day. */
export const PAUSED_REMINDER_SUMMARY_GAP_MS = 24 * HOUR_MS;
const PAUSED_REMINDER_MAX_SENDS = 100;
const BATCH_SIZE = 100;

// mysql2 returns `exists (...)` as 0 or 1.
const isTrue = (value: number | string) => Number(value) === 1;

// Event counters reset at the start of the month in UTC (the Workers clock).
const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

export type PausedReminderCandidate = {
  email: string | null;
  plan: Plan;
  subscriptionMode: SubscriptionMode;
  banned: boolean | null;
  restrictedAt: Date | null;
  deletedAt: Date | null;
  productEmailsEnabled: boolean;
  /** The address has an active hard bounce or complaint. */
  emailSuppressed: boolean;
  heldEventCount: number;
  droppedEventCount: number | null;
  eventTrackingPausedAt: Date | null;
  pausedReminderSentAt: Date | null;
  promoNoticeSentFor: string | null;
  /** When the latest weekly summary for the account was claimed, if any. */
  lastWeeklySummaryAt: Date | null;
};

/**
 * Whether an account is due this month's paused-tracking reminder: a Free account whose upgrade
 * is a new checkout, paused this month at least 72 hours ago with 100+ clicks held or dropped, that can be
 * emailed, hasn't had the reminder this month or a weekly summary in the last day, and hasn't
 * just had the promo notice (`promo`, the running one) saying the same thing.
 */
export function isPausedReminderDue(
  candidate: PausedReminderCandidate,
  promo: Promo | null,
  now: Date,
): boolean {
  const pausedAt = candidate.eventTrackingPausedAt;
  const month = monthStart(now);
  if (!candidate.email || !pausedAt) return false;
  if (pausedAt < month || now.getTime() - pausedAt.getTime() < PAUSED_REMINDER_DELAY_MS) {
    return false;
  }
  if (candidate.pausedReminderSentAt && candidate.pausedReminderSentAt >= month) return false;
  if (
    candidate.lastWeeklySummaryAt &&
    now.getTime() - candidate.lastWeeklySummaryAt.getTime() < PAUSED_REMINDER_SUMMARY_GAP_MS
  ) {
    return false;
  }
  if (promo && candidate.promoNoticeSentFor === promo.code) return false;
  return (
    candidate.plan === "free" &&
    candidate.subscriptionMode === "checkout" &&
    candidate.heldEventCount + (candidate.droppedEventCount ?? 0) >= PAUSED_REMINDER_MIN_DROPPED &&
    !candidate.banned &&
    !candidate.restrictedAt &&
    !candidate.deletedAt &&
    candidate.productEmailsEnabled &&
    !candidate.emailSuppressed
  );
}

type SendReminder = (input: SendEventsPausedReminderInput) => Promise<boolean>;

/**
 * Emails each due account its one reminder for the month, up to 100 per run. Each account is
 * claimed (`pausedReminderSentAt` set while not yet set this month) before its email goes out, so
 * overlapping runs can't both send; the claim is reverted only when the send is rejected, so the
 * next run retries it.
 */
export async function sendEventsPausedReminders({
  now = new Date(),
  send = sendEventsPausedReminder,
  maxSends = PAUSED_REMINDER_MAX_SENDS,
}: { now?: Date; send?: SendReminder; maxSends?: number } = {}) {
  const counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
  const month = monthStart(now);
  const promo = getActivePromo(now);
  const resetsAt = nextEventCountReset(now);
  const notSentThisMonth = or(
    isNull(user.pausedReminderSentAt),
    lt(user.pausedReminderSentAt, month),
  );
  let cursor = "";

  while (counts.sent < maxSends) {
    // The pause index bounds the scan to accounts paused this month; the rest of the rules are
    // applied by isPausedReminderDue so they live in one place.
    const rows = await db
      .select({
        id: user.id,
        email: user.email,
        banned: user.banned,
        restrictedAt: user.restrictedAt,
        deletedAt: user.deletedAt,
        productEmailsEnabled: user.productEmailsEnabled,
        heldEventCount: user.heldEventCount,
        droppedEventCount: user.droppedEventCount,
        eventTrackingPausedAt: user.eventTrackingPausedAt,
        pausedReminderSentAt: user.pausedReminderSentAt,
        promoNoticeSentFor: user.promoNoticeSentFor,
        planGracePlan: user.planGracePlan,
        planGraceEndsAt: user.planGraceEndsAt,
        planGraceReason: user.planGraceReason,
        subscription,
        emailSuppressed: isSuppressedSql(user.email).mapWith(isTrue),
      })
      .from(user)
      .leftJoin(subscription, eq(subscription.userId, user.id))
      .where(
        and(
          gt(user.id, cursor),
          gte(user.eventTrackingPausedAt, month),
          lte(user.eventTrackingPausedAt, new Date(now.getTime() - PAUSED_REMINDER_DELAY_MS)),
          gte(
            sql`${user.heldEventCount} + coalesce(${user.droppedEventCount}, 0)`,
            PAUSED_REMINDER_MIN_DROPPED,
          ),
          notSentThisMonth,
        ),
      )
      .orderBy(asc(user.id))
      .limit(BATCH_SIZE);
    if (!rows.length) break;
    cursor = rows[rows.length - 1]!.id;

    // Grouped per batch, never per account.
    const summaries = await db
      .select({ userId: weeklySummaryEmail.userId, at: max(weeklySummaryEmail.createdAt) })
      .from(weeklySummaryEmail)
      .where(
        and(
          inArray(
            weeklySummaryEmail.userId,
            rows.map((row) => row.id),
          ),
          gte(
            weeklySummaryEmail.createdAt,
            new Date(now.getTime() - PAUSED_REMINDER_SUMMARY_GAP_MS),
          ),
        ),
      )
      .groupBy(weeklySummaryEmail.userId);
    const summaryByUser = new Map(summaries.map((item) => [item.userId, item.at]));

    for (const row of rows) {
      if (counts.sent >= maxSends) break;
      counts.checked++;
      const candidate = {
        ...row,
        plan: effectivePlan(row.subscription, row, now),
        subscriptionMode: getSubscriptionMode(row.subscription),
        lastWeeklySummaryAt: summaryByUser.get(row.id) ?? null,
      };
      if (!row.email || !row.eventTrackingPausedAt || !isPausedReminderDue(candidate, promo, now)) {
        counts.skipped++;
        continue;
      }

      const [claim] = await db
        .update(user)
        .set({ pausedReminderSentAt: now })
        .where(and(eq(user.id, row.id), notSentThisMonth));
      if (claim.affectedRows !== 1) {
        counts.skipped++;
        continue;
      }

      const accepted = await send({
        userId: row.id,
        email: row.email,
        held: row.heldEventCount,
        dropped: row.droppedEventCount ?? 0,
        pausedAt: row.eventTrackingPausedAt,
        resetsAt,
        promo,
      });
      if (accepted) {
        counts.sent++;
      } else {
        counts.failed++;
        await db
          .update(user)
          .set({ pausedReminderSentAt: row.pausedReminderSentAt })
          .where(eq(user.id, row.id));
      }
    }

    if (rows.length < BATCH_SIZE) break;
  }

  log.info({ ...counts, promo: promo?.code ?? null }, "events paused reminders processed");
  return counts;
}
