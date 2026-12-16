import { and, desc, eq, gte, isNull } from "drizzle-orm";

import { isInternalEmail } from "@/lib/analytics/internal-accounts";
import { checkoutEventProperties } from "@/lib/billing/attribution";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { checkoutStart, subscription, user } from "@/server/db/schema";

import { captureServerEvent } from "./analytics/posthog-server";
import {
  checkoutReminderEmailProps,
  sendCheckoutReminderEmail,
  type SendCheckoutReminderInput,
} from "./notifications/checkout-reminder";
import { isSuppressedSql } from "./notifications/suppression";

const log = logger.child({ component: "checkout-reminder" });

const HOUR_MS = 60 * 60 * 1000;
export const CHECKOUT_REMINDER_MIN_AGE_MS = 2 * HOUR_MS;
export const CHECKOUT_REMINDER_MAX_AGE_MS = 48 * HOUR_MS;
const CHECKOUT_REMINDER_MAX_SENDS = 50;
// Checkouts opened in the last two days: a handful a week, so one bounded read covers them.
const SCAN_LIMIT = 1000;

/** Statuses that still bill or grant a paid plan: the account already pays, or is in dunning. */
const LIVE_PAID_STATUSES: ReadonlySet<string> = new Set([
  "active",
  "on_trial",
  "past_due",
  "unpaid",
  "paused",
]);

// Checkouts opened to fix a failed payment (`unpaid_recovery`); those accounts get dunning email.
const isRecoverySource = (source: string | null) => !!source?.endsWith("_recovery");

// mysql2 returns `exists (...)` as 0 or 1.
const isTrue = (value: number | string) => Number(value) === 1;

export type CheckoutReminderCandidate = {
  /** The account's most recent CheckoutStart. */
  checkout: { createdAt: Date; source: string | null; isInternal: boolean };
  subscription: { plan: string | null; status: string | null; createdAt: Date | null } | null;
  email: string | null;
  isInternal: boolean;
  banned: boolean | null;
  restrictedAt: Date | null;
  deletedAt: Date | null;
  productEmailsEnabled: boolean;
  /** The address has an active hard bounce or complaint. */
  emailSuppressed: boolean;
  checkoutReminderSentAt: Date | null;
};

/**
 * Whether an account is due its one checkout reminder at `now`: its latest checkout is 2 to 48
 * hours old and wasn't a payment recovery, it hasn't paid since or got a live paid subscription,
 * it's a real account that can be emailed, and it hasn't had the reminder before.
 */
export function isCheckoutReminderDue(candidate: CheckoutReminderCandidate, now: Date): boolean {
  if (!candidate.email) return false;
  const { checkout, subscription: sub } = candidate;
  const age = now.getTime() - checkout.createdAt.getTime();
  if (age < CHECKOUT_REMINDER_MIN_AGE_MS || age > CHECKOUT_REMINDER_MAX_AGE_MS) return false;
  if (sub) {
    const paidPlan = sub.plan === "pro" || sub.plan === "ultra";
    if (paidPlan && sub.createdAt && sub.createdAt > checkout.createdAt) return false;
    if (paidPlan && sub.status && LIVE_PAID_STATUSES.has(sub.status)) return false;
  }
  return (
    !isRecoverySource(checkout.source) &&
    !checkout.isInternal &&
    !candidate.isInternal &&
    !isInternalEmail(candidate.email) &&
    !candidate.checkoutReminderSentAt &&
    !candidate.banned &&
    !candidate.restrictedAt &&
    !candidate.deletedAt &&
    candidate.productEmailsEnabled &&
    !candidate.emailSuppressed
  );
}

type SendReminder = (input: SendCheckoutReminderInput) => Promise<boolean>;

/**
 * Emails every account that is due the checkout reminder, up to 50 per run. Each account is
 * claimed (`checkoutReminderSentAt` set while still null) before its email goes out, so
 * overlapping runs can't both send; the claim is released only when the send is rejected, so the
 * next hourly run retries it inside the 48-hour window.
 */
export async function sendCheckoutReminders({
  now = new Date(),
  send = sendCheckoutReminderEmail,
  maxSends = CHECKOUT_REMINDER_MAX_SENDS,
}: { now?: Date; send?: SendReminder; maxSends?: number } = {}) {
  const counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
  const windowStart = new Date(now.getTime() - CHECKOUT_REMINDER_MAX_AGE_MS);

  // Every checkout of the last 48 hours, newest first, so each account's first row is its latest
  // (a checkout under 2 hours old holds the account back). The rest of the rules are applied by
  // isCheckoutReminderDue so they live in one place.
  const rows = await db
    .select({
      userId: user.id,
      email: user.email,
      name: user.name,
      isInternal: user.isInternal,
      banned: user.banned,
      restrictedAt: user.restrictedAt,
      deletedAt: user.deletedAt,
      productEmailsEnabled: user.productEmailsEnabled,
      checkoutReminderSentAt: user.checkoutReminderSentAt,
      emailSuppressed: isSuppressedSql(user.email).mapWith(isTrue),
      checkout: {
        createdAt: checkoutStart.createdAt,
        plan: checkoutStart.plan,
        interval: checkoutStart.interval,
        source: checkoutStart.source,
        isInternal: checkoutStart.isInternal,
      },
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        createdAt: subscription.createdAt,
      },
    })
    .from(checkoutStart)
    .innerJoin(user, eq(user.id, checkoutStart.userId))
    .leftJoin(subscription, eq(subscription.userId, user.id))
    .where(and(gte(checkoutStart.createdAt, windowStart), isNull(user.checkoutReminderSentAt)))
    .orderBy(desc(checkoutStart.createdAt), desc(checkoutStart.id))
    .limit(SCAN_LIMIT);

  const seen = new Set<string>();
  for (const row of rows) {
    if (counts.sent >= maxSends) break;
    if (seen.has(row.userId)) continue;
    seen.add(row.userId);
    counts.checked++;
    if (!row.email || !isCheckoutReminderDue(row, now)) {
      counts.skipped++;
      continue;
    }

    const [claim] = await db
      .update(user)
      .set({ checkoutReminderSentAt: now })
      .where(and(eq(user.id, row.userId), isNull(user.checkoutReminderSentAt)));
    if (claim.affectedRows !== 1) {
      counts.skipped++;
      continue;
    }

    const { plan, interval, source } = row.checkout;
    const props = checkoutReminderEmailProps(row.userId, { name: row.name, plan, interval });
    if (await send({ userId: row.userId, email: row.email, props })) {
      counts.sent++;
      captureServerEvent(
        { id: row.userId, email: row.email, isInternal: row.isInternal },
        "checkout_reminder_sent",
        checkoutEventProperties({ plan, interval, checkout_source: source }),
      );
    } else {
      counts.failed++;
      await db.update(user).set({ checkoutReminderSentAt: null }).where(eq(user.id, row.userId));
    }
  }

  log.info(counts, "checkout reminders processed");
  return counts;
}
