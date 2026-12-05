"use client";

import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { hiddenClicksPromptsCheckout } from "@/lib/billing/upgrade";
import { cn } from "@/lib/utils";

import { PromoOfferSuffix, useLimitPromptOffer } from "../../_components/upgrade-offer";
import UpgradeText from "../../qrcodes/_components/upgrade-text";
import { limitedAnalyticsCopy } from "./limited-analytics-copy";

type LimitedAnalyticsNoticeProps = {
  /** Clicks older than the Free analytics window. */
  hiddenClicks: number;
  /** Where the prompt sits, for upgrade-prompt analytics. */
  source: string;
  className?: string;
};

const LINK_CLASS =
  "font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400";

/** The Free-plan line under an analytics page title: what the window hides, and the upgrade link. */
export function LimitedAnalyticsNotice({
  hiddenClicks,
  source,
  className,
}: LimitedAnalyticsNoticeProps) {
  const { lead, tail } = limitedAnalyticsCopy(hiddenClicks);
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
