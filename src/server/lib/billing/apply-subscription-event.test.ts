import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { stubCloudflareContext } from "../../../../test/cloudflare-context";
import {
  applySubscriptionEvent,
  isOtherLiveLemonSqueezySubscription,
  isOtherLiveSubscription,
  replacesEndedSubscription,
} from "./apply-subscription-event";

import type { SubscriptionEvent, SubscriptionEventKind } from "./apply-subscription-event";
import type { Subscription } from "@/server/db/schema";
import type { ProviderSubscriptionState } from "@/server/lib/entitlements/provider-status";
import type { sendDuplicateSubscriptionAlert } from "@/server/lib/notifications/discord";

type DuplicateAlert = Parameters<typeof sendDuplicateSubscriptionAlert>[0];

const USER_ID = "apply_subscription_event_test";
const USER_EMAIL = "apply-subscription-event-test@example.com";
const PADDLE_SUBSCRIPTION_ID = "sub_01test930";
const LEMONSQUEEZY_SUBSCRIPTION_ID = 930001;

type PaddleEvent = Extract<SubscriptionEvent, { provider: "paddle" }>;
type LemonSqueezyEvent = Extract<SubscriptionEvent, { provider: "lemonsqueezy" }>;

const log = logger.child({ test: "apply-subscription-event" });

function paddleEvent(
  kind: SubscriptionEventKind,
  updatedAt: string,
  overrides: Partial<PaddleEvent> = {},
): PaddleEvent {
  return {
    provider: "paddle",
    kind,
    userId: USER_ID,
    providerSubscriptionId: PADDLE_SUBSCRIPTION_ID,
    providerCustomerId: "ctm_01test930",
    providerPriceId: "pri_01pro",
    status: "active",
    plan: "pro",
    billingInterval: "monthly",
    renewsAt: new Date("2026-12-27T00:00:00Z"),
    endsAt: null,
    pausedUntil: null,
    createdAt: new Date("2026-11-27T00:00:00Z"),
    cardBrand: "visa",
    cardLastFour: "4242",
    providerUpdatedAt: new Date(updatedAt),
    ...overrides,
  };
}

describe("isOtherLiveSubscription", () => {
  // SAFETY: the check reads only billingProvider, providerSubscriptionId and status.
  const row = (fields: Partial<Subscription>) =>
    ({
      billingProvider: "paddle",
      providerSubscriptionId: PADDLE_SUBSCRIPTION_ID,
      status: "active",
      ...fields,
    }) as Subscription;
  const second = paddleEvent("created", "2026-11-28T00:00:00Z", {
    providerSubscriptionId: "sub_01second",
  });

  test.each(["active", "on_trial", "past_due", "paused"])(
    "a different %s Paddle subscription is live",
    (status) => {
      expect(isOtherLiveSubscription(row({ status }), second)).toBe(true);
    },
  );

  test.each(["cancelled", "expired"])("a %s Paddle subscription can be replaced", (status) => {
    expect(isOtherLiveSubscription(row({ status }), second)).toBe(false);
  });

  test("the same subscription, no row, or a Lemon Squeezy row is not a second one", () => {
    expect(isOtherLiveSubscription(row({}), paddleEvent("created", "2026-11-28T00:00:00Z"))).toBe(
      false,
    );
    expect(isOtherLiveSubscription(null, second)).toBe(false);
    expect(
      isOtherLiveSubscription(
        row({ billingProvider: "lemonsqueezy", providerSubscriptionId: null }),
        second,
      ),
    ).toBe(false);
  });
});

const NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID = 930002;
const ULTRA_VARIANT = 1108002;

function lemonSqueezyEvent(
  kind: SubscriptionEventKind,
  updatedAt: string,
  overrides: Partial<LemonSqueezyEvent> = {},
): LemonSqueezyEvent {
  return {
    provider: "lemonsqueezy",
    kind,
    userId: USER_ID,
    subscriptionId: NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID,
    customerId: 7001,
    orderId: 8001,
    variantId: ULTRA_VARIANT,
    productId: 0,
    status: "active",
    plan: "ultra",
    billingInterval: "monthly",
    renewsAt: new Date("2026-12-27T00:00:00Z"),
    endsAt: null,
    pausedUntil: null,
    createdAt: new Date("2026-10-27T00:00:00Z"),
    cardBrand: "visa",
    cardLastFour: "4242",
    providerUpdatedAt: new Date(updatedAt),
    ...overrides,
  };
}

