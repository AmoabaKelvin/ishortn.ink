"use client";

import { IconArrowUpRight, IconChartBar, IconX } from "@tabler/icons-react";
import { useState } from "react";

import { Card } from "@/components/ui/card";
import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { WEEKLY_SUMMARY_UPGRADE_SOURCES } from "@/lib/billing/upgrade";

import { PromoOfferSuffix, useLimitPromptOffer } from "../../../_components/upgrade-offer";
import { weeklySummaryUpgradeCopy } from "./weekly-summary-upgrade-copy";

import type { WeeklySummaryUpgradeReason } from "@/lib/billing/upgrade";

type WeeklySummaryUpgradeCardProps = {
  reason: WeeklySummaryUpgradeReason;
  /** Clicks older than the Free analytics window, across the workspace. */
  hiddenClicks: number;
};

/**
 * Where a weekly summary email's upgrade link lands: the email's reason, Pro's monthly price and
 * the hosted checkout, logged under the email's source.
 */
export function WeeklySummaryUpgradeCard({ reason, hiddenClicks }: WeeklySummaryUpgradeCardProps) {
  const [dismissed, setDismissed] = useState(false);
  const offer = useLimitPromptOffer("pro");
  if (dismissed) return null;

  const { title, body } = weeklySummaryUpgradeCopy(reason, hiddenClicks);
  const ctaProps = {
    requiredPlan: "pro" as const,
    source: WEEKLY_SUMMARY_UPGRADE_SOURCES[reason],
    promo: offer.promo,
    trackingProperties: { hidden_clicks: hiddenClicks, price_shown: offer.priceShown },
  };

  return (
    <Card className="relative mt-6 rounded-xl border-neutral-200 p-5 shadow-none dark:border-border">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3 pr-8 sm:pr-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
            <IconChartBar size={16} stroke={1.5} />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-[14px] font-semibold text-neutral-900 dark:text-foreground">
              {title}
            </h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
              {body}
              <PromoOfferSuffix />
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:mr-8 sm:flex-row sm:items-center sm:gap-3">
          <UpgradeCta
            {...ctaProps}
            cta={offer.cta}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-[13px] font-medium text-white transition-[background-color,transform] hover:bg-blue-700 active:scale-[0.97]"
          >
            Upgrade to Pro &middot; <span className="tabular-nums">{offer.shortPrice}</span>
            <IconArrowUpRight size={14} stroke={2} className="shrink-0" />
          </UpgradeCta>
          {offer.cta === "checkout" && (
            <ComparePlansLink
              {...ctaProps}
              className="text-center text-[13px] font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-foreground"
            >
              Compare plans
            </ComparePlansLink>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss"
        className="absolute right-3 top-3 rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-muted-foreground dark:hover:bg-accent dark:hover:text-foreground"
      >
        <IconX size={14} stroke={1.5} />
      </button>
    </Card>
  );
}
