import { updateSubscription } from "@lemonsqueezy/lemonsqueezy.js";
import { and, eq, gt, isNotNull, isNull, lt, lte, or } from "drizzle-orm";

import { LEMON_SQUEEZY_PAUSE_LEAD_MS } from "@/lib/billing/plans";
import { configureLemonSqueezy } from "@/lib/config/lemonsqueezy";
import { logger } from "@/lib/logger";
import { parseProviderUpdatedAt, pauseUpdate } from "@/server/api/routers/lemonsqueezy/utils";
import { subscription } from "@/server/db/schema";

import type { db as Database } from "@/server/db";
import type { Subscription as ProviderSubscription } from "@lemonsqueezy/lemonsqueezy.js";

const log = logger.child({ component: "billing.scheduled-pause" });

type Db = Pick<typeof Database, "select" | "update">;

/** The provider's subscription fields stored after a pause. */
export type PausedAttributes = Pick<
  ProviderSubscription["data"]["attributes"],
  "status" | "renews_at" | "ends_at" | "pause" | "updated_at"
>;

export type LemonSqueezyPauseResult =
  | { ok: true; attributes: PausedAttributes }
  | { ok: false; error: Error; statusCode: number | null };

/** Pauses a Lemon Squeezy subscription now, with billing restarting on `resumesAt`. */
export type PauseLemonSqueezy = (
  subscriptionId: number,
  resumesAt: Date,
) => Promise<LemonSqueezyPauseResult>;

export const pauseLemonSqueezy: PauseLemonSqueezy = async (subscriptionId, resumesAt) => {
  configureLemonSqueezy();
  const result = await updateSubscription(subscriptionId, pauseUpdate(resumesAt));
  if (result.error) return { ok: false, error: result.error, statusCode: result.statusCode };
  return { ok: true, attributes: result.data.data.attributes };
};

/**
 * Stores the provider's state after a pause and clears the pause request. The provider's
 * `updated_at` orders it against webhooks, so a newer webhook that already landed is kept; the
 * request is cleared either way so it is never sent twice.
 */
export async function storeLemonSqueezyPause(
  db: Db,
  userId: string,
  subscriptionId: number,
  attributes: PausedAttributes,
) {
  const matches = and(
    eq(subscription.userId, userId),
    eq(subscription.subscriptionId, subscriptionId),
  );
  const providerUpdatedAt = parseProviderUpdatedAt(attributes.updated_at);
  await db.update(subscription).set({ pauseScheduledUntil: null }).where(matches);
  await db
    .update(subscription)
    .set({
      status: attributes.status,
      endsAt: attributes.ends_at ? new Date(attributes.ends_at) : null,
      renewsAt: attributes.renews_at ? new Date(attributes.renews_at) : null,
      pausedUntil: attributes.pause?.resumes_at ? new Date(attributes.pause.resumes_at) : null,
      ...(providerUpdatedAt && { providerUpdatedAt }),
    })
    .where(
      and(
        matches,
        providerUpdatedAt
          ? or(
              isNull(subscription.providerUpdatedAt),
              lt(subscription.providerUpdatedAt, providerUpdatedAt),
            )
          : undefined,
      ),
    );
}

// A 15-minute cron sees only the subscriptions renewing within the next hour, so this is generous.
const BATCH = 100;

export type ScheduledPauseRun = { applied: number; dropped: number; failed: number };

/**
 * Starts the Lemon Squeezy pauses whose renewal falls inside the lead window
 * (LEMON_SQUEEZY_PAUSE_LEAD_MS), so the renewal charge is voided and the paid period before it is
 * kept. A renewal that has already passed may have been charged, so such a request waits for the
 * renewal webhook to move `renewsAt` to the next period and starts then, ending on the date the
 * customer was given. A failed call is retried by the next run, which still comes before renewal.
 */
export async function applyDueScheduledPauses(
  db: Db,
  { now = new Date(), pause = pauseLemonSqueezy }: { now?: Date; pause?: PauseLemonSqueezy } = {},
): Promise<ScheduledPauseRun> {
  const due = await db
    .select({
      userId: subscription.userId,
      subscriptionId: subscription.subscriptionId,
      renewsAt: subscription.renewsAt,
      pauseScheduledUntil: subscription.pauseScheduledUntil,
    })
    .from(subscription)
    .where(
      and(
        eq(subscription.billingProvider, "lemonsqueezy"),
        eq(subscription.status, "active"),
        isNotNull(subscription.pauseScheduledUntil),
        gt(subscription.renewsAt, now),
        lte(subscription.renewsAt, new Date(now.getTime() + LEMON_SQUEEZY_PAUSE_LEAD_MS)),
      ),
    )
    .limit(BATCH);

  const run: ScheduledPauseRun = { applied: 0, dropped: 0, failed: 0 };
  for (const row of due) {
    const { userId, subscriptionId, renewsAt, pauseScheduledUntil: resumesAt } = row;
    if (!subscriptionId || !renewsAt || !resumesAt) continue;
    // A renewal charged before the pause started (see above) can use up the whole pause.
    if (resumesAt <= renewsAt) {
      await db
        .update(subscription)
        .set({ pauseScheduledUntil: null })
        .where(
          and(eq(subscription.userId, userId), eq(subscription.subscriptionId, subscriptionId)),
        );
      log.warn(
        { userId, subscriptionId, renewsAt, resumesAt },
        "scheduled pause ended before it started",
      );
      run.dropped++;
      continue;
    }

    const result = await pause(subscriptionId, resumesAt);
    if (!result.ok) {
      log.error(
        { err: result.error, statusCode: result.statusCode, userId, subscriptionId },
        "scheduled lemon squeezy pause failed",
      );
      run.failed++;
      continue;
    }
    await storeLemonSqueezyPause(db, userId, subscriptionId, result.attributes);
    run.applied++;
  }
  return run;
}