describe("replacesEndedSubscription", () => {
  const stored = (fields: Partial<Subscription>) =>
    // SAFETY: the check reads only the provider, subscription id and status.
    ({
      billingProvider: "lemonsqueezy",
      subscriptionId: LEMONSQUEEZY_SUBSCRIPTION_ID,
      status: "expired",
      ...fields,
    }) as Subscription;
  const update = lemonSqueezyEvent("updated", "2026-11-28T00:00:00Z");

  test.each(["expired", "cancelled"])("a live subscription replaces a %s one", (status) => {
    expect(replacesEndedSubscription(stored({ status }), update)).toBe(true);
    expect(
      replacesEndedSubscription(
        stored({ status }),
        lemonSqueezyEvent("created", "2026-11-28T00:00:00Z"),
      ),
    ).toBe(true);
  });

  test.each(["active", "on_trial", "past_due", "unpaid", "paused"])(
    "a stored %s subscription is kept",
    (status) => {
      expect(replacesEndedSubscription(stored({ status }), update)).toBe(false);
    },
  );

  test("an ended event, the same subscription, no row or a Paddle row replaces nothing", () => {
    expect(
      replacesEndedSubscription(
        stored({}),
        lemonSqueezyEvent("updated", "2026-11-28T00:00:00Z", { status: "expired" }),
      ),
    ).toBe(false);
    expect(
      replacesEndedSubscription(
        stored({}),
        lemonSqueezyEvent("cancelled", "2026-11-28T00:00:00Z", { status: "active" }),
      ),
    ).toBe(false);
    expect(
      replacesEndedSubscription(
        stored({ subscriptionId: NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID }),
        update,
      ),
    ).toBe(false);
    expect(replacesEndedSubscription(null, update)).toBe(false);
    expect(replacesEndedSubscription(stored({ billingProvider: "paddle" }), update)).toBe(false);
  });

  test("an active subscription whose renewal passed over 35 days ago is not adopted", () => {
    const now = new Date("2026-11-29T00:00:00Z");
    const orphan = (renewsAt: string) =>
      lemonSqueezyEvent("updated", "2026-11-28T00:00:00Z", { renewsAt: new Date(renewsAt) });
    expect(replacesEndedSubscription(stored({}), orphan("2024-12-22T00:00:00Z"), now)).toBe(false);
    expect(replacesEndedSubscription(stored({}), orphan("2026-10-24T00:00:00Z"), now)).toBe(false);
    // A renewal a few days late is a payment Lemon Squeezy is still settling.
    expect(replacesEndedSubscription(stored({}), orphan("2026-11-20T00:00:00Z"), now)).toBe(true);
  });
});

describe("isOtherLiveLemonSqueezySubscription", () => {
  const NOW = new Date("2026-11-29T00:00:00Z");
  const stored = (fields: Partial<Subscription>) =>
    // SAFETY: the check reads only the provider, subscription id, status and dates.
    ({
      billingProvider: "lemonsqueezy",
      subscriptionId: LEMONSQUEEZY_SUBSCRIPTION_ID,
      status: "active",
      renewsAt: new Date("2026-11-30T00:00:00Z"),
      endsAt: null,
      ...fields,
    }) as Subscription;
  const created = lemonSqueezyEvent("created", "2026-11-28T00:00:00Z");

  test.each(["active", "on_trial", "past_due"])("a different %s subscription is live", (status) => {
    expect(isOtherLiveLemonSqueezySubscription(stored({ status }), created, NOW)).toBe(true);
  });

  test("a cancelled subscription is live until its paid period ends", () => {
    const cancelled = (endsAt: string) => stored({ status: "cancelled", endsAt: new Date(endsAt) });
    expect(isOtherLiveLemonSqueezySubscription(cancelled("2026-12-10"), created, NOW)).toBe(true);
    expect(isOtherLiveLemonSqueezySubscription(cancelled("2026-11-10"), created, NOW)).toBe(false);
  });

  test.each(["expired", "unpaid", "paused"])("a %s subscription is not live", (status) => {
    expect(isOtherLiveLemonSqueezySubscription(stored({ status }), created, NOW)).toBe(false);
  });

  test("an active subscription long past its renewal date is not live", () => {
    const orphan = stored({ renewsAt: new Date("2024-12-22T00:00:00Z") });
    expect(isOtherLiveLemonSqueezySubscription(orphan, created, NOW)).toBe(false);
  });

  test("the same subscription, no row, an empty id or a Paddle row is not a second one", () => {
    const same = stored({ subscriptionId: NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID });
    expect(isOtherLiveLemonSqueezySubscription(same, created, NOW)).toBe(false);
    expect(isOtherLiveLemonSqueezySubscription(null, created, NOW)).toBe(false);
    expect(isOtherLiveLemonSqueezySubscription(stored({ subscriptionId: 0 }), created, NOW)).toBe(
      false,
    );
    const paddleRow = stored({ billingProvider: "paddle" });
    expect(isOtherLiveLemonSqueezySubscription(paddleRow, created, NOW)).toBe(false);
  });
});

