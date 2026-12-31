import { describe, expect, test } from "bun:test";

import { checkoutFollowUpState } from "./checkout-follow-up";

import type { CheckoutFollowUpCandidate } from "./checkout-follow-up";
import type { Subscription } from "@/server/db/schema";

const NOW = new Date("2026-12-30T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);
const SECOND = 1000;
const HOUR = 60 * 60 * SECOND;

const checkout: CheckoutFollowUpCandidate["checkout"] = {
  id: 41,
  plan: "pro",
  interval: "monthly",
  source: "link_create",
  isInternal: false,
  createdAt: ago(30 * SECOND),
};

const due: CheckoutFollowUpCandidate = { checkout, subscription: null, answered: false };
const state = (candidate: CheckoutFollowUpCandidate | null, checkoutSucceeded = false) =>
  checkoutFollowUpState(candidate, { now: NOW, checkoutSucceeded });

// A Lemon Squeezy row; override what each case needs.
const subscriptionRow = (fields: Partial<Subscription>): Subscription => ({
  id: 1,
  userId: "user_follow_up",
  orderId: 1,
  subscriptionId: 9001,
  customerId: 1,
  renewsAt: new Date("2027-01-30T12:00:00Z"),
  createdAt: NOW,
  endsAt: null,
  status: "active",
  plan: "pro",
  billingInterval: "monthly",
  variantId: 0,
  productId: 0,
  providerUpdatedAt: null,
  pausedUntil: null,
  pauseScheduledUntil: null,
  promoDiscountEndedAt: null,
  cardBrand: "",
  cardLastFour: "",
  billingProvider: "lemonsqueezy",
  providerSubscriptionId: null,
  providerCustomerId: null,
  providerPriceId: null,
  ...fields,
});

describe("checkoutFollowUpState", () => {
  test("asks from 15 seconds to 72 hours after the checkout start", () => {
    expect(state(due).followUp?.checkoutStartId).toBe(41);
    const at = (age: number) => state({ ...due, checkout: { ...checkout, createdAt: ago(age) } });
    expect(at(15 * SECOND).followUp).not.toBeNull();
    expect(at(72 * HOUR).followUp).not.toBeNull();
    expect(at(72 * HOUR + SECOND)).toEqual({ followUp: null, retryInMs: null });
  });

  test("a checkout under 15 seconds old asks again once it is old enough", () => {
    const young = state({ ...due, checkout: { ...checkout, createdAt: ago(3 * SECOND) } });
    expect(young).toEqual({ followUp: null, retryInMs: 12 * SECOND });
  });

  test("hidden once a paid subscription started at or after the checkout", () => {
    // Cancelled and past its end: no live subscription, only the row the checkout created.
    const lapsed = { status: "expired", endsAt: ago(HOUR) };
    const atStart = subscriptionRow({ ...lapsed, createdAt: checkout.createdAt });
    expect(state({ ...due, subscription: atStart }).followUp).toBeNull();
    const before = subscriptionRow({ ...lapsed, createdAt: ago(30 * 24 * HOUR) });
    expect(state({ ...due, subscription: before }).followUp).not.toBeNull();
  });

  test("hidden while the account has a live subscription", () => {
    const live = subscriptionRow({ createdAt: ago(90 * 24 * HOUR) });
    expect(state({ ...due, subscription: live }).followUp).toBeNull();
  });

  test("hidden for internal checkouts, answered or dismissed ones and the success page", () => {
    expect(state({ ...due, checkout: { ...checkout, isInternal: true } }).followUp).toBeNull();
    expect(state({ ...due, answered: true }).followUp).toBeNull();
    expect(state(due, true).followUp).toBeNull();
    expect(state(null).followUp).toBeNull();
  });

  test("asks again for a newer checkout start after the last one was answered", () => {
    // The loader reads only the latest start, with its own feedback row.
    const newer = { ...due, checkout: { ...checkout, id: 42 }, answered: false };
    expect(state(newer).followUp?.checkoutStartId).toBe(42);
  });

  test("the reopen link keeps the checkout's plan and interval", () => {
    const ultra = { ...checkout, plan: "ultra" as const, interval: "annual" as const };
    const url = state({ ...due, checkout: ultra }).followUp?.reopenUrl ?? "";
    expect(url.startsWith("/dashboard/pricing?")).toBe(true);
    const params = new URLSearchParams(url.split("?")[1]);
    expect(params.get("plan")).toBe("ultra");
    expect(params.get("interval")).toBe("annual");
    expect(params.get("source")).toBe("checkout_return");
  });
});
