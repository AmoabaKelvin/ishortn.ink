import { describe, expect, test } from "bun:test";

import { failedPaymentNotice } from "./failed-payment";

const PRO_VARIANT = 1811616;

const BASE_ROW: NonNullable<Parameters<typeof failedPaymentNotice>[0]> = {
  status: "active",
  endsAt: null,
  variantId: PRO_VARIANT,
  productId: 0,
  plan: "pro",
  billingProvider: "lemonsqueezy",
  subscriptionId: 42,
  providerSubscriptionId: null,
};

const row = (status: string, overrides: Partial<typeof BASE_ROW> = {}) => ({
  ...BASE_ROW,
  status,
  ...overrides,
});

describe("failedPaymentNotice", () => {
  test("asks for a card update while the plan still applies", () => {
    expect(failedPaymentNotice(row("past_due"), true)).toEqual({
      message: "Your last payment failed. Update your payment method to keep your plan.",
      source: null,
    });
    expect(failedPaymentNotice(row("unpaid"), true)?.source).toBe("billing_unpaid");
  });

  test("offers to restore the plan once an unpaid or past-due account is on Free", () => {
    const restore = {
      message:
        "Your last payment failed and Pro is paused. Update your payment method to restore it.",
    };
    expect(failedPaymentNotice(row("unpaid"), false)).toEqual({
      ...restore,
      source: "billing_unpaid",
    });
    expect(failedPaymentNotice(row("past_due"), false)).toEqual({ ...restore, source: null });
  });

  test.each(["active", "cancelled", "expired", "paused"])(
    "is null for a %s subscription",
    (status) => {
      expect(failedPaymentNotice(row(status), true)).toBeNull();
      expect(failedPaymentNotice(row(status), false)).toBeNull();
    },
  );

  test("is null on Free for Paddle rows, rows without a provider subscription and no row", () => {
    expect(
      failedPaymentNotice(
        row("unpaid", { billingProvider: "paddle", providerSubscriptionId: "sub_1" }),
        false,
      ),
    ).toBeNull();
    expect(failedPaymentNotice(row("unpaid", { subscriptionId: 0 }), false)).toBeNull();
    expect(failedPaymentNotice(null, false)).toBeNull();
  });
});
