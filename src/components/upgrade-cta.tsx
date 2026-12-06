"use client";

import Link from "next/link";

import { trackUpgradeClick, useTrackUpgradeShown } from "@/lib/analytics/upgrade-prompt";
import { buildCheckoutUrl, buildUpgradeUrl, UPGRADE_PROMPT_INTERVAL } from "@/lib/billing/upgrade";

import type { UpgradePromptProperties } from "@/lib/analytics/upgrade-prompt";
import type { Promo } from "@/lib/billing/promo";
import type { UpgradePlan, UpgradePromptCta } from "@/lib/billing/upgrade";
import type { ComponentProps } from "react";

type UpgradeCtaProps = Omit<ComponentProps<typeof Link>, "href"> & {
  /** The plan that removes the limit; preselected on the pricing page. */
  requiredPlan: UpgradePlan;
  /** Where the prompt sits, for upgrade-click analytics and the pricing reason line. */
  source: string;
  /** False while the CTA is mounted but not on screen (off-canvas, faded out); defers the impression. */
  shown?: boolean;
  /** The promo this prompt shows next to it; adds campaign UTMs and a `promo` analytics property. */
  promo?: Promo | null;
  /**
   * On limit-moment prompts: "checkout" opens the hosted checkout on arrival, "compare" the
   * pricing page. Either is sent as `cta` with the impression and the click.
   */
  cta?: UpgradePromptCta;
  /** Extra impression and click properties, e.g. what the prompt told the user they're missing. */
  trackingProperties?: Omit<UpgradePromptProperties, "promo" | "cta">;
};

/**
 * The one upgrade call to action. Style it with `className`, or render it as a
 * button with `<Button asChild><UpgradeCta … /></Button>`.
 */
export function UpgradeCta({
  requiredPlan,
  source,
  shown = true,
  promo,
  cta,
  trackingProperties,
  onClick,
  ...props
}: UpgradeCtaProps) {
  const offered = promo ? { ...trackingProperties, promo: promo.code } : trackingProperties;
  const properties = cta ? { ...offered, cta } : offered;
  useTrackUpgradeShown(source, shown, properties);
  return (
    <Link
      {...props}
      href={
        cta === "checkout"
          ? buildCheckoutUrl(requiredPlan, UPGRADE_PROMPT_INTERVAL, source, promo)
          : buildUpgradeUrl(requiredPlan, source, promo)
      }
      onClick={(event) => {
        trackUpgradeClick(source, properties);
        onClick?.(event);
      }}
    />
  );
}

type ComparePlansLinkProps = Omit<UpgradeCtaProps, "shown" | "cta">;

/**
 * The pricing-page link beside a prompt's checkout button. It shares the prompt's impression, so
 * it records only its click, with `cta: "compare"`.
 */
export function ComparePlansLink({
  requiredPlan,
  source,
  promo,
  trackingProperties,
  onClick,
  ...props
}: ComparePlansLinkProps) {
  return (
    <Link
      {...props}
      href={buildUpgradeUrl(requiredPlan, source, promo)}
      onClick={(event) => {
        trackUpgradeClick(source, {
          ...trackingProperties,
          ...(promo && { promo: promo.code }),
          cta: "compare",
        });
        onClick?.(event);
      }}
    />
  );
}
