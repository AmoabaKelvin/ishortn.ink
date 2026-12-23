"use client";

import { IconAlertTriangle, IconArrowUpRight, IconX } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { useTrackUpgradeShown } from "@/lib/analytics/upgrade-prompt";
import { PLAN_NAMES } from "@/lib/billing/entitlements";
import { getPlanCaps, HELD_VISIT_RETENTION_DAYS } from "@/lib/billing/plans";
import { planPriceShort } from "@/lib/billing/pricing";
import { promoOfferLine } from "@/lib/billing/promo";
import { UPGRADE_PROMPT_INTERVAL } from "@/lib/billing/upgrade";

import { formatResetDay, isDismissalActive, trackingPausedSource } from "./tracking-paused";
import { useLimitPromptOffer } from "./upgrade-offer";

import type { trackingPausedBannerState } from "./tracking-paused";

const DISMISS_KEY = "ishortn:tracking-paused-dismissed-at";
const DISMISS_EVENT = "ishortn:tracking-paused:dismiss";
const SEEN_KEY = "ishortn:tracking-paused-seen";

function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const readDismissed = () => {
  try {
    return isDismissalActive(window.localStorage.getItem(DISMISS_KEY), Date.now());
  } catch {
    return false;
  }
};

// Hidden on the server so hydration matches; the banner enters once the client has read the
// stored dismissal. The dashboard layout stays mounted across navigations, so it enters only once.
const readDismissedOnServer = () => true;

const dismiss = () => {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {
    // Storage can be unavailable (private mode); the banner then just stays.
  }
  window.dispatchEvent(new Event(DISMISS_EVENT));
};

type TrackingPausedBannerProps = NonNullable<ReturnType<typeof trackingPausedBannerState>>;

export function TrackingPausedBanner({ pause, target, promo }: TrackingPausedBannerProps) {
  const pathname = usePathname();
  const dismissed = useSyncExternalStore(subscribeDismissed, readDismissed, readDismissedOnServer);
  // The pricing page is where the CTA leads, so the banner would only repeat it there.
  const visible = !dismissed && !pathname?.startsWith("/dashboard/pricing");
  // Tracked here rather than by the CTA: this stays mounted across navigations, so leaving for
  // the pricing page and coming back doesn't count another impression.
  const { priceShown } = useLimitPromptOffer(target.plan);
  const source = trackingPausedSource(pause, target);
  useTrackUpgradeShown(source, visible, {
    price_shown: priceShown,
    ...(promo && { promo: promo.code }),
  });

  useEffect(() => {
    if (!visible) return;
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return;
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      return;
    }
    trackEvent(POSTHOG_EVENTS.PLAN_LIMIT_REACHED, {
      source: source === "events_held_banner" ? "events_held" : "events_paused",
    });
  }, [visible, source]);

  if (!visible) return null;
  return <TrackingPausedNotice pause={pause} target={target} promo={promo} onDismiss={dismiss} />;
}

const PRO_EVENTS_LIMIT = getPlanCaps("pro").eventsLimit ?? 0;
const FREE_EVENTS_LIMIT = getPlanCaps("free").eventsLimit ?? 0;
const FREE_HELD_LIMIT = getPlanCaps("free").heldEventsLimit ?? 0;

/** The banner itself, split from its visibility so it renders the same in tests. */
export function TrackingPausedNotice({
  pause,
  target,
  promo,
  onDismiss,
}: TrackingPausedBannerProps & { onDismiss: () => void }) {
  const offer = useLimitPromptOffer(target.plan);
  // The banner's own promo (trackingPausedBannerState) drives its offer line, so the price too.
  const price = planPriceShort(target.plan, UPGRADE_PROMPT_INTERVAL, promo);
  const planName = PLAN_NAMES[target.plan];
  const trackingProperties = { price_shown: offer.priceShown };
  const source = trackingPausedSource(pause, target);
  const ctaProps = {
    requiredPlan: target.plan,
    source,
    promo,
    trackingProperties,
  };

  return (
    <div className="mt-6 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-700 ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:duration-200 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 dark:border-amber-800 dark:bg-amber-500/10 dark:text-amber-400">
      <IconAlertTriangle size={16} stroke={1.5} className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col items-stretch gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        {source === "events_held_banner" ? (
          <p className="min-w-0">
            You&apos;ve reached this month&apos;s{" "}
            <span className="tabular-nums">{FREE_EVENTS_LIMIT.toLocaleString()}</span> visible
            clicks. Since {formatResetDay(pause.heldSince)} your links got{" "}
            <span className="font-medium tabular-nums">{pause.held.toLocaleString()}</span> more.
            They&apos;re saved for {HELD_VISIT_RETENTION_DAYS} days: upgrade to Pro to see them.
            {pause.dropped > 0 && pause.held >= FREE_HELD_LIMIT && (
              <>
                {" "}
                <span className="tabular-nums">{pause.dropped.toLocaleString()}</span> more past{" "}
                <span className="tabular-nums">{FREE_HELD_LIMIT.toLocaleString()}</span>{" "}
                {pause.dropped === 1 ? "wasn't" : "weren't"} saved.
              </>
            )}
            {promo && <> {promoOfferLine(promo, planName)}</>}
          </p>
        ) : (
          <p className="min-w-0">
            Tracking paused on {formatResetDay(pause.pausedAt)}:{" "}
            <span className="font-medium tabular-nums">{pause.dropped.toLocaleString()}</span>{" "}
            {pause.dropped === 1 ? "click" : "clicks"} on your links{" "}
            {pause.dropped === 1 ? "wasn't" : "weren't"} recorded, and new clicks won&apos;t be
            until {formatResetDay(pause.resetsAt)}.{" "}
            {target.plan === "pro" ? (
              <>
                Pro records up to{" "}
                <span className="tabular-nums">{PRO_EVENTS_LIMIT.toLocaleString()}</span> clicks a
                month
              </>
            ) : (
              "Ultra records every click"
            )}{" "}
            and resumes tracking as soon as you upgrade.
            {promo && <> {promoOfferLine(promo, planName)}</>}
          </p>
        )}
        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-3">
          <UpgradeCta
            {...ctaProps}
            cta={offer.cta}
            shown={false}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-[13px] font-medium text-white transition-[background-color,transform] hover:bg-blue-700 active:scale-[0.97]"
          >
            {target.label} &middot; <span className="tabular-nums">{price}</span>
            <IconArrowUpRight size={14} stroke={2} />
          </UpgradeCta>
          {offer.cta === "checkout" && (
            <ComparePlansLink
              {...ctaProps}
              className="text-center font-medium underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-300"
            >
              Compare plans
            </ComparePlansLink>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss for 24 hours"
        className="-mr-1 shrink-0 rounded-md p-1 transition-colors hover:bg-amber-100 dark:hover:bg-amber-500/20 sm:mt-0.5"
      >
        <IconX size={14} stroke={1.5} />
      </button>
    </div>
  );
}
