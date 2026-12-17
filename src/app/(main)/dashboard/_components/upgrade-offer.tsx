"use client";

import { createContext, useContext, useLayoutEffect, useMemo } from "react";

import { setUpgradePromptAccount } from "@/lib/analytics/upgrade-prompt";
import { planPriceShort } from "@/lib/billing/pricing";
import { promoOfferLine } from "@/lib/billing/promo";
import { priceShownKey, UPGRADE_PROMPT_INTERVAL } from "@/lib/billing/upgrade";
import { cn } from "@/lib/utils";

import type { UpgradePromptAccount } from "@/lib/analytics/upgrade-prompt";
import type { Promo } from "@/lib/billing/promo";
import type { UpgradePlan, UpgradePromptCta } from "@/lib/billing/upgrade";
import type { ReactNode } from "react";

const UpgradeOfferContext = createContext<Promo | null>(null);
const DirectCheckoutContext = createContext(false);
const PromptAccountContext = createContext<{
  account: UpgradePromptAccount | null;
  trackingPaused: boolean;
}>({ account: null, trackingPaused: false });

/**
 * The promo in-app upgrade prompts advertise, computed by the dashboard layout on the server
 * (`upgradeOfferPromo`) so prompts never read the browser clock, and whether limit-moment
 * prompts may open the checkout directly (`canDirectCheckout`). `account` is what every
 * upgrade-prompt event says about the account (upgradePromptAccountProperties), and with
 * `trackingPaused` (the paused-tracking banner shows) what the Free analytics card forecasts from.
 */
export function UpgradeOfferProvider({
  promo,
  directCheckout = false,
  account = null,
  trackingPaused = false,
  children,
}: {
  promo: Promo | null;
  directCheckout?: boolean;
  account?: UpgradePromptAccount | null;
  trackingPaused?: boolean;
  children: ReactNode;
}) {
  const accountState = useMemo(() => ({ account, trackingPaused }), [account, trackingPaused]);
  // A layout effect: those all run before any passive effect of the same commit, so it is set
  // before the impressions prompts track on mount (useTrackUpgradeShown), children's included.
  useLayoutEffect(() => {
    setUpgradePromptAccount(account);
    return () => setUpgradePromptAccount(null);
  }, [account]);
  return (
    <UpgradeOfferContext.Provider value={promo}>
      <DirectCheckoutContext.Provider value={directCheckout}>
        <PromptAccountContext.Provider value={accountState}>
          {children}
        </PromptAccountContext.Provider>
      </DirectCheckoutContext.Provider>
    </UpgradeOfferContext.Provider>
  );
}

/** The running promo for accounts that would start a new checkout, else null. */
export function useUpgradeOffer() {
  return useContext(UpgradeOfferContext);
}

/**
 * What a limit-moment prompt (paused tracking, locked analytics range, API keys) offers for
 * `plan`: its main button opens the checkout when the upgrade would be a new one, else the pricing
 * page; `price` is the quoted price on the interval it checks out on.
 */
export function useLimitPromptOffer(plan: UpgradePlan) {
  const promo = useUpgradeOffer();
  const directCheckout = useContext(DirectCheckoutContext);
  const cta: UpgradePromptCta = directCheckout ? "checkout" : "compare";
  return {
    promo,
    cta,
    price: planPriceShort(plan, UPGRADE_PROMPT_INTERVAL, promo),
    shortPrice: planPriceShort(plan, UPGRADE_PROMPT_INTERVAL, promo, { short: true }),
    priceShown: priceShownKey(plan, UPGRADE_PROMPT_INTERVAL),
  };
}

/**
 * This month's tracked clicks for a Free account whose upgrade opens the checkout directly (a
 * personal workspace, not restricted), and whether tracking is paused; null for everyone else.
 */
export function useFreeTrackedClicks() {
  const directCheckout = useContext(DirectCheckoutContext);
  const { account, trackingPaused } = useContext(PromptAccountContext);
  if (!directCheckout || account?.plan !== "free") return null;
  return { ...account.trackedClicks, paused: trackingPaused };
}

/**
 * The offer as a sentence after an inline upgrade prompt, e.g. "Black Friday: Pro is 20% off your
 * first year until Tuesday 1 December." Renders nothing without a promo; only Free accounts get
 * one, so the plan is always Pro.
 */
export function PromoOfferSuffix({ className }: { className?: string }) {
  const promo = useUpgradeOffer();
  if (!promo) return null;
  return (
    <>
      {" "}
      <span className={cn("text-neutral-600 dark:text-neutral-400", className)}>
        {promoOfferLine(promo, "Pro")}
      </span>
    </>
  );
}
