import { PLAN_CAPS } from "./plans";
import { HIDDEN_CLICKS_SOURCES } from "./upgrade";

import type { UpgradePlan } from "./upgrade";
import type { NewCheckout } from "@lemonsqueezy/lemonsqueezy.js";

/** The dashboard's primary button colour (blue-600), for the hosted checkout's pay button. */
export const CHECKOUT_BUTTON_COLOR = "#2563eb";

const fmt = (n: number) => n.toLocaleString("en-US");
const FREE_ANALYTICS_DAYS = PLAN_CAPS.free.analyticsRangeLimitDays;
const pro = PLAN_CAPS.pro;
const CANCEL_LINE = "Cancel any time from Settings > Billing";

// Short restatements of PLAN_FEATURES (plan-features.ts), the list the pricing cards show.
// `history` is the plan's analytics line, which a hidden-clicks checkout replaces with the count.
const PLAN_LINES = {
  pro: {
    history: `1 year of detailed analytics, not just the last ${FREE_ANALYTICS_DAYS} days`,
    rest: [
      `${pro.domainLimit} custom domains for short links and bio pages`,
      `${fmt(pro.linksLimit ?? 0)} links and ${fmt(pro.eventsLimit ?? 0)} tracked clicks a month`,
      CANCEL_LINE,
    ],
  },
  ultra: {
    history: null,
    rest: ["Unlimited links, tracked clicks and custom domains", "Team workspaces", CANCEL_LINE],
  },
} satisfies Record<UpgradePlan, { history: string | null; rest: string[] }>;

/** Checkout sources about clicks the Free analytics window hides, where the count is named. */
export const isHiddenClicksCheckoutSource = (source: string | null | undefined) =>
  !!source && (HIDDEN_CLICKS_SOURCES.has(source) || source === "analytics_range");

/**
 * The plan description on the hosted checkout (HTML, as Lemon Squeezy renders it). From a
 * hidden-clicks prompt, the first line names the account's hidden clicks instead.
 */
export function checkoutDescription(
  plan: UpgradePlan,
  source: string | null | undefined,
  hiddenClicks = 0,
): string {
  const { history, rest } = PLAN_LINES[plan];
  const lead =
    isHiddenClicksCheckoutSource(source) && hiddenClicks > 0
      ? hiddenClicks === 1
        ? `Your 1 click older than ${FREE_ANALYTICS_DAYS} days shows as soon as you upgrade.`
        : `Your ${fmt(hiddenClicks)} clicks older than ${FREE_ANALYTICS_DAYS} days show as soon as you upgrade.`
      : history;
  const lines = lead ? [lead, ...rest] : rest;
  return `<ul>${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}</ul>`;
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type CheckoutCountry = NonNullable<
  NonNullable<NonNullable<NewCheckout["checkoutData"]>["billingAddress"]>["country"]
>;

// The codes Lemon Squeezy accepts (its ISO3166Alpha2CountryCode). Cloudflare also sends XX
// (unknown), T1 (Tor) and XK (Kosovo), which aren't in it and must not be prefilled.
// prettier-ignore
const CHECKOUT_COUNTRIES: ReadonlySet<string> = new Set([
  "AD", "AE", "AF", "AG", "AI", "AL", "AM", "AO", "AQ", "AR", "AS", "AT", "AU", "AW", "AX", "AZ",
  "BA", "BB", "BD", "BE", "BF", "BG", "BH", "BI", "BJ", "BL", "BM", "BN", "BO", "BQ", "BR", "BS",
  "BT", "BV", "BW", "BY", "BZ", "CA", "CC", "CD", "CF", "CG", "CH", "CI", "CK", "CL", "CM", "CN",
  "CO", "CR", "CU", "CV", "CW", "CX", "CY", "CZ", "DE", "DJ", "DK", "DM", "DO", "DZ", "EC", "EE",
  "EG", "EH", "ER", "ES", "ET", "FI", "FJ", "FK", "FM", "FO", "FR", "GA", "GB", "GD", "GE", "GF",
  "GG", "GH", "GI", "GL", "GM", "GN", "GP", "GQ", "GR", "GS", "GT", "GU", "GW", "GY", "HK", "HM",
  "HN", "HR", "HT", "HU", "ID", "IE", "IL", "IM", "IN", "IO", "IQ", "IR", "IS", "IT", "JE", "JM",
  "JO", "JP", "KE", "KG", "KH", "KI", "KM", "KN", "KP", "KR", "KW", "KY", "KZ", "LA", "LB", "LC",
  "LI", "LK", "LR", "LS", "LT", "LU", "LV", "LY", "MA", "MC", "MD", "ME", "MF", "MG", "MH", "MK",
  "ML", "MM", "MN", "MO", "MP", "MQ", "MR", "MS", "MT", "MU", "MV", "MW", "MX", "MY", "MZ", "NA",
  "NC", "NE", "NF", "NG", "NI", "NL", "NO", "NP", "NR", "NU", "NZ", "OM", "PA", "PE", "PF", "PG",
  "PH", "PK", "PL", "PM", "PN", "PR", "PS", "PT", "PW", "PY", "QA", "RE", "RO", "RS", "RU", "RW",
  "SA", "SB", "SC", "SD", "SE", "SG", "SH", "SI", "SJ", "SK", "SL", "SM", "SN", "SO", "SR", "SS",
  "ST", "SV", "SX", "SY", "SZ", "TC", "TD", "TF", "TG", "TH", "TJ", "TK", "TL", "TM", "TN", "TO",
  "TR", "TT", "TV", "TW", "TZ", "UA", "UG", "UM", "US", "UY", "UZ", "VA", "VC", "VE", "VG", "VI",
  "VN", "VU", "WF", "WS", "YE", "YT", "ZA", "ZM", "ZW",
] satisfies CheckoutCountry[]);

const isCheckoutCountry = (code: string): code is CheckoutCountry => CHECKOUT_COUNTRIES.has(code);

/** The billing country to prefill from the request's Cloudflare country, when it's a valid code. */
export function checkoutCountry(code: string | null | undefined): CheckoutCountry | undefined {
  const upper = code?.trim().toUpperCase();
  return upper && isCheckoutCountry(upper) ? upper : undefined;
}

/** The name to prefill: the account's display name, when it has one. */
export function checkoutName(name: string | null | undefined): string | undefined {
  return name?.trim() || undefined;
}
