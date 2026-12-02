import { z } from "zod";

import { env } from "@/env.mjs";
import { ENTITLED_SUBSCRIPTION_STATUSES, getPlanFromIds } from "@/lib/billing/plans";
import { PaddleApiError, getPaddleClient } from "@/lib/paddle/client";
import { normalizePaddleSubscription, paddleSubscriptionSchema } from "@/lib/paddle/normalize";
import { lemonsqueezySubscriptionAttributesSchema } from "@/lib/types/lemonsqueezy";
import { parseProviderUpdatedAt } from "@/server/api/routers/lemonsqueezy/utils";

import type { PaddleClient, PaddleSubscription } from "@/lib/paddle/client";
import type { Subscription } from "@/server/db/schema";

export type ProviderSubscriptionState = {
  status: string;
  endsAt: Date | null;
  updatedAt: Date | null;
};

export type ProviderSubscriptionRef = Pick<
  Subscription,
  "billingProvider" | "subscriptionId" | "providerSubscriptionId"
>;

export type ProviderSubscriptionLookup = (
  sub: ProviderSubscriptionRef,
) => Promise<ProviderSubscriptionState>;

/** The provider has no subscription with this id (404). */
export class ProviderSubscriptionNotFoundError extends Error {}

/** The row's provider isn't configured in this environment, so it can't be checked. */
export class ProviderNotConfiguredError extends Error {}

/**
 * A Paddle subscription in the app's (Lemon Squeezy) status vocabulary: `canceled` reads as
 * `expired`, a scheduled cancel as `cancelled` with its end date.
 */
export function paddleSubscriptionState(sub: PaddleSubscription): ProviderSubscriptionState {
  const normalized = normalizePaddleSubscription(paddleSubscriptionSchema.parse(sub));
  return {
    status: normalized.status,
    endsAt: normalized.endsAt,
    updatedAt: normalized.providerUpdatedAt,
  };
}

async function lookupPaddleSubscription(
  id: string,
  client: Pick<PaddleClient, "getSubscription"> | null,
): Promise<ProviderSubscriptionState> {
  if (!client) throw new ProviderNotConfiguredError("Paddle is not configured");
  try {
    return paddleSubscriptionState(await client.getSubscription(id));
  } catch (err) {
    if (err instanceof PaddleApiError && err.status === 404) {
      throw new ProviderSubscriptionNotFoundError(`subscription ${id} not found`);
    }
    throw err;
  }
}

async function lookupLemonSqueezySubscription(
  subscriptionId: number,
): Promise<ProviderSubscriptionState> {
  // Imported on use: this module is in the API auth path (via grace.ts), which never calls it.
  const [{ getSubscription }, { configureLemonSqueezy }] = await Promise.all([
    import("@lemonsqueezy/lemonsqueezy.js"),
    import("@/lib/config/lemonsqueezy"),
  ]);
  configureLemonSqueezy();
  const { data, error, statusCode } = await getSubscription(subscriptionId);
  if (statusCode === 404) {
    throw new ProviderSubscriptionNotFoundError(`subscription ${subscriptionId} not found`);
  }
  if (error || !data) throw new Error(error?.message ?? "empty subscription response");
  const { status, ends_at, updated_at } = data.data.attributes;
  return {
    status,
    endsAt: ends_at ? new Date(ends_at) : null,
    updatedAt: parseProviderUpdatedAt(updated_at),
  };
}

/**
 * The subscription's current state at the provider stored on the row. Throws when it can't be
 * read, and ProviderNotConfiguredError for a Paddle row while Paddle isn't configured.
 */
export async function lookupProviderSubscription(
  sub: ProviderSubscriptionRef,
  paddleClient: Pick<PaddleClient, "getSubscription"> | null = getPaddleClient(),
): Promise<ProviderSubscriptionState> {
  if (sub.billingProvider === "paddle") {
    return lookupPaddleSubscription(sub.providerSubscriptionId ?? "", paddleClient);
  }
  return lookupLemonSqueezySubscription(sub.subscriptionId ?? 0);
}

/**
 * Lemon Squeezy statuses that end a failed renewal for good. The
 * update-payment-method link can't restore an expired subscription, and a
 * cancelled one is no longer retrying the payment.
 */
export function isEndedProviderStatus(status: string): boolean {
  return status === "expired" || status === "cancelled";
}

// Lemon Squeezy statuses for a renewal that failed: retrying, then retries exhausted.
export const FAILED_PAYMENT_STATUSES = ["past_due", "unpaid"];

/**
 * Whether Lemon Squeezy has ended a subscription the local row still holds in
 * `localStatus`. Expired always counts. A cancelled failed renewal is no longer
 * retrying the payment, but a cancelled paid one keeps its plan until `ends_at`.
 */
export function providerEndedSubscription(
  localStatus: string,
  provider: ProviderSubscriptionState,
  now: Date,
): boolean {
  if (provider.status === "expired") return true;
  if (provider.status !== "cancelled") return false;
  return (
    FAILED_PAYMENT_STATUSES.includes(localStatus) || (!!provider.endsAt && provider.endsAt <= now)
  );
}

// ----------------------------------------------------------------------------
// A customer's live Lemon Squeezy subscriptions
// ----------------------------------------------------------------------------

/** A Lemon Squeezy subscription that is billing or retrying a renewal. */
export type LiveLemonSqueezySubscription = {
  subscriptionId: number;
  customerId: number;
  orderId: number;
  variantId: number;
  productId: number;
  status: string;
  renewsAt: Date | null;
  endsAt: Date | null;
  createdAt: Date;
  updatedAt: Date | null;
  cardBrand: string | null;
  cardLastFour: string | null;
};

