import { describe, expect, test } from "bun:test";

import { PaddleApiError } from "@/lib/paddle/client";

import {
  isStaleActiveSubscription,
  liveLemonSqueezySubscriptions,
  lookupProviderSubscription,
  pickLiveSubscription,
  ProviderNotConfiguredError,
  ProviderSubscriptionNotFoundError,
  providerEndedSubscription,
} from "./provider-status";

import type { LiveLemonSqueezySubscription } from "./provider-status";
import type { PaddleSubscription } from "@/lib/paddle/client";

const NOW = new Date("2026-11-20T12:00:00Z");
const state = (status: string, endsAt: Date | null) => ({ status, endsAt, updatedAt: null });
const PAST = new Date("2026-11-10T00:00:00Z");
const FUTURE = new Date("2026-12-10T00:00:00Z");

describe("providerEndedSubscription", () => {
  test.each(["active", "on_trial", "past_due", "unpaid"])(
    "an expired subscription has ended for a local %s row",
    (local) => {
      expect(providerEndedSubscription(local, state("expired", PAST), NOW)).toBe(true);
      expect(providerEndedSubscription(local, state("expired", null), NOW)).toBe(true);
    },
  );

  test("a cancelled paid subscription ends only once ends_at has passed", () => {
    expect(providerEndedSubscription("active", state("cancelled", PAST), NOW)).toBe(true);
    expect(providerEndedSubscription("active", state("cancelled", FUTURE), NOW)).toBe(false);
    expect(providerEndedSubscription("active", state("cancelled", null), NOW)).toBe(false);
  });

  test("a cancelled failed renewal has ended whatever its ends_at", () => {
    expect(providerEndedSubscription("unpaid", state("cancelled", FUTURE), NOW)).toBe(true);
  });

  test.each(["active", "past_due", "unpaid", "paused", "on_trial"])(
    "a %s subscription at the provider has not ended",
    (status) => {
      expect(providerEndedSubscription("active", state(status, PAST), NOW)).toBe(false);
    },
  );
});

describe("lookupProviderSubscription: Paddle rows", () => {
  const row = { billingProvider: "paddle", subscriptionId: 0, providerSubscriptionId: "sub_01h8" };
  const paddleSub = (overrides: Partial<PaddleSubscription>): PaddleSubscription => ({
    id: "sub_01h8",
    status: "active",
    customer_id: "ctm_01h8",
    items: [{ price: { id: "pri_unknown" } }],
    scheduled_change: null,
    current_billing_period: null,
    next_billed_at: "2026-12-18T09:00:00Z",
    started_at: "2026-11-18T09:00:00Z",
    created_at: "2026-11-18T09:00:00Z",
    updated_at: "2026-11-19T09:00:00Z",
    custom_data: null,
    ...overrides,
  });
  const client = (result: PaddleSubscription | Error) => {
    const asked: string[] = [];
    return {
      asked,
      getSubscription: async (id: string) => {
        asked.push(id);
        if (result instanceof Error) throw result;
        return result;
      },
    };
  };

  test("reads the subscription from Paddle by its Paddle id", async () => {
    const paddle = client(paddleSub({}));
    expect(await lookupProviderSubscription(row, paddle)).toEqual({
      status: "active",
      endsAt: null,
      updatedAt: new Date("2026-11-19T09:00:00Z"),
    });
    expect(paddle.asked).toEqual(["sub_01h8"]);
  });

  test("a canceled subscription reads as expired, ending when it was canceled", async () => {
    const paddle = client(
      paddleSub({
        status: "canceled",
        canceled_at: "2026-11-19T08:00:00Z",
        next_billed_at: null,
      }),
    );
    expect(await lookupProviderSubscription(row, paddle)).toMatchObject({
      status: "expired",
      endsAt: new Date("2026-11-19T08:00:00Z"),
    });
  });

  test("a scheduled cancel reads as cancelled with its end date", async () => {
    const paddle = client(
      paddleSub({
        scheduled_change: {
          action: "cancel",
          effective_at: "2026-12-18T09:00:00Z",
          resume_at: null,
        },
      }),
    );
    expect(await lookupProviderSubscription(row, paddle)).toMatchObject({
      status: "cancelled",
      endsAt: new Date("2026-12-18T09:00:00Z"),
    });
  });

  test("a Paddle 404 is ProviderSubscriptionNotFoundError", async () => {
    const notFound = new PaddleApiError({
      method: "GET",
      path: "/subscriptions/sub_01h8",
      status: 404,
      code: "not_found",
      detail: "Entity not found",
      requestId: null,
    });
    const attempt = lookupProviderSubscription(row, client(notFound));
    await expect(attempt).rejects.toBeInstanceOf(ProviderSubscriptionNotFoundError);
  });

  test("other Paddle errors are rethrown", async () => {
    const down = new PaddleApiError({
      method: "GET",
      path: "/subscriptions/sub_01h8",
      status: 503,
      code: "unknown",
      detail: "Service Unavailable",
      requestId: null,
    });
    await expect(lookupProviderSubscription(row, client(down))).rejects.toBe(down);
  });

  test("throws ProviderNotConfiguredError while Paddle isn't configured", async () => {
    await expect(lookupProviderSubscription(row, null)).rejects.toBeInstanceOf(
      ProviderNotConfiguredError,
    );
  });
});

const ULTRA_VARIANT = 1108002;
const PRO_VARIANT = 1811616;