// Runs against a disposable MySQL with the schema pushed (test/setup.ts points
// the app's db client at it); see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("applySubscriptionEvent with Paddle (MySQL)", () => {
  let restoreContext = () => {};

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    // Emails go out through runBackgroundTask, which needs the Cloudflare context.
    restoreContext = stubCloudflareContext();
  });

  async function reset() {
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
    await db.insert(schema.user).values({ id: USER_ID, email: USER_EMAIL });
  }

  function storedSubscription() {
    return db.query.subscription.findFirst({
      where: eq(schema.subscription.userId, USER_ID),
    });
  }

  beforeEach(reset);

  afterAll(async () => {
    restoreContext();
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  });

  test("created writes a Paddle row keyed on providerSubscriptionId", async () => {
    const outcome = await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), {
      log,
    });
    expect(outcome.result).toBe("applied");

    const row = await storedSubscription();
    expect(row?.billingProvider).toBe("paddle");
    expect(row?.providerSubscriptionId).toBe(PADDLE_SUBSCRIPTION_ID);
    expect(row?.providerCustomerId).toBe("ctm_01test930");
    expect(row?.providerPriceId).toBe("pri_01pro");
    expect(row?.subscriptionId).toBe(0);
    expect(row?.customerId).toBe(0);
    expect(row?.status).toBe("active");
    expect(row?.plan).toBe("pro");
  });

  test("updated, cancelled and expired apply in order to the Paddle row", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });

    const updated = await applySubscriptionEvent(
      paddleEvent("updated", "2026-11-28T00:00:00Z", {
        plan: "ultra",
        providerPriceId: "pri_01ultra",
        billingInterval: "annual",
      }),
      { log },
    );
    expect(updated.result).toBe("applied");
    let row = await storedSubscription();
    expect(row?.plan).toBe("ultra");
    expect(row?.providerPriceId).toBe("pri_01ultra");
    expect(row?.billingInterval).toBe("annual");

    const cancelled = await applySubscriptionEvent(
      paddleEvent("cancelled", "2026-11-29T00:00:00Z", {
        status: "cancelled",
        plan: "ultra",
        endsAt: new Date("2027-11-28T00:00:00Z"),
      }),
      { log },
    );
    expect(cancelled.result).toBe("applied");
    row = await storedSubscription();
    expect(row?.status).toBe("cancelled");
    expect(row?.plan).toBe("ultra");
    expect(row?.endsAt?.toISOString()).toBe("2027-11-28T00:00:00.000Z");

    const expired = await applySubscriptionEvent(
      paddleEvent("expired", "2026-11-30T00:00:00Z", { status: "expired" }),
      { log },
    );
    expect(expired.result).toBe("applied");
    expect(expired.previous?.status).toBe("cancelled");
    row = await storedSubscription();
    expect(row?.status).toBe("expired");
    expect(row?.plan).toBe("free");
  });

  test("ignores a stale Paddle event", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });

    const outcome = await applySubscriptionEvent(
      paddleEvent("expired", "2026-11-26T00:00:00Z", { status: "expired" }),
      { log },
    );
    expect(outcome.result).toBe("stale");
    expect((await storedSubscription())?.plan).toBe("pro");
  });

  test("an update that arrives before created asks for a redelivery", async () => {
    const createdAt = new Date();
    const early = await applySubscriptionEvent(
      paddleEvent("updated", "2026-11-27T00:00:05Z", { createdAt }),
      { log },
    );
    expect(early.result).toBe("not_created_yet");
    expect(await storedSubscription()).toBeUndefined();

    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z", { createdAt }), {
      log,
    });
    const redelivered = await applySubscriptionEvent(
      paddleEvent("updated", "2026-11-27T00:00:05Z", { createdAt, status: "past_due" }),
      { log },
    );
    expect(redelivered.result).toBe("applied");
    expect((await storedSubscription())?.status).toBe("past_due");
  });

  test("an update for a new subscription waits for created when an older row exists", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-01T00:00:00Z"), { log });

    const early = await applySubscriptionEvent(
      paddleEvent("updated", "2026-11-27T00:00:05Z", {
        providerSubscriptionId: "sub_01test930new",
        createdAt: new Date(),
      }),
      { log },
    );
    expect(early.result).toBe("not_created_yet");
    expect((await storedSubscription())?.providerSubscriptionId).toBe(PADDLE_SUBSCRIPTION_ID);
  });

  test("acknowledges an event after the account and its row were deleted", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));

    const outcome = await applySubscriptionEvent(
      paddleEvent("expired", "2026-11-27T00:00:05Z", { status: "expired", createdAt: new Date() }),
      { log },
    );
    expect(outcome.result).toBe("no_row_matched");
    expect(await storedSubscription()).toBeUndefined();
  });

  test("acknowledges an event with no row once the purchase is old", async () => {
    const outcome = await applySubscriptionEvent(
      paddleEvent("expired", "2026-11-27T00:00:05Z", {
        status: "expired",
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      }),
      { log },
    );
    expect(outcome.result).toBe("no_row_matched");
  });

  test("an event repeating the stored updated_at is stale", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });
    const activated = await applySubscriptionEvent(paddleEvent("updated", "2026-11-27T00:00:00Z"), {
      log,
    });
    expect(activated.result).toBe("stale");
  });

  test("an update naming another Paddle subscription matches no row", async () => {
    await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });

    const outcome = await applySubscriptionEvent(
      paddleEvent("updated", "2026-11-28T00:00:00Z", {
        providerSubscriptionId: "sub_01other",
        status: "past_due",
      }),
      { log },
    );
    expect(outcome.result).toBe("no_row_matched");
    expect((await storedSubscription())?.status).toBe("active");
  });

  test("created replaces a Lemon Squeezy row, even one that still grants access", async () => {
    await db.insert(schema.subscription).values({
      userId: USER_ID,
      subscriptionId: LEMONSQUEEZY_SUBSCRIPTION_ID,
      customerId: 930002,
      status: "active",
      plan: "pro",
      // Newer than the Paddle event: another provider's marker doesn't order it.
      providerUpdatedAt: new Date("2026-11-28T00:00:00Z"),
    });

    const outcome = await applySubscriptionEvent(
      paddleEvent("created", "2026-11-27T00:00:00Z", { plan: "ultra" }),
      { log },
    );
    expect(outcome.result).toBe("applied");
    expect(outcome.previous?.billingProvider).toBe("lemonsqueezy");

    const row = await storedSubscription();
    expect(row?.billingProvider).toBe("paddle");
    expect(row?.providerSubscriptionId).toBe(PADDLE_SUBSCRIPTION_ID);
    expect(row?.subscriptionId).toBe(0);
    expect(row?.customerId).toBe(0);
    expect(row?.plan).toBe("ultra");
  });

  describe("a second live Paddle subscription", () => {
    let alerts: DuplicateAlert[];
    const alertDuplicateSubscription = async (alert: DuplicateAlert) => {
      alerts.push(alert);
      return true;
    };
    const secondSubscription = { providerSubscriptionId: "sub_01second", plan: "ultra" as const };

    beforeEach(async () => {
      alerts = [];
      await applySubscriptionEvent(paddleEvent("created", "2026-11-27T00:00:00Z"), { log });
    });

    test("created keeps the original row and alerts with both ids", async () => {
      const outcome = await applySubscriptionEvent(
        paddleEvent("created", "2026-11-28T00:00:00Z", secondSubscription),
        { log, alertDuplicateSubscription },
      );

      expect(outcome.result).toBe("duplicate_subscription");
      const row = await storedSubscription();
      expect(row?.providerSubscriptionId).toBe(PADDLE_SUBSCRIPTION_ID);
      expect(row?.plan).toBe("pro");
      expect(row?.providerUpdatedAt?.toISOString()).toBe("2026-11-27T00:00:00.000Z");
      // The alert goes out in the background.
      await Bun.sleep(0);
      expect(alerts).toEqual([
        {
          provider: "paddle",
          userId: USER_ID,
          trackedSubscription: `${PADDLE_SUBSCRIPTION_ID} (active)`,
          untrackedSubscriptionIds: ["sub_01second"],
          source: "created",
        },
      ]);
    });

    test("activated for the second subscription alerts and leaves the row", async () => {
      const outcome = await applySubscriptionEvent(
        paddleEvent("updated", "2026-11-28T00:00:00Z", secondSubscription),
        { log, activation: true, alertDuplicateSubscription },
      );

      expect(outcome.result).toBe("duplicate_subscription");
      expect((await storedSubscription())?.providerSubscriptionId).toBe(PADDLE_SUBSCRIPTION_ID);
      await Bun.sleep(0);
      expect(alerts.map((alert) => alert.source)).toEqual(["activated"]);
    });

    test("a new subscription after the first expired replaces the row", async () => {
      await applySubscriptionEvent(
        paddleEvent("expired", "2026-11-28T00:00:00Z", { status: "expired" }),
        { log },
      );

      const outcome = await applySubscriptionEvent(
        paddleEvent("created", "2026-11-29T00:00:00Z", secondSubscription),
        { log, alertDuplicateSubscription },
      );

      expect(outcome.result).toBe("applied");
      expect((await storedSubscription())?.providerSubscriptionId).toBe("sub_01second");
      expect(alerts).toEqual([]);
    });
  });

  test("a Paddle update leaves a Lemon Squeezy row alone", async () => {
    await db.insert(schema.subscription).values({
      userId: USER_ID,
      subscriptionId: LEMONSQUEEZY_SUBSCRIPTION_ID,
      status: "active",
      plan: "pro",
      providerUpdatedAt: new Date("2026-11-20T00:00:00Z"),
    });

    const outcome = await applySubscriptionEvent(
      paddleEvent("expired", "2026-11-27T00:00:00Z", { status: "expired" }),
      { log },
    );
    expect(outcome.result).toBe("no_row_matched");
    const row = await storedSubscription();
    expect(row?.billingProvider).toBe("lemonsqueezy");
    expect(row?.plan).toBe("pro");
  });
});