export type CustomerSubscriptionsLookup = (customer: {
  customerId: number;
  email: string | null;
}) => Promise<LiveLemonSqueezySubscription[]>;

// Lemon Squeezy renews or expires an active subscription within days of renews_at, so one still
// `active` long after it is an orphan (its order refunded as fraudulent, say) that isn't billing.
const STALE_RENEWAL_MS = 35 * 24 * 60 * 60 * 1000;

/** Whether a subscription reads as active but its renewal date passed more than 35 days ago. */
export function isStaleActiveSubscription(
  sub: { status: string | null; renewsAt: Date | null },
  now: Date,
): boolean {
  return (
    sub.status === "active" &&
    !!sub.renewsAt &&
    sub.renewsAt.getTime() < now.getTime() - STALE_RENEWAL_MS
  );
}

const subscriptionResourceSchema = z.object({
  type: z.literal("subscriptions"),
  id: z.string(),
  attributes: lemonsqueezySubscriptionAttributesSchema,
});

const orderResourceSchema = z.object({
  type: z.literal("orders"),
  id: z.string(),
  attributes: z.object({ status: z.string(), refunded: z.boolean().optional() }),
});

/**
 * The live subscriptions among Lemon Squeezy JSON:API resources; anything else is skipped. So
 * is a subscription whose order is among the resources and was refunded or marked fraudulent,
 * or that reads as active long after its renewal date (isStaleActiveSubscription).
 */
export function liveLemonSqueezySubscriptions(
  resources: unknown[],
  now = new Date(),
): LiveLemonSqueezySubscription[] {
  const voidOrderIds = new Set(
    resources.flatMap((resource) => {
      const order = orderResourceSchema.safeParse(resource);
      if (!order.success) return [];
      const { status, refunded } = order.data.attributes;
      return refunded || status === "refunded" || status === "fraudulent"
        ? [Number.parseInt(order.data.id)]
        : [];
    }),
  );
  return resources.flatMap((resource) => {
    const parsed = subscriptionResourceSchema.safeParse(resource);
    if (!parsed.success) return [];
    const { id, attributes } = parsed.data;
    if (!ENTITLED_SUBSCRIPTION_STATUSES.includes(attributes.status)) return [];
    if (voidOrderIds.has(attributes.order_id)) return [];
    const renewsAt = parseProviderUpdatedAt(attributes.renews_at);
    if (isStaleActiveSubscription({ status: attributes.status, renewsAt }, now)) return [];
    return [
      {
        subscriptionId: Number.parseInt(id),
        customerId: attributes.customer_id,
        orderId: attributes.order_id,
        variantId: attributes.variant_id,
        productId: attributes.product_id,
        status: attributes.status,
        renewsAt,
        endsAt: parseProviderUpdatedAt(attributes.ends_at),
        createdAt: parseProviderUpdatedAt(attributes.created_at) ?? new Date(0),
        updatedAt: parseProviderUpdatedAt(attributes.updated_at),
        cardBrand: attributes.card_brand,
        cardLastFour: attributes.card_last_four,
      },
    ];
  });
}

/**
 * The live (active, on_trial or past_due) Lemon Squeezy subscriptions of a customer: by
 * customer id, falling back to the subscriptions bought with `email` when the customer has none
 * (rows without a customer id, or a repeat purchase that Lemon Squeezy filed under a new
 * customer). Orders come along so refunded and fraudulent ones are skipped. Throws when the
 * provider can't be read.
 */
export const lookupCustomerSubscriptions: CustomerSubscriptionsLookup = async ({
  customerId,
  email,
}) => {
  // Imported on use, like lookupLemonSqueezySubscription.
  const [{ getCustomer, listSubscriptions }, { configureLemonSqueezy }] = await Promise.all([
    import("@lemonsqueezy/lemonsqueezy.js"),
    import("@/lib/config/lemonsqueezy"),
  ]);
  configureLemonSqueezy();
  if (customerId > 0) {
    const { data, error, statusCode } = await getCustomer(customerId, {
      include: ["subscriptions", "orders"],
    });
    if (error && statusCode !== 404) throw new Error(error.message);
    const live = liveLemonSqueezySubscriptions(data?.included ?? []);
    if (live.length > 0) return live;
  }
  if (!email) return [];
  const { data, error } = await listSubscriptions({
    filter: { userEmail: email, storeId: env.LEMONSQUEEZY_STORE_ID },
    include: ["order"],
    page: { size: 100 },
  });
  if (error || !data) throw new Error(error?.message ?? "empty subscriptions response");
  return liveLemonSqueezySubscriptions([...data.data, ...(data.included ?? [])]);
};

/**
 * The subscription a row should hold when a customer has several live ones: the highest plan,
 * then one that isn't retrying a payment, then the newest. `others` are the rest, which are
 * billing too (duplicate billing to look at).
 */
export function pickLiveSubscription(subscriptions: LiveLemonSqueezySubscription[]): {
  live: LiveLemonSqueezySubscription;
  others: LiveLemonSqueezySubscription[];
} | null {
  const rank = (sub: LiveLemonSqueezySubscription) =>
    getPlanFromIds(sub.variantId, sub.productId) === "ultra" ? 1 : 0;
  const [live, ...others] = [...subscriptions].sort(
    (a, b) =>
      rank(b) - rank(a) ||
      Number(a.status === "past_due") - Number(b.status === "past_due") ||
      b.createdAt.getTime() - a.createdAt.getTime(),
  );
  return live ? { live, others } : null;
}
