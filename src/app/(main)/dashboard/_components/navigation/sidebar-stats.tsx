"use client";

import { IconArrowUpRight, IconTag } from "@tabler/icons-react";
import { Suspense, use } from "react";

import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { planPriceDisplay } from "@/lib/billing/pricing";
import { formatPromoEndShort } from "@/lib/billing/promo";
import { hiddenClicksPromptsCheckout, priceShownKey } from "@/lib/billing/upgrade";
import { cn } from "@/lib/utils";

import { formatResetDay } from "../tracking-paused";
import { useLimitPromptOffer, useUpgradeOffer } from "../upgrade-offer";
import {
  EVENTS_PAUSED_SOURCE,
  proUpgradeSource,
  sidebarUpgradeReason,
} from "./sidebar-upgrade-reason";

import type { SidebarUpgradeReason, SidebarUpgradeSignals } from "./sidebar-upgrade-reason";
import type { Promo } from "@/lib/billing/promo";
import type { ReactNode } from "react";

export type EventUsage = {
  count: number;
  limit: number | null;
  resetsAt?: Date;
  /** Clicks past `limit` this plan stores (hidden until an upgrade); null when it stores none. */
  heldLimit?: number | null;
  paused?: { held?: number; dropped: number } | null;
};

const clicksLabel = (count: number) =>
  `${count.toLocaleString()} ${count === 1 ? "click" : "clicks"}`;

function EventMeter({ eventUsage }: { eventUsage: EventUsage }) {
  const { count, limit, resetsAt, heldLimit, paused } = eventUsage;
  const held = paused?.held ?? 0;
  const dropped = paused?.dropped ?? 0;
  const lost = [
    held > 0 && `${clicksLabel(held)} hidden`,
    dropped > 0 && `${clicksLabel(dropped)} not recorded`,
  ].filter(Boolean);
  if (limit == null) return null;
  const percentage = Math.min((count / (limit || 1)) * 100, 100);
  const atLimit = count >= limit;
  const nearLimit = !atLimit && count >= limit * 0.8;

  return (
    <div className="mt-3">
      <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
        <span>Tracked clicks</span>
        <span className="tabular-nums">
          {count.toLocaleString()} / {limit.toLocaleString()}
        </span>
      </div>
      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-muted">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            atLimit ? "bg-red-500" : nearLimit ? "bg-amber-500" : "bg-blue-600",
          )}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {atLimit && (
        <p className="mt-1.5 text-[11px] text-red-600 dark:text-red-400">
          {heldLimit != null
            ? `New clicks are hidden until you upgrade or ${resetsAt ? formatResetDay(resetsAt) : "the next reset"}.`
            : "Analytics paused until next reset."}
        </p>
      )}
      {atLimit && lost.length > 0 && (
        <p className="mt-0.5 text-[11px] tabular-nums text-neutral-400 dark:text-muted-foreground">
          {lost.join(" · ")}
        </p>
      )}
      {nearLimit && (
        <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400">
          <span className="tabular-nums">
            {count.toLocaleString()} of {limit.toLocaleString()}
          </span>{" "}
          tracked clicks used{resetsAt ? `, resets ${formatResetDay(resetsAt)}` : ""}.
        </p>
      )}
    </div>
  );
}

// Monthly, because that is the interval the pricing page opens on for Free accounts.
const SIDEBAR_OFFER_INTERVAL = "monthly";

function SidebarOffer({ promo }: { promo: Promo }) {
  const price = planPriceDisplay("pro", SIDEBAR_OFFER_INTERVAL, promo);
  return (
    <div className="px-1">
      <p className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-900 dark:text-foreground">
        <IconTag
          size={14}
          stroke={1.5}
          aria-hidden="true"
          className="shrink-0 text-blue-600 dark:text-blue-400"
        />
        {promo.label}: {promo.percentOff}% off Pro
      </p>
      <p className="mt-0.5 text-[11px] leading-snug text-neutral-500 dark:text-neutral-400">
        ${price.perMonth}/mo {price.note}. Ends {formatPromoEndShort(promo.endsAt)}.
      </p>
    </div>
  );
}

