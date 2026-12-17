"use client";

import { IconArrowUpRight, IconChartBar, IconTrendingUp, IconX } from "@tabler/icons-react";
import { useSyncExternalStore } from "react";

import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { getPlanCaps } from "@/lib/billing/plans";
import { capForecast, HIDDEN_CLICKS_CHECKOUT_MIN } from "@/lib/billing/upgrade";

import {
  PromoOfferSuffix,
  useFreeTrackedClicks,
  useLimitPromptOffer,
} from "../../_components/upgrade-offer";
import { formatDaySpan } from "./limited-analytics-copy";
import { LimitedAnalyticsNotice } from "./limited-analytics-notice";

import type { CapForecast } from "@/lib/billing/upgrade";

const SCOPES = {
  link: { source: "link_analytics", forecastSource: "analytics_cap_forecast", on: "this link" },
  overview: {
    source: "analytics_overview",
    forecastSource: "analytics_overview_cap_forecast",
    on: "your links",
  },
} as const;

type Scope = keyof typeof SCOPES;
type CardState = "cap_forecast" | "hidden_clicks";

const FREE_HELD_LIMIT = getPlanCaps("free").heldEventsLimit ?? 0;
const PRO_EVENTS_LIMIT = getPlanCaps("pro").eventsLimit ?? 0;
const FREE_ANALYTICS_DAYS = getPlanCaps("free").analyticsRangeLimitDays;

const DISMISS_MS = 7 * 24 * 60 * 60 * 1000;
const DISMISS_EVENT = "ishortn:analytics-upgrade-card:dismiss";
const dismissKey = (state: CardState) => `ishortn:analytics-upgrade-card:${state}`;
// Read as "not dismissed" on the server so the card is in the first render; the client's stored
// dismissal swaps it for the grey line after hydration, and the impression waits for that read.
const SERVER_SNAPSHOT = "server";
const readServerSnapshot = () => SERVER_SNAPSHOT;

