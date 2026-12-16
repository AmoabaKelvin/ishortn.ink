"use client";

import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { HIDDEN_CLICKS_SOURCES, hiddenClicksPromptsCheckout } from "@/lib/billing/upgrade";
import { cn } from "@/lib/utils";

import { PromoOfferSuffix, useLimitPromptOffer } from "../../_components/upgrade-offer";
import UpgradeText from "../../qrcodes/_components/upgrade-text";
import { heldClicksCopy, limitedAnalyticsCopy } from "./limited-analytics-copy";

type LimitedAnalyticsNoticeProps = {
  /** Clicks older than the Free analytics window. */
  hiddenClicks: number;
  /** UTC days of the first and last hidden click, when the page has them. */
  hiddenClickSpan?: { from: string; to: string } | null;
  /** Where the prompt sits, for upgrade-prompt analytics. */
  source: string;
  className?: string;
};

const LINK_CLASS =
  "font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400";

/**
 * The Free-plan line under an analytics page title: what the window hides, and the upgrade link.
 * On hidden-clicks pages it only shows when the window actually hides clicks; the range selector
 * still prompts when a longer range is picked.
 */
export function LimitedAnalyticsNotice({
  hiddenClicks,
  hiddenClickSpan,
  source,
  className,
}: LimitedAnalyticsNoticeProps) {
  if (hiddenClicks <= 0 && HIDDEN_CLICKS_SOURCES.has(source)) return null;
  const { lead, tail } = limitedAnalyticsCopy(hiddenClicks, hiddenClickSpan);
  return (
    <p className={cn("text-[13px] text-neutral-400 dark:text-muted-foreground", className)}>
      {lead}{" "}
      {hiddenClicksPromptsCheckout(source, hiddenClicks) ? (
        <CheckoutLinks hiddenClicks={hiddenClicks} source={source} tail={tail} />
      ) : (
        <>
          <UpgradeText
            text="Upgrade to Pro"
            source={source}
            trackingProperties={{ hidden_clicks: hiddenClicks }}
          />{" "}
          {tail}
        </>
      )}
      <PromoOfferSuffix />
    </p>
  );
}

type HeldClicksNoticeProps = {
  /** Visits held past the Free monthly quota, and when the first of them happened. */
  heldClicks: { count: number; since: Date | null };
  scope: Parameters<typeof heldClicksCopy>[2];
  source: string;
  className?: string;
};

/**
 * The Free-plan line about clicks past the monthly quota: stored but hidden until the account
 * upgrades. Renders nothing when none are held.
 */
export function HeldClicksNotice({ heldClicks, scope, source, className }: HeldClicksNoticeProps) {
  if (heldClicks.count <= 0 || !heldClicks.since) return null;
  const { lead, tail } = heldClicksCopy(heldClicks.count, heldClicks.since, scope);
  return (
    <p className={cn("text-[13px] text-neutral-400 dark:text-muted-foreground", className)}>
      {lead}{" "}
      <UpgradeText
        text="Upgrade to Pro"
        source={source}
        trackingProperties={{ held_clicks: heldClicks.count }}
      />{" "}
      {tail}
      <PromoOfferSuffix />
    </p>
  );
}

// Enough clicks are hidden that the link quotes the price and opens the checkout where it can.
function CheckoutLinks({
  hiddenClicks,
  source,
  tail,
}: {
  hiddenClicks: number;
  source: string;
  tail: string;
}) {
  const offer = useLimitPromptOffer("pro");
  const ctaProps = {
    requiredPlan: "pro" as const,
    source,
    promo: offer.promo,
    trackingProperties: { hidden_clicks: hiddenClicks, price_shown: offer.priceShown },
  };
  return (
    <>
      <UpgradeCta {...ctaProps} cta={offer.cta} className={LINK_CLASS}>
        Upgrade to Pro for <span className="tabular-nums">{offer.price}</span>
      </UpgradeCta>{" "}
      {offer.cta === "checkout" ? (
        <>
          {tail.replace(/\.$/, "")}, or{" "}
          <ComparePlansLink {...ctaProps} className={LINK_CLASS}>
            compare plans
          </ComparePlansLink>
          .
        </>
      ) : (
        tail
      )}
    </>
  );
}
