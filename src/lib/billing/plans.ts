import { addMonths } from "date-fns";

import { isSelfHosted } from "@/lib/billing/self-hosted";

import type { Subscription } from "@/server/db/schema";

export type Plan = "free" | "pro" | "ultra";
export type BillingInterval = "monthly" | "annual";

type PlanCaps = {
  eventsLimit?: number; // undefined => unlimited
  // Visits over eventsLimit stored (not shown) until an upgrade releases them; undefined => none
  heldEventsLimit?: number;
  linksLimit?: number;
  folderLimit?: number;
  analyticsRangeLimitDays?: number;
  domainLimit?: number;
  geoRulesLimit?: number; // Max targeting rules (geo/device/OS) per link (undefined => unlimited)
  milestonesPerLinkLimit?: number; // Max milestones per link (undefined => unlimited)
  bioPageLimit?: number; // Max bio pages (undefined => unlimited)
  bioLinkBlocksPerPageLimit?: number; // Max link blocks per bio page (undefined => unlimited)
  bioEmbedBlocksPerPageLimit?: number; // Max embed blocks per bio page (undefined => unlimited)
  campaignLimit?: number; // Max ACTIVE campaigns (archived don't count; undefined => unlimited)
  qrCodeLimit?: number; // Max QR codes in the personal workspace (undefined => unlimited)
  bulkQrBatchLimit?: number; // Max QR codes created by one CSV import (0 => not available)
  scheduledReportLimit?: number; // Max emailed report schedules per workspace (0 => not available)
};

// Lemon Squeezy variant IDs per plan + billing interval.
// NOTE: these are hardcoded live IDs. The recommended hardening is to move them
// to env vars so Live/Test never drift (see billing follow-up).
const PRO_MONTHLY_VARIANT_ID = 1811616; // $8/mo — new signups
const PRO_LEGACY_MONTHLY_VARIANT_ID = 441105; // $5/mo — grandfathered subscribers
const PRO_ANNUAL_VARIANT_ID = 1809620;
const ULTRA_MONTHLY_VARIANT_ID = 1108002;
const ULTRA_ANNUAL_VARIANT_ID = 1809627;

// Recognition sets for getPlanFromIds (include legacy/test-mode variant ids).
const PRO_VARIANT_IDS = new Set([
  PRO_MONTHLY_VARIANT_ID,
  PRO_LEGACY_MONTHLY_VARIANT_ID,
  PRO_ANNUAL_VARIANT_ID,
  415248,
]);
const PRO_PRODUCT_IDS = new Set([441105, 306137]); // include known sample payload product_id
const ULTRA_VARIANT_IDS = new Set([ULTRA_MONTHLY_VARIANT_ID, ULTRA_ANNUAL_VARIANT_ID, 1134595]);
const ULTRA_PRODUCT_IDS = new Set([1108002]);

const ANNUAL_VARIANT_IDS = new Set([PRO_ANNUAL_VARIANT_ID, ULTRA_ANNUAL_VARIANT_ID]);

export const PLAN_VARIANT_IDS = {
  pro: { monthly: PRO_MONTHLY_VARIANT_ID, annual: PRO_ANNUAL_VARIANT_ID },
  ultra: { monthly: ULTRA_MONTHLY_VARIANT_ID, annual: ULTRA_ANNUAL_VARIANT_ID },
} satisfies Record<Exclude<Plan, "free">, Record<BillingInterval, number>>;

export function getVariantId(plan: Exclude<Plan, "free">, interval: BillingInterval): number {
  return PLAN_VARIANT_IDS[plan][interval];
}

export function isLegacyProVariant(variantId?: number | null): boolean {
  return variantId === PRO_LEGACY_MONTHLY_VARIANT_ID;
}

export function getIntervalFromVariantId(variantId?: number | null): BillingInterval {
  return variantId && ANNUAL_VARIANT_IDS.has(variantId) ? "annual" : "monthly";
}

type ProviderSubscriptionFields = {
  billingProvider?: string | null;
  subscriptionId?: number | null;
  providerSubscriptionId?: string | null;
  variantId?: number | null;
  billingInterval?: BillingInterval | null;
};

// Partial rows without the column read as Lemon Squeezy, matching the column default.
function isPaddle(subscription: ProviderSubscriptionFields): boolean {
  return subscription.billingProvider === "paddle";
}

