import { PLAN_CAPS } from "@/lib/billing/plans";

import type { WeeklySummaryUpgradeReason } from "@/lib/billing/upgrade";

// A fixed locale so the server render and hydration format counts the same way.
const fmt = (value: number) => value.toLocaleString("en-US");
const FREE_DAYS = PLAN_CAPS.free.analyticsRangeLimitDays ?? 0;
const FREE_EVENTS = fmt(PLAN_CAPS.free.eventsLimit ?? 0);
const PRO_EVENTS = fmt(PLAN_CAPS.pro.eventsLimit ?? 0);

/**
 * The upgrade card a weekly summary email link opens: the same reason the email gave, with the
 * hidden-click count read live from the overview.
 */
export function weeklySummaryUpgradeCopy(reason: WeeklySummaryUpgradeReason, hiddenClicks: number) {
  switch (reason) {
    case "history":
      return {
        title: "See your full click history",
        body:
          hiddenClicks > 1
            ? `${fmt(hiddenClicks)} clicks older than ${FREE_DAYS} days are hidden. Pro shows all of them.`
            : hiddenClicks === 1
              ? `1 click older than ${FREE_DAYS} days is hidden. Pro shows it.`
              : `Free shows the last ${FREE_DAYS} days of clicks. Pro shows every click older than that.`,
      };
    case "cap":
      return {
        title: "Track more clicks each month",
        body: `Free records ${FREE_EVENTS} clicks a month. Pro records ${PRO_EVENTS}.`,
      };
    case "paused":
      return {
        title: "Start recording clicks again",
        body: `Free stops recording after ${FREE_EVENTS} clicks a month. Pro records ${PRO_EVENTS} and resumes tracking as soon as you upgrade.`,
      };
  }
}
