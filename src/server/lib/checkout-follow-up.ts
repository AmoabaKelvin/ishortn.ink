import { desc, eq } from "drizzle-orm";

import { getSubscriptionMode } from "@/lib/billing/plans";
import { buildCheckoutUrl, CHECKOUT_RETURN_SOURCE } from "@/lib/billing/upgrade";
import { db } from "@/server/db";
import { checkoutFeedback, checkoutStart, subscription } from "@/server/db/schema";

import type { CheckoutStart, Subscription } from "@/server/db/schema";
import type { DbClient } from "@/server/lib/user-plan";

const HOUR_MS = 60 * 60 * 1000;
// Younger checkouts may still be open in another tab, or about to be paid.
export const CHECKOUT_FOLLOW_UP_MIN_AGE_MS = 15 * 1000;
export const CHECKOUT_FOLLOW_UP_MAX_AGE_MS = 72 * HOUR_MS;

export type CheckoutFollowUpCandidate = {
  /** The account's most recent CheckoutStart. */
  checkout: Pick<CheckoutStart, "id" | "plan" | "interval" | "source" | "isInternal" | "createdAt">;
  subscription: Subscription | null;
  /** A CheckoutFeedback row (answer or dismissal) exists for `checkout.id`. */
  answered: boolean;
};

export type CheckoutFollowUp = {
  checkoutStartId: number;
  plan: CheckoutStart["plan"];
  interval: CheckoutStart["interval"];
  source: string | null;
  createdAt: Date;
  /** Opens the same plan and interval again, logged as `checkout_return`. */
  reopenUrl: string;
};

export type CheckoutFollowUpState = {
  followUp: CheckoutFollowUp | null;
  /** When the latest checkout is too young to ask about yet: ask again after this long. */
  retryInMs: number | null;
};

const NONE: CheckoutFollowUpState = { followUp: null, retryInMs: null };

/**
 * Whether to ask an account why its latest checkout wasn't paid: it is 15 seconds to 72 hours old,
 * not internal, not answered or dismissed, no paid subscription started at or after it, the account
 * has no live subscription, and the page isn't the checkout's success redirect (the order webhook
 * can land a few seconds after it).
 */
export function checkoutFollowUpState(
  candidate: CheckoutFollowUpCandidate | null,
  { now, checkoutSucceeded }: { now: Date; checkoutSucceeded: boolean },
): CheckoutFollowUpState {
  if (!candidate || checkoutSucceeded) return NONE;
  const { checkout, subscription: sub } = candidate;
  if (checkout.isInternal || candidate.answered) return NONE;
  if (getSubscriptionMode(sub) !== "checkout") return NONE;
  const paidPlan = sub?.plan === "pro" || sub?.plan === "ultra";
  if (paidPlan && sub.createdAt && sub.createdAt >= checkout.createdAt) return NONE;

  const age = now.getTime() - checkout.createdAt.getTime();
  if (age > CHECKOUT_FOLLOW_UP_MAX_AGE_MS) return NONE;
  if (age < CHECKOUT_FOLLOW_UP_MIN_AGE_MS) {
    return { followUp: null, retryInMs: CHECKOUT_FOLLOW_UP_MIN_AGE_MS - Math.max(0, age) };
  }

  return {
    followUp: {
      checkoutStartId: checkout.id,
      plan: checkout.plan,
      interval: checkout.interval,
      source: checkout.source,
      createdAt: checkout.createdAt,
      reopenUrl: buildCheckoutUrl(checkout.plan, checkout.interval, CHECKOUT_RETURN_SOURCE),
    },
    retryInMs: null,
  };
}

/** One indexed read: the account's latest checkout start, its feedback row and the subscription. */
export async function loadCheckoutFollowUpCandidate(
  userId: string,
  dbClient: Pick<DbClient, "select"> = db,
): Promise<CheckoutFollowUpCandidate | null> {
  const [row] = await dbClient
    .select({
      checkout: {
        id: checkoutStart.id,
        plan: checkoutStart.plan,
        interval: checkoutStart.interval,
        source: checkoutStart.source,
        isInternal: checkoutStart.isInternal,
        createdAt: checkoutStart.createdAt,
      },
      feedbackId: checkoutFeedback.id,
      subscription,
    })
    .from(checkoutStart)
    .leftJoin(checkoutFeedback, eq(checkoutFeedback.checkoutStartId, checkoutStart.id))
    .leftJoin(subscription, eq(subscription.userId, checkoutStart.userId))
    .where(eq(checkoutStart.userId, userId))
    .orderBy(desc(checkoutStart.createdAt), desc(checkoutStart.id))
    .limit(1);

  if (!row) return null;
  return { checkout: row.checkout, subscription: row.subscription, answered: !!row.feedbackId };
}

export async function getCheckoutFollowUp(
  userId: string,
  { now = new Date(), checkoutSucceeded = false } = {},
  dbClient: Pick<DbClient, "select"> = db,
): Promise<CheckoutFollowUpState> {
  const candidate = await loadCheckoutFollowUpCandidate(userId, dbClient);
  return checkoutFollowUpState(candidate, { now, checkoutSucceeded });
}