describe.skipIf(!testDatabaseUrl)("applySubscriptionEvent with Lemon Squeezy (MySQL)", () => {
  let restoreContext = () => {};

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    restoreContext = stubCloudflareContext();
  });

  // The stored subscription expired after the newer one was bought, so its marker is later
  // than the newer subscription's update.
  async function reset(status = "expired") {
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
    await db.insert(schema.user).values({ id: USER_ID, email: USER_EMAIL });
    await db.insert(schema.subscription).values({
      userId: USER_ID,
      subscriptionId: LEMONSQUEEZY_SUBSCRIPTION_ID,
      customerId: 7001,
      status,
      plan: status === "expired" ? "free" : "pro",
      providerUpdatedAt: new Date("2026-11-29T00:00:00Z"),
    });
  }

  const storedSubscription = () =>
    db.query.subscription.findFirst({ where: eq(schema.subscription.userId, USER_ID) });

  afterAll(async () => {
    restoreContext();
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  });

  test("an update for the customer's live subscription replaces an expired one", async () => {
    await reset();
    const checked: Date[] = [];
    const outcome = await applySubscriptionEvent(
      lemonSqueezyEvent("updated", "2026-11-28T00:00:00Z"),
      {
        log,
        isBehindProvider: async (updatedAt) => {
          checked.push(updatedAt);
          return false;
        },
      },
    );
    expect(outcome.result).toBe("applied");
    expect(outcome.previous?.subscriptionId).toBe(LEMONSQUEEZY_SUBSCRIPTION_ID);
    // Ordered against the live subscription at the provider, not the ended one's marker.
    expect(checked).toEqual([new Date("2026-11-28T00:00:00Z")]);

    const row = await storedSubscription();
    expect(row).toMatchObject({
      subscriptionId: NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID,
      customerId: 7001,
      orderId: 8001,
      variantId: ULTRA_VARIANT,
      status: "active",
      plan: "ultra",
      providerUpdatedAt: new Date("2026-11-28T00:00:00Z"),
    });
  });

  test("an update behind the provider's state is still dropped", async () => {
    await reset();
    const outcome = await applySubscriptionEvent(
      lemonSqueezyEvent("updated", "2026-11-28T00:00:00Z"),
      { log, isBehindProvider: async () => true },
    );
    expect(outcome.result).toBe("stale");
    expect((await storedSubscription())?.subscriptionId).toBe(LEMONSQUEEZY_SUBSCRIPTION_ID);
  });

  describe("a second live subscription", () => {
    let alerts: DuplicateAlert[];
    let lookedUp: (number | null)[];
    const alertDuplicateSubscription = async (alert: DuplicateAlert) => {
      alerts.push(alert);
      return true;
    };
    const atProvider =
      (status: string) =>
      async (sub: Pick<Subscription, "subscriptionId">): Promise<ProviderSubscriptionState> => {
        lookedUp.push(sub.subscriptionId);
        return { status, endsAt: null, updatedAt: null };
      };
    // Newer than the stored row's marker, so the event applies.
    const created = lemonSqueezyEvent("created", "2026-11-30T00:00:00Z");

    beforeEach(() => {
      alerts = [];
      lookedUp = [];
    });

    test("created alerts with both ids and moves the row to the new subscription", async () => {
      await reset("active");
      const outcome = await applySubscriptionEvent(created, {
        log,
        alertDuplicateSubscription,
        lookupStoredSubscription: atProvider("active"),
      });

      expect(outcome.result).toBe("applied");
      expect((await storedSubscription())?.subscriptionId).toBe(NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID);
      // The check and the alert run in the background.
      await Bun.sleep(10);
      expect(lookedUp).toEqual([LEMONSQUEEZY_SUBSCRIPTION_ID]);
      expect(alerts).toEqual([
        {
          provider: "lemonsqueezy",
          userId: USER_ID,
          trackedSubscription: `${NEWER_LEMONSQUEEZY_SUBSCRIPTION_ID} (active)`,
          untrackedSubscriptionIds: [String(LEMONSQUEEZY_SUBSCRIPTION_ID)],
          source: "created",
        },
      ]);
    });

    test("a stored subscription that has ended at the provider sends no alert", async () => {
      await reset("active");
      await applySubscriptionEvent(created, {
        log,
        alertDuplicateSubscription,
        lookupStoredSubscription: atProvider("expired"),
      });
      await Bun.sleep(10);
      expect(lookedUp).toEqual([LEMONSQUEEZY_SUBSCRIPTION_ID]);
      expect(alerts).toEqual([]);
    });

    test("a stored expired subscription sends no alert and isn't looked up", async () => {
      await reset("expired");
      const outcome = await applySubscriptionEvent(created, {
        log,
        alertDuplicateSubscription,
        lookupStoredSubscription: atProvider("active"),
      });
      expect(outcome.result).toBe("applied");
      await Bun.sleep(10);
      expect(lookedUp).toEqual([]);
      expect(alerts).toEqual([]);
    });
  });

  test("an update for another subscription leaves a live stored one alone", async () => {
    await reset("active");
    const outcome = await applySubscriptionEvent(
      lemonSqueezyEvent("updated", "2026-11-30T00:00:00Z"),
      { log, isBehindProvider: async () => false },
    );
    expect(outcome.result).toBe("no_row_matched");
    const row = await storedSubscription();
    expect(row?.subscriptionId).toBe(LEMONSQUEEZY_SUBSCRIPTION_ID);
    expect(row?.plan).toBe("pro");
  });
});
