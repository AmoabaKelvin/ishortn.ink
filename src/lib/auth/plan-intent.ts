// A signed-out visitor who clicks a paid plan button lands on sign-up with
// `next=/dashboard/pricing?plan=…&interval=…` (planSignupHref), and that page opens the
// checkout once they are signed in. The auth pages read the same destination to name the
// plan and price before the account exists.

import { formatUsd, resolveBillingInterval } from "@/lib/billing/pricing";
import { promoPrice } from "@/lib/billing/promo";
import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import type { BillingInterval } from "@/lib/billing/plans";
import type { Promo } from "@/lib/billing/promo";

export type PlanIntent = { plan: "pro" | "ultra"; interval: BillingInterval };

const PRICING_PATH = "/dashboard/pricing";
// Any base works: only same-origin paths resolve to it.
const BASE = "https://app.invalid";

/**
 * The paid plan a post-auth destination will start a checkout for, or null. Only a same-origin
 * `/dashboard/pricing` path with `plan=pro|ultra` counts; `interval` defaults to monthly, as on
 * the pricing page.
 */
export function readPlanIntent(destination: string | null | undefined): PlanIntent | null {
  if (!destination?.startsWith("/") || /^\/[/\\]/.test(destination)) return null;
  let url: URL;
  try {
    url = new URL(destination, BASE);
  } catch {
    return null;
  }
  if (url.origin !== BASE || url.pathname !== PRICING_PATH) return null;
  const plan = url.searchParams.get("plan");
  if (plan !== "pro" && plan !== "ultra") return null;
  return { plan, interval: resolveBillingInterval(url.searchParams.get("interval")) };
}

/**
 * What the checkout will charge, as a phrase: "$8 a month", "$80 a year". During a promo, the
 * discounted price the pricing cards show: "$64 for the first year", "$6.40 a month for 12 months".
 */
export function planIntentPrice({ plan, interval }: PlanIntent, promo: Promo | null): string {
  const list = interval === "annual" ? PLAN_PRICES_ANNUAL_USD[plan] : PLAN_PRICES_USD[plan];
  if (!promo) return `$${formatUsd(list)} a ${interval === "annual" ? "year" : "month"}`;
  const price = `$${formatUsd(promoPrice(list, promo))}`;
  return interval === "annual" ? `${price} for the first year` : `${price} a month for 12 months`;
}

export const planIntentName = (plan: PlanIntent["plan"]) => (plan === "pro" ? "Pro" : "Ultra");
