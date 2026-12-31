import { PLAN_CAPS } from "./plans";

import type { BillingInterval, Plan, SubscriptionMode } from "./plans";
import type { Promo } from "./promo";

export type UpgradePlan = Exclude<Plan, "free">;

const UPGRADE_PLAN_NAMES = { pro: "Pro", ultra: "Ultra" } satisfies Record<UpgradePlan, string>;

// Prompts that showed a promo offer add campaign UTMs so their checkouts attribute to it.
function withPromoUtm(params: URLSearchParams, source: string, promo?: Promo | null) {
  if (promo) {
    params.set("utm_source", "app");
    params.set("utm_medium", "upgrade_prompt");
    params.set("utm_campaign", promo.utmCampaign);
    params.set("utm_content", source);
  }
  return `/dashboard/pricing?${params.toString()}`;
}

/** Where every upgrade prompt leads: the pricing page with the plan that removes the limit. */
export function buildUpgradeUrl(
  requiredPlan: UpgradePlan,
  source: string,
  promo?: Promo | null,
): string {
  return withPromoUtm(new URLSearchParams({ highlight: requiredPlan, source }), source, promo);
}

/**
 * The pricing page entry that opens the hosted checkout on arrival (resolveAutoUpgradePlan), for
 * prompts shown to accounts whose upgrade is a new checkout. The checkout is logged under `source`.
 */
export function buildCheckoutUrl(
  plan: UpgradePlan,
  interval: BillingInterval,
  source: string,
  promo?: Promo | null,
): string {
  return withPromoUtm(new URLSearchParams({ plan, interval, source }), source, promo);
}

/** Logged on checkouts opened from the checkout reminder email's button. */
export const CHECKOUT_REMINDER_SOURCE = "checkout_reminder";

/** Logged on checkouts reopened from the in-app card shown after an unpaid checkout. */
export const CHECKOUT_RETURN_SOURCE = "checkout_return";

/** The interval limit-moment prompts quote and check out on: the pricing default for Free. */
export const UPGRADE_PROMPT_INTERVAL: BillingInterval = "monthly";

/** Where a limit-moment prompt's click led: straight to checkout, or to the plan comparison. */
export type UpgradePromptCta = "checkout" | "compare";

/** `price_shown` on upgrade impressions, e.g. "pro_monthly". */
export const priceShownKey = (plan: UpgradePlan, interval: BillingInterval) =>
  `${plan}_${interval}`;

/** The next plan up, for limits that apply on every plan below Ultra (Pro caps lift on Ultra). */
export function nextPlanFor(plan: Plan): UpgradePlan {
  return plan === "free" ? "pro" : "ultra";
}

const FREE_ANALYTICS_DAYS = PLAN_CAPS.free.analyticsRangeLimitDays;
const FREE_EVENTS_LIMIT = PLAN_CAPS.free.eventsLimit?.toLocaleString("en-US");
const VISITS_CAP_REASON = `Recording every click after ${FREE_EVENTS_LIMIT} a month is on {plan}`;
const HIDDEN_CLICKS_REASON = `Every click older than ${FREE_ANALYTICS_DAYS} days is on {plan}`;
const HELD_CLICKS_REASON = "The clicks saved past your monthly limit are on {plan}";

/**
 * Weekly summary email upgrade links, keyed by the email's upgrade reason. They land on the
 * analytics overview (`weeklySummaryUpgradePath`), which opens the upgrade card for the source.
 */
export const WEEKLY_SUMMARY_UPGRADE_SOURCES = {
  history: "weekly_summary_history",
  cap: "weekly_summary_cap",
  paused: "weekly_summary_paused",
} as const;

export type WeeklySummaryUpgradeReason = keyof typeof WEEKLY_SUMMARY_UPGRADE_SOURCES;

const WEEKLY_SUMMARY_REASONS: readonly WeeklySummaryUpgradeReason[] = ["history", "cap", "paused"];

/** Where a weekly summary upgrade link lands: the analytics overview with its upgrade card. */
export const weeklySummaryUpgradePath = (reason: WeeklySummaryUpgradeReason) =>
  `/dashboard/analytics/overview?source=${WEEKLY_SUMMARY_UPGRADE_SOURCES[reason]}`;

/** The weekly summary upgrade reason a `?source=` names, or null for any other value. */
export function weeklySummaryUpgradeReason(
  source: string | null | undefined,
): WeeklySummaryUpgradeReason | null {
  for (const reason of WEEKLY_SUMMARY_REASONS) {
    if (WEEKLY_SUMMARY_UPGRADE_SOURCES[reason] === source) return reason;
  }
  return null;
}