/** Whether the row is backed by a subscription the provider knows about. */
export function hasProviderSubscription(subscription?: ProviderSubscriptionFields | null): boolean {
  if (!subscription) return false;
  if (isPaddle(subscription)) return !!subscription.providerSubscriptionId;
  return (subscription.subscriptionId ?? 0) > 0;
}

/**
 * The billing interval of a subscription: Lemon Squeezy rows map their variant, Paddle rows have
 * no variant and read the stored `billingInterval`.
 */
export function subscriptionInterval(
  subscription?: ProviderSubscriptionFields | null,
): BillingInterval {
  if (subscription && isPaddle(subscription)) return subscription.billingInterval ?? "monthly";
  return getIntervalFromVariantId(subscription?.variantId);
}

type PlanCapsByPlan = { [P in Plan]: PlanCaps };

export const PLAN_CAPS: PlanCapsByPlan = {
  free: {
    eventsLimit: 1000,
    heldEventsLimit: 10000,
    linksLimit: 30,
    folderLimit: 0,
    analyticsRangeLimitDays: 7,
    domainLimit: 0,
    geoRulesLimit: 0, // Targeting rules not available for free plan
    milestonesPerLinkLimit: 0,
    bioPageLimit: 1,
    bioLinkBlocksPerPageLimit: 3,
    bioEmbedBlocksPerPageLimit: 1,
    campaignLimit: 1,
    qrCodeLimit: 5,
    bulkQrBatchLimit: 0,
    scheduledReportLimit: 0,
  },
  pro: {
    eventsLimit: 10000,
    linksLimit: 1000,
    folderLimit: 5,
    domainLimit: 3,
    geoRulesLimit: 3, // Pro plan allows 3 targeting rules per link
    milestonesPerLinkLimit: 5,
    bioPageLimit: 3,
    campaignLimit: 2,
    bulkQrBatchLimit: 100,
    scheduledReportLimit: 3,
  },
  ultra: {
    // unlimited
  },
};

/** Days a Free visit held past the monthly event quota is kept (see held-visits.ts). */
export const HELD_VISIT_RETENTION_DAYS = 30;

/**
 * Lifetime number of CSV-imported links on the workspace's own active custom
 * domain that skip the monthly link limit on capped paid plans. Moving a branded
 * domain from another shortener is migration, not new link creation, and would
 * otherwise take several months of allowance.
 */
export const CUSTOM_DOMAIN_IMPORT_ALLOWANCE = 5000;

export type ApiRateLimits = {
  perMinute: number;
  perDay: number;
};

// Requests to the key-authenticated /api/v1 endpoints, shared by all of an
// account's API keys (keys are free to mint, so a per-key budget would be no limit).
export const API_RATE_LIMITS = {
  free: { perMinute: 60, perDay: 1000 },
  pro: { perMinute: 300, perDay: 10000 },
  ultra: { perMinute: 1200, perDay: 100000 },
} satisfies Record<Plan, ApiRateLimits>;

export function getApiRateLimits(plan: Plan): ApiRateLimits {
  return API_RATE_LIMITS[plan];
}

export function getPlanFromIds(variantId?: number | null, productId?: number | null): Plan | null {
  if (variantId && ULTRA_VARIANT_IDS.has(variantId)) return "ultra";
  if (productId && ULTRA_PRODUCT_IDS.has(productId)) return "ultra";
  if (variantId && PRO_VARIANT_IDS.has(variantId)) return "pro";
  if (productId && PRO_PRODUCT_IDS.has(productId)) return "pro";
  return null;
}

// Lemon Squeezy statuses that grant paid access outright.
export const ENTITLED_SUBSCRIPTION_STATUSES = ["active", "on_trial", "past_due"];
const ENTITLED_STATUSES = new Set(ENTITLED_SUBSCRIPTION_STATUSES);

/**
 * Whether a subscription currently grants paid access. Honors the paid period:
 * active/on_trial/past_due are entitled, and a `cancelled` subscription stays
 * entitled until its `endsAt` passes (users keep access until the end of the
 * period they already paid for).
 */
export function isSubscriptionEntitled(
  subscription?: Subscription | null,
  nowMs = Date.now(),
): boolean {
  if (!subscription) return false;

  const status = subscription.status ?? "";
  if (ENTITLED_STATUSES.has(status)) return true;

  if (status === "cancelled" && subscription.endsAt) {
    return subscription.endsAt.getTime() > nowMs;
  }

  return false;
}