type FreeUpgradeButtonProps = {
  reason: SidebarUpgradeReason;
  shown: boolean;
  promo: Promo | null;
};

const BUTTON_CLASS =
  "flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-[12px] font-medium text-white transition-colors hover:bg-blue-700";

// Quotes the price and opens the checkout where the account allows it (useLimitPromptOffer).
function CheckoutUpgradeButton({
  source,
  shown,
  hiddenClicks,
  comparePlans = false,
}: {
  source: string;
  shown: boolean;
  hiddenClicks?: number;
  /** Adds the plan comparison link under the button while it opens the checkout. */
  comparePlans?: boolean;
}) {
  const offer = useLimitPromptOffer("pro");
  const ctaProps = {
    requiredPlan: "pro" as const,
    source,
    promo: offer.promo,
    trackingProperties: {
      price_shown: offer.priceShown,
      ...(hiddenClicks && { hidden_clicks: hiddenClicks }),
    },
  };
  return (
    <>
      <UpgradeCta {...ctaProps} shown={shown} cta={offer.cta} className={BUTTON_CLASS}>
        <span className="min-w-0 truncate">
          Upgrade to Pro &middot; <span className="tabular-nums">{offer.shortPrice}</span>
        </span>
        <IconArrowUpRight size={13} stroke={2} className="shrink-0" />
      </UpgradeCta>
      {comparePlans && offer.cta === "checkout" && (
        <ComparePlansLink
          {...ctaProps}
          className="block rounded-md px-1 text-center text-[11px] font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-foreground"
        >
          Compare plans
        </ComparePlansLink>
      )}
    </>
  );
}

// With enough hidden clicks the stat moves above the button, which quotes the price instead.
function HiddenClicksCheckout({ reason, shown }: { reason: SidebarUpgradeReason; shown: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="truncate px-1 text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
        {reason.label} on Free
      </p>
      <CheckoutUpgradeButton
        source={reason.source}
        shown={shown}
        hiddenClicks={reason.hiddenClicks}
        comparePlans
      />
    </div>
  );
}

export function FreeUpgradeButton({ reason, shown, promo }: FreeUpgradeButtonProps) {
  // While tracking is paused the meter above already shows the loss, so the button quotes the price.
  if (reason.source === EVENTS_PAUSED_SOURCE) {
    return <CheckoutUpgradeButton source={reason.source} shown={shown} />;
  }
  if (hiddenClicksPromptsCheckout(reason.source, reason.hiddenClicks ?? 0)) {
    return <HiddenClicksCheckout reason={reason} shown={shown} />;
  }
  const isGeneric = reason.label === "Upgrade to Pro";
  const trackingProperties = {
    ...(reason.hiddenClicks && { hidden_clicks: reason.hiddenClicks }),
    // With a promo, SidebarOffer above the button quotes Pro's price.
    ...(promo && { price_shown: priceShownKey("pro", SIDEBAR_OFFER_INTERVAL) }),
  };
  return (
    <UpgradeCta
      requiredPlan="pro"
      source={reason.source}
      shown={shown}
      promo={promo}
      trackingProperties={trackingProperties}
      aria-label={isGeneric ? undefined : `${reason.label}. Upgrade to Pro`}
      title={isGeneric ? undefined : reason.label}
      className={BUTTON_CLASS}
    >
      <span className="min-w-0 truncate tabular-nums">{reason.label}</span>
      {/* The stat may truncate; the action word always stays visible. */}
      {!isGeneric && (
        <>
          <span aria-hidden="true" className="shrink-0">
            &middot;
          </span>
          <span aria-hidden="true" className="shrink-0">
            Upgrade
          </span>
        </>
      )}
      <IconArrowUpRight size={13} stroke={2} className="shrink-0" />
    </UpgradeCta>
  );
}

type ReasonInputs = Omit<Parameters<typeof sidebarUpgradeReason>[0], "signals">;

