import { eq, sql } from "drizzle-orm";

import { getSubscriptionMode } from "@/lib/billing/plans";
import { user } from "@/server/db/schema";

import { type DbClient, getUserPlanContext, normalizeMonthlyEventCount } from "./user-plan";

import type { SendEventUsageEmailInput } from "./notifications/event-usage";
import type { MySqlUpdateSetSource } from "drizzle-orm/mysql-core";

export type EventUsageReservation = {
  /** How many of the requested events fit under the owner's monthly cap. */
  allowed: number;
  /** How many of the rest are stored but hidden until the owner upgrades (see held-visits.ts). */
  held: number;
  alert: SendEventUsageEmailInput | null;
};

const ALERT_THRESHOLDS = [80, 90, 100];

function nextAlertLevel(limit: number, newCount: number, previousLevel: number): number | null {
  const percentage = Math.floor((newCount / limit) * 100);
  const threshold = ALERT_THRESHOLDS.find((level) => percentage >= level && previousLevel < level);
  return threshold ?? null;
}

export function allocateEventQuota(input: {
  currentCount: number;
  limit: number;
  requested: number;
  previousAlertLevel: number;
  heldCount?: number;
  heldLimit?: number;
}) {
  const { currentCount, limit, requested, previousAlertLevel, heldCount = 0, heldLimit } = input;
  const allowed = Math.max(0, Math.min(requested, limit - currentCount));
  const held =
    heldLimit === undefined ? 0 : Math.min(requested - allowed, Math.max(0, heldLimit - heldCount));
  const newCount = currentCount + allowed;
  return {
    allowed,
    held,
    dropped: requested - allowed - held,
    newCount,
    alertLevel: nextAlertLevel(limit, newCount, previousAlertLevel),
  };
}

export type EventTrackingPause = {
  held: number;
  dropped: number;
  pausedAt: Date;
  /** When this month's held clicks started: the first stored held visit, but not before the pause. */
  heldSince: Date;
  resetsAt: Date;
};

/**
 * Tracking is paused when the owner is at their cap and events have been held or dropped this
 * month. `firstHeldAt` is the oldest stored held visit: accounts that paused before clicks were
 * held only started holding later, and visits held last month can outlive the monthly reset.
 */
export function getEventTrackingPause(input: {
  count: number;
  limit: number | null;
  held: number;
  dropped: number;
  pausedAt: Date | null;
  firstHeldAt?: Date | null;
  now?: Date;
}): EventTrackingPause | null {
  const { count, limit, held, dropped, pausedAt, firstHeldAt, now = new Date() } = input;
  if (limit === null || count < limit || held + dropped <= 0 || !pausedAt) return null;
  const heldSince = firstHeldAt && firstHeldAt > pausedAt ? firstHeldAt : pausedAt;
  return { held, dropped, pausedAt, heldSince, resetsAt: nextEventCountReset(now) };
}

// Counters reset lazily on the first event after the month starts (normalizeMonthlyEventCount).
export function nextEventCountReset(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth() + 1, 1);
}

/**
 * Charges up to `requested` events to the owner's monthly quota in one atomic increment, holds
 * what the plan's held allowance covers, and counts the rest as dropped.
 */
export async function reserveEventUsage(
  userId: string,
  requested: number,
  dbClient: DbClient,
): Promise<EventUsageReservation> {
  const ctx = await getUserPlanContext(userId, dbClient);
  if (!ctx) return { allowed: 0, held: 0, alert: null };

  const { plan, caps } = ctx;
  const limit = caps.eventsLimit;
  const currentCount = await normalizeMonthlyEventCount(ctx, dbClient);

  if (limit === undefined) {
    return { allowed: requested, held: 0, alert: null };
  }

  // Events are held only once the count is at the limit, so a zero count (also one just reset
  // for a new month, when `ctx` still has last month's held count) means none are held yet.
  const heldCount = currentCount === 0 ? 0 : ctx.userRecord.heldEventCount;
  const previousAlertLevel = ctx.userRecord.eventUsageAlertLevel ?? 0;
  const { allowed, held, dropped, newCount, alertLevel } = allocateEventQuota({
    currentCount,
    limit,
    requested,
    previousAlertLevel,
    heldCount,
    heldLimit: caps.heldEventsLimit,
  });

  if (allowed > 0 || held > 0 || dropped > 0 || alertLevel !== null) {
    const usageUpdate: MySqlUpdateSetSource<typeof user> = {
      monthlyEventCount: sql`${user.monthlyEventCount} + ${allowed}`,
    };
    if (alertLevel !== null) usageUpdate.eventUsageAlertLevel = alertLevel;
    // Counted in the same update as the charge so the dashboard can show how much is hidden or
    // went missing.
    if (held > 0) usageUpdate.heldEventCount = sql`${user.heldEventCount} + ${held}`;
    if (dropped > 0) {
      usageUpdate.droppedEventCount = sql`coalesce(${user.droppedEventCount}, 0) + ${dropped}`;
    }
    if (held + dropped > 0) {
      usageUpdate.eventTrackingPausedAt = sql`coalesce(${user.eventTrackingPausedAt}, now())`;
    }
    await dbClient.update(user).set(usageUpdate).where(eq(user.id, userId));
  }

  // The level is still recorded when emails are off, so turning them back on doesn't replay it.
  const alert =
    alertLevel !== null && ctx.userRecord.email && ctx.userRecord.productEmailsEnabled
      ? {
          userId,
          resetsAt: nextEventCountReset(new Date()),
          threshold: alertLevel,
          limit,
          currentCount: newCount,
          plan,
          subscriptionMode: getSubscriptionMode(ctx.subscription),
          restricted: !!ctx.userRecord.restrictedAt,
          email: ctx.userRecord.email,
        }
      : null;

  return { allowed, held, alert };
}