export function resolvePlan(subscription?: Subscription | null, nowMs = Date.now()): Plan {
  if (isSelfHosted()) return "ultra";
  if (!subscription || !isSubscriptionEntitled(subscription, nowMs)) {
    return "free";
  }

  const mappedPlan =
    getPlanFromIds(subscription.variantId, subscription.productId) ?? subscription.plan;

  if (mappedPlan === "ultra" || mappedPlan === "pro") {
    return mappedPlan;
  }

  // Rows with no recognised variant and no stored paid plan (e.g. `plan: "free"`
  // with zeroed ids) carry no evidence of a paid subscription.
  return "free";
}

/**
 * How a plan change applies to a user's subscription:
 * - `checkout`: no paid subscription, so start a new hosted checkout.
 * - `update`: a live paid subscription, changed in place with the provider.
 * - `resume`: cancelled but still inside the paid period, or paused; it must be
 *   resumed rather than replaced, or the user would end up with two subscriptions. A Paddle
 *   subscription with a scheduled pause is also resumed first.
 */
export type SubscriptionMode = "checkout" | "update" | "resume";

export function getSubscriptionMode(subscription?: Subscription | null): SubscriptionMode {
  if (!subscription || !hasProviderSubscription(subscription)) return "checkout";
  // A paused subscription grants only Free access but still exists with the provider.
  if (subscription.status === "paused") return "resume";
  if (resolvePlan(subscription) === "free") return "checkout";
  // Paddle refuses item changes while a scheduled change exists, so a scheduled pause has to be
  // removed (resumed) before the plan can change.
  if (scheduledPause(subscription)) return "resume";

  return subscription.status === "cancelled" ? "resume" : "update";
}

/**
 * A pause that is scheduled but not yet in effect: it starts at the end of the paid period
 * (`renewsAt`) and billing resumes on the returned date. Paddle holds it as a scheduled change
 * (`pausedUntil`, see normalizePaddleSubscription); Lemon Squeezy can't schedule one, so its rows
 * keep the request in `pauseScheduledUntil` until the scheduled-pauses cron applies it.
 */
export function scheduledPause(
  subscription?: {
    billingProvider?: string | null;
    status?: string | null;
    renewsAt?: Date | null;
    pausedUntil?: Date | null;
    pauseScheduledUntil?: Date | null;
  } | null,
): { startsAt: Date | null; resumesAt: Date } | null {
  if (subscription?.status !== "active") return null;
  const resumesAt =
    subscription.billingProvider === "paddle"
      ? subscription.pausedUntil
      : subscription.pauseScheduledUntil;
  if (!resumesAt) return null;
  return { startsAt: subscription.renewsAt ?? null, resumesAt };
}

/**
 * How long before renewal a scheduled Lemon Squeezy pause is sent to the provider. The cron runs
 * every 15 minutes, so this leaves several attempts before the renewal charge; the customer gives
 * up at most this much of the paid period.
 */
export const LEMON_SQUEEZY_PAUSE_LEAD_MS = 60 * 60 * 1000;

/**
 * When a Lemon Squeezy pause of `months` requested at `now` starts and ends. It starts at renewal
 * so the paid period is kept; with renewal already inside the lead window (or unknown) there is no
 * time to schedule it, so it is applied at once (`applyNow`).
 */
export function lemonSqueezyPauseWindow(
  months: number,
  renewsAt: Date | null | undefined,
  now = new Date(),
) {
  const startsAt = renewsAt && renewsAt > now ? renewsAt : now;
  return {
    startsAt,
    resumesAt: pauseResumesAt(months, startsAt),
    applyNow: startsAt.getTime() - now.getTime() <= LEMON_SQUEEZY_PAUSE_LEAD_MS,
  };
}

export const PAUSE_MONTH_OPTIONS = [1, 2, 3] as const;

/**
 * Whether cancelling to Free first offers a billing pause. Only active monthly subscriptions:
 * an annual one is paid up for the year, so pausing invoices for a few months would only take
 * its paid features away.
 */