function StreamedReason({
  signals,
  inputs,
  children,
}: {
  signals: Promise<SidebarUpgradeSignals | null>;
  inputs: ReasonInputs;
  children: (reason: SidebarUpgradeReason) => ReactNode;
}) {
  return children(sidebarUpgradeReason({ ...inputs, signals: use(signals) }));
}

// Free accounts without a loaded cap fall back to the Free plan's monthly link limit.
const FREE_LINK_LIMIT = 30;

/**
 * The sidebar CTA's compact copy for the mobile top bar, where the sidebar is behind the menu.
 * Same reason, source and destination; its impressions and clicks carry `surface: mobile_header`.
 */
function MobileUpgradeLink({ reason, shown }: { reason: SidebarUpgradeReason; shown: boolean }) {
  const offer = useLimitPromptOffer("pro");
  // The reasons whose sidebar button quotes the price and opens the checkout.
  const opensCheckout =
    reason.source === EVENTS_PAUSED_SOURCE ||
    hiddenClicksPromptsCheckout(reason.source, reason.hiddenClicks ?? 0);
  const isGeneric = reason.label === "Upgrade to Pro";
  return (
    <UpgradeCta
      requiredPlan="pro"
      source={reason.source}
      shown={shown}
      promo={offer.promo}
      cta={opensCheckout ? offer.cta : undefined}
      trackingProperties={{
        surface: "mobile_header",
        ...(reason.hiddenClicks && { hidden_clicks: reason.hiddenClicks }),
        ...(opensCheckout && { price_shown: offer.priceShown }),
      }}
      aria-label={isGeneric ? "Upgrade to Pro" : `${reason.label}. Upgrade to Pro`}
      title={isGeneric ? undefined : reason.label}
      className="flex h-8 shrink-0 items-center gap-1 rounded-lg bg-blue-600 px-3 text-[12px] font-medium text-white transition-colors hover:bg-blue-700"
    >
      Upgrade
      <IconArrowUpRight size={13} stroke={2} aria-hidden="true" className="shrink-0" />
    </UpgradeCta>
  );
}

export function MobileHeaderUpgrade({
  monthlyLinkCount,
  linkLimit,
  eventUsage,
  qrCodeUsage,
  upgradeSignals,
  shown,
}: Pick<
  SidebarStatsProps,
  "monthlyLinkCount" | "linkLimit" | "eventUsage" | "qrCodeUsage" | "upgradeSignals" | "shown"
>) {
  const linksAtLimit = monthlyLinkCount >= (linkLimit ?? FREE_LINK_LIMIT);
  const inputs: ReasonInputs = { events: eventUsage, qrCodes: qrCodeUsage, linksAtLimit };
  if (!upgradeSignals) {
    return (
      <MobileUpgradeLink
        reason={sidebarUpgradeReason({ ...inputs, signals: null })}
        shown={shown}
      />
    );
  }
  return (
    <Suspense
      fallback={
        <MobileUpgradeLink
          reason={sidebarUpgradeReason({ linksAtLimit, signals: null })}
          shown={false}
        />
      }
    >
      <StreamedReason signals={upgradeSignals} inputs={inputs}>
        {(reason) => <MobileUpgradeLink reason={reason} shown={shown} />}
      </StreamedReason>
    </Suspense>
  );
}

type SidebarStatsProps = {
  monthlyLinkCount: number;
  userHasPaidPlan: boolean;
  linkLimit: number | null;
  eventUsage?: EventUsage;
  folderUsage?: { count: number; limit: number | null };
  qrCodeUsage?: { count: number; limit: number | null };
  domainUsage?: { count: number; limit: number | null };
  /** Streamed signals for the Free upgrade reason; null when the usage summary already decides it. */
  upgradeSignals?: Promise<SidebarUpgradeSignals | null> | null;
  plan: "free" | "pro" | "ultra";
  /** Whether the sidebar is on screen; on mobile it stays mounted off-canvas while closed. */
  shown: boolean;
};