/** Prompts about the clicks the Free analytics window hides; the pricing line can name the count. */
export const HIDDEN_CLICKS_SOURCES: ReadonlySet<string> = new Set([
  "sidebar_hidden_clicks",
  "link_analytics",
  "analytics_overview",
  "analytics_chart",
  WEEKLY_SUMMARY_UPGRADE_SOURCES.history,
]);

/** Hidden clicks from which a hidden-clicks prompt opens the checkout instead of the pricing page. */
export const HIDDEN_CLICKS_CHECKOUT_MIN = 50;

/** Whether a Free hidden-clicks prompt quotes the price and leads with the checkout. */
export const hiddenClicksPromptsCheckout = (source: string, hiddenClicks: number) =>
  HIDDEN_CLICKS_SOURCES.has(source) && hiddenClicks >= HIDDEN_CLICKS_CHECKOUT_MIN;

const DAY_MS = 24 * 60 * 60 * 1000;

export type CapForecast = {
  /** UTC midnight of the day the month's tracked clicks are projected to reach the cap. */
  stopDay: Date;
  /** Projected clicks past the cap this month, rounded down to 50 (at least 50). */
  unrecorded: number;
};

/**
 * When this month's tracked clicks reach the cap at the pace so far, for accounts at least half
 * way there. Null when the pace stays under the cap, or the cap is reached today, already, or
 * only next month. The first days count as 3 so one busy morning doesn't forecast the cap.
 */
export function capForecast({
  count,
  limit,
  now,
}: {
  count: number;
  limit: number | null;
  now: Date;
}): CapForecast | null {
  if (!limit || count < limit / 2 || count >= limit) return null;
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const monthStart = Date.UTC(year, month, 1);
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const elapsedDays = Math.max(3, (now.getTime() - monthStart) / DAY_MS);
  const rate = count / elapsedDays;
  const projected = rate * daysInMonth;
  if (projected < limit) return null;
  const stopDay = new Date(monthStart + Math.ceil(limit / rate) * DAY_MS);
  const today = Date.UTC(year, month, now.getUTCDate());
  if (stopDay.getTime() <= today || stopDay.getUTCMonth() !== month) return null;
  return { stopDay, unrecorded: Math.max(50, Math.floor((projected - limit) / 50) * 50) };
}

/**
 * The sidebar's "Use links.<domain>" prompt waits for an account that is actively creating links:
 * at least this many in the last SIDEBAR_DOMAIN_RECENT_DAYS days.
 */
export const SIDEBAR_DOMAIN_MIN_RECENT_LINKS = 3;
export const SIDEBAR_DOMAIN_RECENT_DAYS = 30;

// Reason line shown above the pricing cards, keyed by upgrade source. `{plan}`
// becomes the highlighted plan's name. Unknown sources, and the generic entry points
// (sidebar_free, sidebar_free_at_limit, promo_banner), show no line.
const UPGRADE_REASONS = new Map(
  Object.entries({
    analytics_cap_forecast: VISITS_CAP_REASON,
    analytics_chart: HIDDEN_CLICKS_REASON,
    analytics_export: "Exporting clicks to CSV is on {plan}",
    analytics_overview: HIDDEN_CLICKS_REASON,
    analytics_overview_cap_forecast: VISITS_CAP_REASON,
    analytics_range: "Your full analytics history is on {plan}",
    api_access: "API access is on {plan}",
    bio_branding: "Removing iShortn branding is on {plan}",
    bio_custom_domain: "Custom domains for bio pages are on {plan}",
    bio_link_block_limit: "More link blocks per bio page are on {plan}",
    bio_page_limit: "More bio pages are on {plan}",
    bio_scheduled_blocks: "Scheduled bio blocks are on {plan}",
    bio_theme: "Theme customization is on {plan}",
    bulk_import: "Bulk link import is on {plan}",
    bulk_qr: "Bulk QR codes are on {plan}",
    campaign_create: "More active campaigns are on {plan}",
    campaign_unarchive: "More active campaigns are on {plan}",
    campaign_utm_defaults: "Campaign UTM defaults are on {plan}",
    custom_domain: "Custom domains are on {plan}",
    // Pro accounts get these too (with Ultra), so the line can't name the Free cap.
    events_email_80: "More tracked clicks each month are on {plan}",
    events_email_90: "More tracked clicks each month are on {plan}",
    events_email_100: "Recording every click again is on {plan}",
    events_email_paused_reminder: "Recording every click again is on {plan}",
    events_held_banner: HELD_CLICKS_REASON,
    events_paused_banner: "Recording every click again is on {plan}",
    first_link_own_domain: "Custom domains are on {plan}",
    folder_create: "More folders are on {plan}",
    folder_move: "Folders are on {plan}",
    folders: "Folders are on {plan}",
    geo_rules: "Targeting rules are on {plan}",
    held_clicks_bio: HELD_CLICKS_REASON,
    held_clicks_link: HELD_CLICKS_REASON,
    held_clicks_overview: HELD_CLICKS_REASON,
    linktree_import: "Every link from your Linktree is on {plan}",
    link_analytics: HIDDEN_CLICKS_REASON,
    link_create: "More links each month are on {plan}",
    link_password: "Password-protected links are on {plan}",
    link_schedule: "Scheduled links are on {plan}",
    milestones: "Click milestone notifications are on {plan}",
    qr_create_limit: "More QR codes are on {plan}",
    qr_limit: "More QR codes are on {plan}",
    scheduled_report: "Scheduled email reports are on {plan}",
    sidebar_domain: "Custom domains are on {plan}",
    sidebar_events_paused: "Recording every click again is on {plan}",
    sidebar_hidden_clicks: HIDDEN_CLICKS_REASON,
    sidebar_qr_cap: "More QR codes are on {plan}",
    sidebar_visits_cap: VISITS_CAP_REASON,
    teams: "Teams are on {plan}",
    utm_templates: "UTM templates are on {plan}",
    weekly_summary_cap: VISITS_CAP_REASON,
    weekly_summary_history: HIDDEN_CLICKS_REASON,
    weekly_summary_paused: "Recording every click again is on {plan}",
  }),
);

