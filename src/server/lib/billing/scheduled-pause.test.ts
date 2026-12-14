import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { paidPlan } from "@/lib/billing/entitlements";
import { LEMON_SQUEEZY_PAUSE_LEAD_MS, pauseResumesAt } from "@/lib/billing/plans";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { stubCloudflareContext } from "../../../../test/cloudflare-context";
import { applySubscriptionEvent } from "./apply-subscription-event";
import { applyDueScheduledPauses } from "./scheduled-pause";

import type { SubscriptionEvent } from "./apply-subscription-event";
import type { PauseLemonSqueezy, PausedAttributes } from "./scheduled-pause";

// Set TEST_DATABASE_URL to run; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const USER_ID = "ls_scheduled_pause_test";
const SUBSCRIPTION_ID = 944001;
const PRO_MONTHLY_VARIANT = 1811616;
const MINUTE = 60 * 1000;
const log = logger.child({ test: "scheduled-pause" });

describe.skipIf(!testDatabaseUrl)("scheduled Lemon Squeezy pauses (MySQL)", () => {
  let restoreContext: () => void;
  // Renewal, whole seconds as MySQL datetime keeps them.
  const renewsAt = new Date("2027-01-10T12:00:00Z");
  const resumesAt = pauseResumesAt(2, renewsAt);
  let calls: { subscriptionId: number; resumesAt: Date }[];

  // Lemon Squeezy answers a pause with the subscription paused from now until `resumesAt`.
  const pause: PauseLemonSqueezy = async (subscriptionId, until) => {
    calls.push({ subscriptionId, resumesAt: until });
    const attributes: PausedAttributes = {
      status: "paused",
      renews_at: renewsAt.toISOString(),
      ends_at: null,
      pause: { mode: "void", resumes_at: until.toISOString() },
      updated_at: "2027-01-10T11:20:00.000000Z",
    };
    return { ok: true, attributes };
  };

  function webhook(
    status: string,
    updatedAt: string,
    overrides: Partial<SubscriptionEvent> = {},
  ): SubscriptionEvent {
    return {
      provider: "lemonsqueezy",
      kind: "updated",
      userId: USER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      customerId: 1,
      orderId: 1,
      variantId: PRO_MONTHLY_VARIANT,
      productId: 0,
      status,
      plan: "pro",
      billingInterval: "monthly",
      renewsAt,
      endsAt: null,
      pausedUntil: null,
      createdAt: new Date("2026-10-10T12:00:00Z"),
      cardBrand: "visa",
      cardLastFour: "4242",
      providerUpdatedAt: new Date(updatedAt),
      ...overrides,
    };
  }

  const stored = () =>
    db.query.subscription.findFirst({ where: eq(schema.subscription.userId, USER_ID) });

  async function cleanup() {
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  }

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    restoreContext = stubCloudflareContext();
  });

  beforeEach(async () => {
    calls = [];
    await cleanup();
    await db.insert(schema.user).values({ id: USER_ID, email: `${USER_ID}@example.com` });
    await db.insert(schema.subscription).values({
      userId: USER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      customerId: 1,
      status: "active",
      plan: "pro",
      variantId: PRO_MONTHLY_VARIANT,
      renewsAt,
      pauseScheduledUntil: resumesAt,
      providerUpdatedAt: new Date("2026-12-10T12:00:00Z"),
    });
  });

  afterAll(async () => {
    restoreContext();
    await cleanup();
  });

  test("paid until renewal, Free until the resume date, then paid again", async () => {
    // Earlier in the period nothing is due and the account keeps its paid plan.
    const early = new Date(renewsAt.getTime() - LEMON_SQUEEZY_PAUSE_LEAD_MS - MINUTE);
    expect(await applyDueScheduledPauses(db, { now: early, pause })).toEqual({
      applied: 0,
      dropped: 0,
      failed: 0,
    });
    expect(calls).toHaveLength(0);
    expect(paidPlan(await stored(), early)).toBe("pro");

    // Just before renewal the pause is sent, ending on the date the customer was given, so the
    // renewal charge and the one after it are voided and billing restarts on resumesAt.
    const beforeRenewal = new Date(renewsAt.getTime() - 40 * MINUTE);
    expect(await applyDueScheduledPauses(db, { now: beforeRenewal, pause })).toMatchObject({
      applied: 1,
    });
    expect(calls).toEqual([{ subscriptionId: SUBSCRIPTION_ID, resumesAt }]);
    const paused = await stored();
    expect(paused).toMatchObject({ status: "paused", pausedUntil: resumesAt });
    expect(paused?.pauseScheduledUntil).toBeNull();
    expect(paidPlan(paused, renewsAt)).toBe("free");

    // Sent once: a later run finds nothing to do.
    await applyDueScheduledPauses(db, {
      now: new Date(beforeRenewal.getTime() + 15 * MINUTE),
      pause,
    });
    expect(calls).toHaveLength(1);

    // Billing restarts: Lemon Squeezy reports the subscription active again.
    await applySubscriptionEvent(
      webhook("active", "2027-03-10T12:00:05Z", { renewsAt: pauseResumesAt(1, resumesAt) }),
      { log },
    );
    const resumed = await stored();
    expect(resumed?.status).toBe("active");
    expect(resumed?.pausedUntil).toBeNull();
    expect(paidPlan(resumed, resumesAt)).toBe("pro");
  });

  test("a renewal already passed waits for the next period and keeps the resume date", async () => {
    const afterRenewal = new Date(renewsAt.getTime() + MINUTE);
    expect(await applyDueScheduledPauses(db, { now: afterRenewal, pause })).toMatchObject({
      applied: 0,
    });
    expect(calls).toHaveLength(0);

    // The renewal was charged: its webhook moves renewsAt on a month and keeps the request.
    const nextRenewal = pauseResumesAt(1, renewsAt);
    await applySubscriptionEvent(
      webhook("active", "2027-01-10T12:00:30Z", { renewsAt: nextRenewal }),
      { log },
    );
    expect((await stored())?.pauseScheduledUntil).toEqual(resumesAt);

    await applyDueScheduledPauses(db, {
      now: new Date(nextRenewal.getTime() - 30 * MINUTE),
      pause,
    });
    expect(calls).toEqual([{ subscriptionId: SUBSCRIPTION_ID, resumesAt }]);
  });

  test("a request whose resume date a charged renewal reached is dropped", async () => {
    await db
      .update(schema.subscription)
      .set({ pauseScheduledUntil: renewsAt })
      .where(eq(schema.subscription.userId, USER_ID));

    expect(
      await applyDueScheduledPauses(db, { now: new Date(renewsAt.getTime() - 30 * MINUTE), pause }),
    ).toMatchObject({ applied: 0, dropped: 1 });
    expect(calls).toHaveLength(0);
    expect(await stored()).toMatchObject({ status: "active", pauseScheduledUntil: null });
  });

  test("a failed call is retried by the next run", async () => {
    const now = new Date(renewsAt.getTime() - 50 * MINUTE);
    const failing: PauseLemonSqueezy = async () => ({
      ok: false,
      error: new Error("unavailable"),
      statusCode: 503,
    });
    expect(await applyDueScheduledPauses(db, { now, pause: failing })).toMatchObject({ failed: 1 });
    expect((await stored())?.pauseScheduledUntil).toEqual(resumesAt);

    await applyDueScheduledPauses(db, { now: new Date(now.getTime() + 15 * MINUTE), pause });
    expect(calls).toHaveLength(1);
  });

  test("cancelling clears the request so it is never sent", async () => {
    await applySubscriptionEvent(
      webhook("cancelled", "2026-12-20T12:00:00Z", { kind: "cancelled", endsAt: renewsAt }),
      { log },
    );
    expect((await stored())?.pauseScheduledUntil).toBeNull();

    await applyDueScheduledPauses(db, { now: new Date(renewsAt.getTime() - 30 * MINUTE), pause });
    expect(calls).toHaveLength(0);
  });
});