export function SidebarStats({
  monthlyLinkCount,
  userHasPaidPlan,
  linkLimit,
  eventUsage,
  qrCodeUsage,
  domainUsage,
  upgradeSignals = null,
  plan,
  shown,
}: SidebarStatsProps) {
  const linkCap = linkLimit ?? undefined;
  const linkLimitValue = linkCap ?? (userHasPaidPlan ? undefined : FREE_LINK_LIMIT);
  const percentage =
    linkLimitValue != null ? Math.min((monthlyLinkCount / (linkLimitValue || 1)) * 100, 100) : 0;
  const isNearLimit = linkLimitValue != null ? monthlyLinkCount >= linkLimitValue * 0.83 : false;
  const isAtLimit = linkLimitValue != null ? monthlyLinkCount >= linkLimitValue : false;
  const proSource =
    plan === "pro"
      ? proUpgradeSource({
          events: eventUsage,
          links: { count: monthlyLinkCount, limit: linkLimit },
          domains: domainUsage,
        })
      : null;
  const promo = useUpgradeOffer();
  const reasonInputs: ReasonInputs = {
    events: eventUsage,
    qrCodes: qrCodeUsage,
    linksAtLimit: isAtLimit,
  };

  if (userHasPaidPlan) {
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-neutral-100 dark:border-border/50 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 dark:text-muted-foreground">
              {plan} plan
            </span>
            <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400">
              {monthlyLinkCount} links this month
            </span>
          </div>

          {/* Event usage — only show if limit exists */}
          {eventUsage && <EventMeter eventUsage={eventUsage} />}
        </div>

        {proSource && (
          <UpgradeCta
            requiredPlan="ultra"
            source={proSource}
            shown={shown}
            className="flex items-center gap-1 px-1 text-[12px] font-medium text-neutral-400 dark:text-muted-foreground transition-colors hover:text-neutral-900 dark:hover:text-foreground"
          >
            Upgrade to Ultra
            <IconArrowUpRight size={12} stroke={1.5} />
          </UpgradeCta>
        )}
      </div>
    );
  }

  // Free plan
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-neutral-100 dark:border-border/50 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 dark:text-muted-foreground">
            Free plan
          </span>
          <span
            className={cn(
              "text-[11px] font-medium tabular-nums",
              isAtLimit
                ? "text-red-600 dark:text-red-400"
                : "text-neutral-500 dark:text-neutral-400",
            )}
          >
            {monthlyLinkCount} / {linkLimitValue} links
          </span>
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-muted">
          <div
            className={cn(
              "h-full rounded-full transition-all",
              isAtLimit ? "bg-red-500" : isNearLimit ? "bg-amber-500" : "bg-blue-600",
            )}
            style={{ width: `${percentage}%` }}
          />
        </div>
        {isAtLimit && (
          <p className="mt-2 text-[11px] text-red-600 dark:text-red-400">
            Limit reached. Upgrade for more links.
          </p>
        )}
        {isNearLimit && !isAtLimit && (
          <p className="mt-2 text-[11px] text-amber-600">Almost at limit. Consider upgrading.</p>
        )}

        {eventUsage && <EventMeter eventUsage={eventUsage} />}
      </div>

      <div className="space-y-2">
        {promo && <SidebarOffer promo={promo} />}
        {upgradeSignals ? (
          // Until the signals arrive, the generic button holds the space without an impression.
          <Suspense
            fallback={
              <FreeUpgradeButton
                reason={sidebarUpgradeReason({ linksAtLimit: isAtLimit, signals: null })}
                shown={false}
                promo={promo}
              />
            }
          >
            <StreamedReason signals={upgradeSignals} inputs={reasonInputs}>
              {(reason) => <FreeUpgradeButton reason={reason} shown={shown} promo={promo} />}
            </StreamedReason>
          </Suspense>
        ) : (
          <FreeUpgradeButton
            reason={sidebarUpgradeReason({ ...reasonInputs, signals: null })}
            shown={shown}
            promo={promo}
          />
        )}
      </div>
    </div>
  );
}