/** `hiddenClicks` is the account's count, named in the line for hidden-clicks sources. */
export function getUpgradeReason(
  source: string | null | undefined,
  plan: UpgradePlan,
  hiddenClicks = 0,
) {
  if (source && HIDDEN_CLICKS_SOURCES.has(source) && hiddenClicks > 0) {
    // A fixed locale so the server render and hydration format the count the same way.
    const count = hiddenClicks.toLocaleString("en-US");
    return hiddenClicks === 1
      ? `Your 1 click older than ${FREE_ANALYTICS_DAYS} days is on ${UPGRADE_PLAN_NAMES[plan]}`
      : `Your ${count} clicks older than ${FREE_ANALYTICS_DAYS} days are on ${UPGRADE_PLAN_NAMES[plan]}`;
  }
  // A Map, not an object lookup: `source` comes from the URL, so "toString" & co. must not match.
  const template = source ? UPGRADE_REASONS.get(source) : undefined;
  return template?.replace("{plan}", UPGRADE_PLAN_NAMES[plan]) ?? null;
}

/**
 * The emphasized pricing card's badge. "Removes this limit" only when the prompt that sent the
 * user named a limit (`getUpgradeReason`); general Upgrade entry points keep "Popular".
 */
export function pricingBadgeLabel(isHighlighted: boolean, highlightReason: string | null) {
  return isHighlighted && highlightReason ? "Removes this limit" : "Popular";
}

/**
 * The plan card to preselect from `?highlight=`, or null when the value is not
 * a paid plan above the current one. Highlighting never starts a checkout.
 */
export function resolveHighlightPlan(
  highlight: string | null | undefined,
  currentPlan: Plan,
): UpgradePlan | null {
  if (highlight !== "pro" && highlight !== "ultra") return null;
  if (currentPlan === "ultra" || (currentPlan === "pro" && highlight === "pro")) return null;
  return highlight;
}

const PLAN_ORDER = { free: 0, pro: 1, ultra: 2 } satisfies Record<Plan, number>;

/**
 * The plan to start upgrading to on arrival, from `?plan=` only (set right
 * after signup). `?highlight=` from in-app upgrade prompts never starts one.
 */
export function resolveAutoUpgradePlan(
  searchParams: Pick<URLSearchParams, "get"> | null,
  currentPlan: Plan,
  subscriptionMode: SubscriptionMode,
): UpgradePlan | null {
  const plan = searchParams?.get("plan");
  if (plan !== "pro" && plan !== "ultra") return null;
  if (subscriptionMode === "resume" || PLAN_ORDER[plan] <= PLAN_ORDER[currentPlan]) return null;
  return plan;
}

/**
 * Query string for the pricing page entry a hosted checkout returns to on Back: `?plan=` and
 * `?interval=` dropped so it never starts another checkout, the plan kept preselected.
 */
export function checkoutReturnSearch(search: string, plan: UpgradePlan): string {
  const params = new URLSearchParams(search);
  params.delete("plan");
  params.delete("interval");
  params.set("highlight", plan);
  return `?${params.toString()}`;
}
