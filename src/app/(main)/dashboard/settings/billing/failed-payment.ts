import { PLAN_NAMES, subscribedPlan } from "@/lib/billing/entitlements";
import { hasProviderSubscription } from "@/lib/billing/plans";

import type { PaymentUpdateSource } from "@/lib/billing/entitlements";
import type { Subscription } from "@/server/db/schema";

type FailedPaymentSubscription = Pick<
  Subscription,
  | "status"
  | "endsAt"
  | "variantId"
  | "productId"
  | "plan"
  | "billingProvider"
  | "subscriptionId"
  | "providerSubscriptionId"
>;

export type FailedPaymentNotice = {
  message: string;
  /** Sent with `payment_update_clicked`; null where clicks aren't attributed. */
  source: PaymentUpdateSource | null;
};

/**
 * The billing card's failed-payment box. While the plan still applies (renewal retries or the
 * grace period) the card update keeps it; once the account is on Free, a Lemon Squeezy
 * subscription that is still `past_due` or `unpaid` is restored by the same card update.
 */
export function failedPaymentNotice(
  subscription: FailedPaymentSubscription | null | undefined,
  isPaid: boolean,
): FailedPaymentNotice | null {
  const status = subscription?.status;
  if (status !== "past_due" && status !== "unpaid") return null;
  const source = status === "unpaid" ? "billing_unpaid" : null;
  if (isPaid) {
    return {
      message: "Your last payment failed. Update your payment method to keep your plan.",
      source,
    };
  }
  if (subscription?.billingProvider === "paddle" || !hasProviderSubscription(subscription)) {
    return null;
  }
  const plan = subscribedPlan(subscription);
  if (plan === "free") return null;
  return {
    message: `Your last payment failed and ${PLAN_NAMES[plan]} is paused. Update your payment method to restore it.`,
    source,
  };
}