function subscribeDismissed(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function storeDismissal(state: CardState) {
  try {
    window.localStorage.setItem(dismissKey(state), String(Date.now()));
  } catch {
    // Storage can be unavailable (private mode); the card then just stays.
  }
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

/** Whether a dismissal stored as an epoch-ms string is still within its 7 days. */
function isCardDismissed(stored: string | null, now: number) {
  const dismissedAt = Number(stored);
  if (!stored || !Number.isFinite(dismissedAt)) return false;
  return dismissedAt <= now && now - dismissedAt < DISMISS_MS;
}

type FreeAnalyticsCard =
  | { state: "cap_forecast"; count: number; limit: number; forecast: CapForecast }
  | { state: "hidden_clicks"; count: number };

/**
 * Which Free analytics card applies: the tracked-click forecast while tracking runs and the month
 * is on pace to pass the cap, else the hidden-clicks card once enough clicks are hidden.
 */
export function freeAnalyticsCardState(
  usage: { count: number; limit: number | null; paused: boolean },
  hiddenClicks: number,
  now: Date,
): FreeAnalyticsCard | null {
  if (usage.paused) return null;
  const { count, limit } = usage;
  const forecast = limit ? capForecast({ count, limit, now }) : null;
  if (limit && forecast) return { state: "cap_forecast", count, limit, forecast };
  if (hiddenClicks >= HIDDEN_CLICKS_CHECKOUT_MIN) {
    return { state: "hidden_clicks", count };
  }
  return null;
}

type FreeAnalyticsUpgradeProps = {
  /** Clicks older than the Free analytics window. */
  hiddenClicks: number;
  /** UTC days of the first and last hidden click, when the page has them. */
  hiddenClickSpan?: { from: string; to: string } | null;
  scope: Scope;
  /** The clock the forecast reads; tests pin it. */
  now?: Date;
};

// The card for this page and whether it shows, shared by the line and the card so exactly one of
// them renders. `hydrated` is false until the stored dismissal has been read.
function useFreeAnalyticsCard(hiddenClicks: number, now: Date) {
  const usage = useFreeTrackedClicks();
  const card = usage ? freeAnalyticsCardState(usage, hiddenClicks, now) : null;
  const dismissal = useSyncExternalStore(
    subscribeDismissed,
    () => {
      if (!card) return "shown";
      try {
        const stored = window.localStorage.getItem(dismissKey(card.state));
        return isCardDismissed(stored, Date.now()) ? "dismissed" : "shown";
      } catch {
        return "shown";
      }
    },
    readServerSnapshot,
  );
  const hydrated = dismissal !== SERVER_SNAPSHOT;
  if (!card || dismissal === "dismissed") return null;
  return { card, hydrated };
}

/**
 * The grey Free-plan line under an analytics title, for when the upgrade card doesn't show
 * (paid-looking accounts, few hidden clicks, or a dismissed card).
 */
export function FreeAnalyticsNotice({
  hiddenClicks,
  hiddenClickSpan,
  scope,
  now = new Date(),
}: FreeAnalyticsUpgradeProps) {
  if (useFreeAnalyticsCard(hiddenClicks, now)) return null;
  return (
    <LimitedAnalyticsNotice
      hiddenClicks={hiddenClicks}
      hiddenClickSpan={hiddenClickSpan}
      source={SCOPES[scope].source}
      className="mt-1"
    />
  );
}

/**
 * The Free analytics upgrade card under the page title: the tracked-click forecast before the
 * monthly cap is reached, or the clicks the 7-day window hides, with Pro's checkout.
 */
export function FreeAnalyticsUpgradeCard({
  hiddenClicks,
  hiddenClickSpan,
  scope,
  now = new Date(),
}: FreeAnalyticsUpgradeProps) {
  const visible = useFreeAnalyticsCard(hiddenClicks, now);
  const offer = useLimitPromptOffer("pro");
  if (!visible) return null;

  const { card, hydrated } = visible;
  const { on, source: hiddenSource, forecastSource } = SCOPES[scope];
  const source = card.state === "cap_forecast" ? forecastSource : hiddenSource;
  const copy = cardCopy(card, hiddenClicks, hiddenClickSpan, on, now);
  const ctaProps = {
    requiredPlan: "pro" as const,
    source,
    promo: offer.promo,
    trackingProperties: {
      price_shown: offer.priceShown,
      variant: "card" as const,
      card_state: card.state,
      hidden_clicks: hiddenClicks,
      tracked_clicks: card.count,
      ...(card.state === "cap_forecast" && {
        projected_unrecorded: card.forecast.unrecorded,
        stop_day: card.forecast.stopDay.toISOString().slice(0, 10),
      }),
    },
  };
  const Icon = card.state === "cap_forecast" ? IconTrendingUp : IconChartBar;

  return (
    <div className="relative mt-6 rounded-lg border border-neutral-200 bg-white px-4 py-3 dark:border-border dark:bg-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <div className="flex min-w-0 items-start gap-3 pr-7 sm:pr-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 dark:bg-muted dark:text-neutral-400">
            <Icon size={16} stroke={1.5} />
          </div>
          <div className="min-w-0 space-y-0.5">
            <h2 className="text-[14px] font-medium text-neutral-900 dark:text-foreground">
              {copy.title}
            </h2>
            <p className="text-[13px] text-neutral-500 dark:text-neutral-400">
              {copy.body}
              <PromoOfferSuffix />
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-stretch gap-2 sm:mr-7 sm:flex-row sm:items-center sm:gap-3">
          <UpgradeCta
            {...ctaProps}
            cta="checkout"
            shown={hydrated}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-[13px] font-medium text-white transition-[background-color,transform] hover:bg-blue-700 active:scale-[0.97]"
          >
            Upgrade to Pro &middot; <span className="tabular-nums">{offer.price}</span>
            <IconArrowUpRight size={14} stroke={2} className="shrink-0" />
          </UpgradeCta>
          <ComparePlansLink
            {...ctaProps}
            className="py-1 text-center text-[13px] font-medium text-neutral-500 transition-colors hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-foreground"
          >
            Compare plans
          </ComparePlansLink>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          trackEvent(POSTHOG_EVENTS.UPGRADE_CARD_DISMISSED, { source, card_state: card.state });
          storeDismissal(card.state);
        }}
        aria-label="Hide for 7 days"
        className="absolute right-2 top-2 rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-muted-foreground dark:hover:bg-accent dark:hover:text-foreground"
      >
        <IconX size={14} stroke={1.5} />
      </button>
    </div>
  );
}

// A fixed locale so the server render and hydration format counts the same way.
const formatCount = (value: number) => value.toLocaleString("en-US");

function cardCopy(
  card: FreeAnalyticsCard,
  hiddenClicks: number,
  span: { from: string; to: string } | null | undefined,
  on: string,
  now: Date,
) {
  if (card.state === "cap_forecast") {
    const day = card.forecast.stopDay.toISOString().slice(0, 10);
    const stopDay = formatDaySpan({ from: day, to: day }, now);
    // Clicks past the held allowance aren't kept, so the count never promises more than that.
    const held = Math.min(card.forecast.unrecorded, FREE_HELD_LIMIT);
    return {
      title: `At this pace, you'll pass Free's ${formatCount(card.limit)} tracked clicks around ${stopDay}`,
      body: `Your links have ${formatCount(card.count)} clicks so far this month. After ${stopDay}, Free keeps recording about ${formatCount(held)} more but hides them until you upgrade. Pro shows up to ${formatCount(PRO_EVENTS_LIMIT)} a month.`,
    };
  }
  return {
    title: `Free hides ${formatCount(hiddenClicks)} older clicks on ${on}`,
    body: `Free shows the last ${FREE_ANALYTICS_DAYS} days. We still have your clicks${span ? ` from ${formatDaySpan(span, now)}` : ""}, and Pro shows them.`,
  };
}