export function canOfferPause(
  subscription?: (ProviderSubscriptionFields & { status?: string | null }) | null,
): boolean {
  return (
    hasProviderSubscription(subscription) &&
    subscription?.status === "active" &&
    subscriptionInterval(subscription) === "monthly"
  );
}

/** When billing restarts for a pause of `months` starting at `now`. */
export function pauseResumesAt(months: number, now = new Date()): Date {
  return addMonths(now, months);
}

export function getPlanCaps(plan: Plan): PlanCaps {
  return PLAN_CAPS[plan];
}

export function isUnlimitedEvents(plan: Plan): boolean {
  return PLAN_CAPS[plan].eventsLimit === undefined;
}

export function isUnlimitedLinks(plan: Plan): boolean {
  return PLAN_CAPS[plan].linksLimit === undefined;
}

export function isUnlimitedFolders(plan: Plan): boolean {
  return PLAN_CAPS[plan].folderLimit === undefined;
}

export function isUnlimitedDomains(plan: Plan): boolean {
  return PLAN_CAPS[plan].domainLimit === undefined;
}

export function getGeoRulesLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].geoRulesLimit;
}

export function isUnlimitedGeoRules(plan: Plan): boolean {
  return PLAN_CAPS[plan].geoRulesLimit === undefined;
}

export function canUseGeoRules(plan: Plan): boolean {
  const limit = PLAN_CAPS[plan].geoRulesLimit;
  return limit === undefined || limit > 0;
}

export function getMilestonesPerLinkLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].milestonesPerLinkLimit;
}

export function canUseMilestones(plan: Plan): boolean {
  const limit = PLAN_CAPS[plan].milestonesPerLinkLimit;
  return limit === undefined || limit > 0;
}

// ----------------------------------------------------------------------------
// Bio pages (link-in-bio)
// ----------------------------------------------------------------------------

export function getBioPageLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].bioPageLimit;
}

export function getBioLinkBlockLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].bioLinkBlocksPerPageLimit;
}

export function getBioEmbedBlockLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].bioEmbedBlocksPerPageLimit;
}

/** Pro+ may add image blocks to their bio page. */
export function canUseBioImageBlocks(plan: Plan): boolean {
  return plan !== "free";
}

/** Pro+ may remove the "Made with iShortn" badge from their bio page. */
export function canRemoveBioBranding(plan: Plan): boolean {
  return plan !== "free";
}

/** Pro+ may customize bio-page themes beyond the curated presets. */
export function canUseBioCustomThemes(plan: Plan): boolean {
  return plan !== "free";
}

/** Pro+ may serve a bio page on a custom domain. */
export function canUseBioCustomDomain(plan: Plan): boolean {
  return plan !== "free";
}

/** Ultra-only: per-block UTM attribution on bio links. */
export function canUseBioUtmPerBlock(plan: Plan): boolean {
  return plan === "ultra";
}

/** Ultra-only: schedule bio blocks to reveal/hide at set times. */
export function canScheduleBioBlocks(plan: Plan): boolean {
  return plan === "ultra";
}

// ----------------------------------------------------------------------------
// Links
// ----------------------------------------------------------------------------

/** Pro+ may set UTM parameters on a link. Saved UTM templates stay Ultra-only. */
export function canUseLinkUtmParams(plan: Plan): boolean {
  return plan !== "free";
}

export const LINK_UTM_PLAN_MESSAGE =
  "UTM parameters are available on Pro and Ultra plans. Please upgrade to use this feature.";

// ----------------------------------------------------------------------------
// Campaigns
// ----------------------------------------------------------------------------

export function getCampaignLimit(plan: Plan): number | undefined {
  return PLAN_CAPS[plan].campaignLimit;
}

/** Pro+ campaigns carry UTM defaults stamped onto member links at save time. */
export function canUseCampaignUtmDefaults(plan: Plan): boolean {
  return plan !== "free";
}

// ----------------------------------------------------------------------------
// Webhooks
// ----------------------------------------------------------------------------

// Ultra has a ceiling too: every endpoint costs a fetch per event.
const WEBHOOK_ENDPOINT_LIMITS = { free: 0, pro: 3, ultra: 10 } satisfies Record<Plan, number>;

/** Max webhook endpoints per workspace; 0 means webhooks aren't available. */
export function getWebhookEndpointLimit(plan: Plan): number {
  return WEBHOOK_ENDPOINT_LIMITS[plan];
}