const resource = (id: string, status: string, variantId: number, createdAt: string) => ({
  type: "subscriptions",
  id,
  attributes: {
    customer_id: 7,
    order_id: 70,
    product_id: 0,
    variant_id: variantId,
    status,
    user_email: "buyer@example.com",
    card_brand: "visa",
    card_last_four: "4242",
    renews_at: "2026-12-20T00:00:00Z",
    ends_at: null,
    created_at: createdAt,
    updated_at: createdAt,
  },
});

describe("liveLemonSqueezySubscriptions", () => {
  test("keeps active, on_trial and past_due subscriptions and skips anything else", () => {
    const live = liveLemonSqueezySubscriptions([
      resource("1", "active", PRO_VARIANT, "2026-10-01T00:00:00Z"),
      resource("2", "on_trial", PRO_VARIANT, "2026-10-01T00:00:00Z"),
      resource("3", "past_due", PRO_VARIANT, "2026-10-01T00:00:00Z"),
      resource("4", "expired", PRO_VARIANT, "2026-10-01T00:00:00Z"),
      resource("5", "cancelled", PRO_VARIANT, "2026-10-01T00:00:00Z"),
      { ...resource("6", "active", PRO_VARIANT, "2026-10-01T00:00:00Z"), type: "orders" },
      { type: "subscriptions", id: "7", attributes: { status: "active" } },
    ]);
    expect(live.map((sub) => sub.subscriptionId)).toEqual([1, 2, 3]);
    expect(live[0]).toMatchObject({
      customerId: 7,
      orderId: 70,
      variantId: PRO_VARIANT,
      status: "active",
      renewsAt: new Date("2026-12-20T00:00:00Z"),
      endsAt: null,
      cardLastFour: "4242",
    });
  });
});

describe("liveLemonSqueezySubscriptions: orphans", () => {
  const order = (id: string, status: string, refunded = false) => ({
    type: "orders",
    id,
    attributes: { status, refunded },
  });
  const withOrder = (id: string, orderId: number) => {
    const sub = resource(id, "active", PRO_VARIANT, "2026-10-01T00:00:00Z");
    return { ...sub, attributes: { ...sub.attributes, order_id: orderId } };
  };

  test("skips a subscription whose order was refunded or marked fraudulent", () => {
    const live = liveLemonSqueezySubscriptions(
      [
        withOrder("1", 71),
        withOrder("2", 72),
        withOrder("3", 73),
        withOrder("4", 74),
        order("71", "refunded", true),
        order("72", "fraudulent"),
        order("73", "paid"),
      ],
      NOW,
    );
    expect(live.map((sub) => sub.subscriptionId)).toEqual([3, 4]);
  });

  test("skips an active subscription whose renewal passed more than 35 days ago", () => {
    const renewing = (id: string, status: string, renewsAt: string) => {
      const sub = resource(id, status, PRO_VARIANT, "2024-11-22T00:00:00Z");
      return { ...sub, attributes: { ...sub.attributes, renews_at: renewsAt } };
    };
    const live = liveLemonSqueezySubscriptions(
      [
        renewing("1", "active", "2024-12-22T00:00:00Z"),
        renewing("2", "active", "2026-10-15T00:00:00Z"),
        renewing("3", "active", "2026-11-01T00:00:00Z"),
        renewing("4", "past_due", "2026-10-15T00:00:00Z"),
      ],
      NOW,
    );
    expect(live.map((sub) => sub.subscriptionId)).toEqual([3, 4]);
  });
});

describe("isStaleActiveSubscription", () => {
  test("only an active subscription with a renewal over 35 days old is stale", () => {
    const at = (status: string, renewsAt: Date | null) =>
      isStaleActiveSubscription({ status, renewsAt }, NOW);
    expect(at("active", new Date("2026-10-15T00:00:00Z"))).toBe(true);
    expect(at("active", new Date("2026-10-20T00:00:00Z"))).toBe(false);
    expect(at("active", null)).toBe(false);
    expect(at("cancelled", new Date("2026-10-15T00:00:00Z"))).toBe(false);
  });
});

describe("pickLiveSubscription", () => {
  const live = (
    subscriptionId: number,
    variantId: number,
    status = "active",
    createdAt = "2026-10-01T00:00:00Z",
  ): LiveLemonSqueezySubscription => ({
    subscriptionId,
    customerId: 7,
    orderId: 70,
    variantId,
    productId: 0,
    status,
    renewsAt: null,
    endsAt: null,
    createdAt: new Date(createdAt),
    updatedAt: null,
    cardBrand: null,
    cardLastFour: null,
  });

  test("picks the highest plan and returns the rest", () => {
    const pick = pickLiveSubscription([live(1, PRO_VARIANT), live(2, ULTRA_VARIANT)]);
    expect(pick?.live.subscriptionId).toBe(2);
    expect(pick?.others.map((sub) => sub.subscriptionId)).toEqual([1]);
  });

  test("on the same plan, prefers one that isn't retrying a payment, then the newest", () => {
    expect(
      pickLiveSubscription([live(1, PRO_VARIANT), live(2, PRO_VARIANT, "past_due", "2026-11-01")])
        ?.live.subscriptionId,
    ).toBe(1);
    expect(
      pickLiveSubscription([live(1, PRO_VARIANT), live(2, PRO_VARIANT, "active", "2026-11-01")])
        ?.live.subscriptionId,
    ).toBe(2);
  });

  test("returns null when there are none", () => {
    expect(pickLiveSubscription([])).toBeNull();
  });
});
