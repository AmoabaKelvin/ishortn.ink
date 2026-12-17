import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { PLAN_NAMES } from "@/lib/billing/entitlements";
import { promoOfferLine } from "@/lib/billing/promo";
import { planLimitKey } from "@/lib/billing/required-plan";
import { buildUpgradeUrl } from "@/lib/billing/upgrade";

import { POSTHOG_EVENTS, trackEvent } from "./events";

import type { Plan } from "@/lib/billing/plans";
import type { Promo } from "@/lib/billing/promo";
import type { UpgradePlan, UpgradePromptCta } from "@/lib/billing/upgrade";

/**
 * Extra impression/click properties: `promo` is the code of the offer the prompt showed,
 * `hidden_clicks` the clicks the Free analytics window hid from an analytics page, `held_clicks`
 * the clicks held past the Free monthly quota that an upgrade would show, `price_shown`
 * the plan and interval whose price the prompt quoted ("pro_annual"), and `cta` whether the
 * prompt's main button opens the checkout or the plan comparison (the click's own target on
 * clicks). `surface` names a second placement of the same prompt (the sidebar CTA's
 * `mobile_header` copy); unset on the prompt's own placement. `variant: "card"` marks the Free
 * analytics upgrade card, with its `card_state`, this month's `tracked_clicks` and, on the cap
 * forecast, the `projected_unrecorded` clicks past the cap and the `stop_day` (YYYY-MM-DD).
 */
export type UpgradePromptProperties = {
  surface?: string;
  promo?: string;
  hidden_clicks?: number;
  held_clicks?: number;
  price_shown?: string;
  cta?: UpgradePromptCta;
  variant?: "card";
  card_state?: "cap_forecast" | "hidden_clicks";
  tracked_clicks?: number;
  projected_unrecorded?: number;
  stop_day?: string;
};

/** What upgrade-prompt events say about the account, from data the dashboard layout already loads. */
export type UpgradePromptAccount = {
  plan: Plan;
  createdAt: Date | null;
  trackedClicks: { count: number; limit: number | null };
};

// Set by the dashboard layout (UpgradeOfferProvider); null outside the dashboard.
let promptAccount: UpgradePromptAccount | null = null;

export function setUpgradePromptAccount(account: UpgradePromptAccount | null) {
  promptAccount = account;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * `plan`, `account_age_days` (whole days since sign-up) and `tracked_clicks_share` (this month's
 * tracked clicks over the cap, to 0.1; null when uncapped) for every upgrade impression and click.
 */
export function upgradePromptAccountProperties(account: UpgradePromptAccount | null, now: Date) {
  if (!account) return {};
  const { plan, createdAt, trackedClicks } = account;
  return {
    plan,
    account_age_days: createdAt
      ? Math.max(0, Math.floor((now.getTime() - createdAt.getTime()) / DAY_MS))
      : null,
    tracked_clicks_share:
      trackedClicks.limit && trackedClicks.limit > 0
        ? Math.round((trackedClicks.count / trackedClicks.limit) * 10) / 10
        : null,
  };
}

/**
 * Surface an actionable upgrade prompt at a real plan-limit moment.
 * Tracks that the limit was hit (with the `limit_key` named in `message`) and that the prompt was
 * shown, and tracks the click if the user follows the upgrade CTA to the pricing page with
 * `requiredPlan` preselected. With a `promo` (accounts that would start a new checkout, while it
 * runs) the toast also states the offer.
 */
export function notifyPlanLimit(
  message: string,
  source: string,
  requiredPlan: UpgradePlan,
  promo?: Promo | null,
) {
  const properties = promo ? { promo: promo.code } : undefined;
  trackEvent(POSTHOG_EVENTS.PLAN_LIMIT_REACHED, { source, limit_key: planLimitKey(message) });
  trackUpgradeShown(source, properties);
  toast.error(message, {
    description: promo ? promoOfferLine(promo, PLAN_NAMES[requiredPlan]) : undefined,
    action: {
      label: "Upgrade",
      onClick: () => {
        trackUpgradeClick(source, properties);
        window.location.href = buildUpgradeUrl(requiredPlan, source, promo);
      },
    },
  });
}

/** Track a click on a standing upgrade CTA (sidebar, modal, etc.). */
export function trackUpgradeClick(source: string, properties?: UpgradePromptProperties) {
  trackEvent(POSTHOG_EVENTS.UPGRADE_PROMPT_CLICKED, {
    ...upgradePromptAccountProperties(promptAccount, new Date()),
    source,
    ...properties,
  });
}

/** Track an impression of an upgrade prompt; pairs with `trackUpgradeClick` by `source`. */
export function trackUpgradeShown(source: string, properties?: UpgradePromptProperties) {
  trackEvent(POSTHOG_EVENTS.UPGRADE_PROMPT_SHOWN, {
    ...upgradePromptAccountProperties(promptAccount, new Date()),
    source,
    ...properties,
  });
}

/**
 * Track one impression per mount, the first time `enabled` is true (the prompt is on screen).
 * Re-renders, and hiding and showing again within the same mount, don't count again; a prompt
 * whose `source` changes while mounted (the sidebar CTA reaching the link limit) counts once more
 * so its clicks still pair with an impression.
 */
export function useTrackUpgradeShown(
  source: string,
  enabled = true,
  properties?: UpgradePromptProperties,
) {
  const trackedSource = useRef<string | null>(null);
  useEffect(() => {
    if (!enabled || trackedSource.current === source) return;
    trackedSource.current = source;
    trackUpgradeShown(source, properties);
  }, [enabled, source, properties]);
}
