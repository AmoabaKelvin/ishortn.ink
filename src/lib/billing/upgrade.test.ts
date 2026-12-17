import { describe, expect, test } from "bun:test";

import { checkoutSource, readAttribution } from "./attribution";
import { ACTIVE_PROMO } from "./promo";
import {
  buildCheckoutUrl,
  buildUpgradeUrl,
  capForecast,
  checkoutReturnSearch,
  getUpgradeReason,
  hiddenClicksPromptsCheckout,
  nextPlanFor,
  priceShownKey,
  pricingBadgeLabel,
  resolveAutoUpgradePlan,
  resolveHighlightPlan,
  UPGRADE_PROMPT_INTERVAL,
  WEEKLY_SUMMARY_UPGRADE_SOURCES,
  weeklySummaryUpgradePath,
  weeklySummaryUpgradeReason,
} from "./upgrade";

describe("buildUpgradeUrl", () => {
  test("points at the pricing page with the plan and source", () => {
    expect(buildUpgradeUrl("pro", "custom_domain")).toBe(
      "/dashboard/pricing?highlight=pro&source=custom_domain",
    );
    expect(buildUpgradeUrl("ultra", "teams")).toBe(
      "/dashboard/pricing?highlight=ultra&source=teams",
    );
  });

  test("adds campaign UTMs only when the prompt showed a promo", () => {
    expect(buildUpgradeUrl("pro", "sidebar_free", null)).toBe(
      "/dashboard/pricing?highlight=pro&source=sidebar_free",
    );
    expect(buildUpgradeUrl("pro", "sidebar_free", ACTIVE_PROMO)).toBe(
      "/dashboard/pricing?highlight=pro&source=sidebar_free&utm_source=app&utm_medium=upgrade_prompt&utm_campaign=producthunt_2026_12&utm_content=sidebar_free",
    );
  });
});

describe("buildCheckoutUrl", () => {
  test("opens the pricing page in checkout mode for the plan, interval and source", () => {
    const href = buildCheckoutUrl("pro", "annual", "events_paused_banner");
    expect(href).toBe("/dashboard/pricing?plan=pro&interval=annual&source=events_paused_banner");
    const params = new URL(href, "https://ishortn.ink").searchParams;
    expect(resolveAutoUpgradePlan(params, "free", "checkout")).toBe("pro");
    // The auto-checkout logs the prompt's source, not the sign-up fallback.
    expect(checkoutSource(readAttribution(params), "auto_signup")).toBe("events_paused_banner");
  });

  test("adds the same promo UTMs as the pricing link", () => {
    expect(buildCheckoutUrl("pro", "annual", "api_access", ACTIVE_PROMO)).toBe(
      "/dashboard/pricing?plan=pro&interval=annual&source=api_access&utm_source=app&utm_medium=upgrade_prompt&utm_campaign=producthunt_2026_12&utm_content=api_access",
    );
  });

  test("Back from checkout lands on the highlighted plan, which never starts another", () => {
    const { search } = new URL(
      buildCheckoutUrl("pro", "annual", "analytics_range"),
      "https://ishortn.ink",
    );
    const back = checkoutReturnSearch(search, "pro");
    expect(back).toBe("?source=analytics_range&highlight=pro");
    expect(resolveAutoUpgradePlan(new URLSearchParams(back), "free", "checkout")).toBeNull();
  });
});

test("limit-moment prompts quote and check out on monthly, the Free pricing default", () => {
  expect(UPGRADE_PROMPT_INTERVAL).toBe("monthly");
  expect(priceShownKey("pro", UPGRADE_PROMPT_INTERVAL)).toBe("pro_monthly");
});

test("priceShownKey names the plan and interval", () => {
  expect(priceShownKey("pro", "annual")).toBe("pro_annual");
  expect(priceShownKey("ultra", "monthly")).toBe("ultra_monthly");
});

describe("nextPlanFor", () => {
  test("free limits lift on Pro, Pro limits on Ultra", () => {
    expect(nextPlanFor("free")).toBe("pro");
    expect(nextPlanFor("pro")).toBe("ultra");
  });
});

describe("pricingBadgeLabel", () => {
  test("a highlighted plan with a limit reason says it removes the limit", () => {
    const reason = getUpgradeReason("custom_domain", "pro");
    expect(reason).not.toBeNull();
    expect(pricingBadgeLabel(true, reason)).toBe("Removes this limit");
  });

  test("general upgrade entry points without a reason keep Popular", () => {
    for (const source of ["sidebar_free", "sidebar_free_at_limit", "promo_banner", null]) {
      const reason = getUpgradeReason(source, "pro");
      expect(reason).toBeNull();
      expect(pricingBadgeLabel(true, reason)).toBe("Popular");
    }
  });

  test("the popular card without a highlight says Popular", () => {
    expect(pricingBadgeLabel(false, null)).toBe("Popular");
  });
});

describe("getUpgradeReason", () => {
  test("names the highlighted plan for known sources", () => {
    expect(getUpgradeReason("custom_domain", "pro")).toBe("Custom domains are on Pro");
    expect(getUpgradeReason("folder_create", "ultra")).toBe("More folders are on Ultra");
  });

  test("paused-tracking prompts say what upgrading brings back", () => {
    expect(getUpgradeReason("events_paused_banner", "pro")).toBe(
      "Recording every click again is on Pro",
    );
    expect(getUpgradeReason("sidebar_events_paused", "ultra")).toBe(
      "Recording every click again is on Ultra",
    );
  });

  test("cap forecast cards name the tracked-click cap", () => {
    expect(getUpgradeReason("analytics_cap_forecast", "pro")).toBe(
      "Recording every click after 1,000 a month is on Pro",
    );
    expect(getUpgradeReason("analytics_overview_cap_forecast", "pro")).toBe(
      "Recording every click after 1,000 a month is on Pro",
    );
  });

  test("tracked-click emails explain the checkout they lead to", () => {
    expect(getUpgradeReason("events_email_100", "pro")).toBe(
      "Recording every click again is on Pro",
    );
    expect(getUpgradeReason("events_email_paused_reminder", "pro")).toBe(
      "Recording every click again is on Pro",
    );
    expect(getUpgradeReason("events_email_90", "pro")).toBe(
      "More tracked clicks each month are on Pro",
    );
    expect(getUpgradeReason("events_email_80", "ultra")).toBe(
      "More tracked clicks each month are on Ultra",
    );
  });

  test("sidebar and analytics prompts get their own lines", () => {
    for (const source of [
      "sidebar_hidden_clicks",
      "link_analytics",
      "analytics_overview",
      "analytics_chart",
    ]) {
      expect(getUpgradeReason(source, "pro")).toBe("Every click older than 7 days is on Pro");
    }
    expect(getUpgradeReason("sidebar_visits_cap", "pro")).toBe(
      "Recording every click after 1,000 a month is on Pro",
    );
    expect(getUpgradeReason("sidebar_qr_cap", "pro")).toBe("More QR codes are on Pro");
    expect(getUpgradeReason("sidebar_domain", "pro")).toBe("Custom domains are on Pro");
  });

  test("hidden-clicks prompts name the account's count", () => {
    expect(getUpgradeReason("sidebar_hidden_clicks", "pro", 1568)).toBe(
      "Your 1,568 clicks older than 7 days are on Pro",
    );
    expect(getUpgradeReason("link_analytics", "pro", 1)).toBe(
      "Your 1 click older than 7 days is on Pro",
    );
    expect(getUpgradeReason("sidebar_hidden_clicks", "pro", 0)).toBe(
      "Every click older than 7 days is on Pro",
    );
    // Other sources ignore the count.
    expect(getUpgradeReason("custom_domain", "pro", 1568)).toBe("Custom domains are on Pro");
  });

  test("generic entry points show no line", () => {
    expect(getUpgradeReason("sidebar_free", "pro")).toBeNull();
    expect(getUpgradeReason("sidebar_free_at_limit", "pro")).toBeNull();
    expect(getUpgradeReason("promo_banner", "pro")).toBeNull();
  });

  test("shows nothing for unknown or missing sources", () => {
    expect(getUpgradeReason("<script>", "pro")).toBeNull();
    expect(getUpgradeReason("toString", "pro")).toBeNull();
    expect(getUpgradeReason(null, "pro")).toBeNull();
  });
});

describe("hiddenClicksPromptsCheckout", () => {
  test("leads with the checkout from 50 hidden clicks", () => {
    expect(hiddenClicksPromptsCheckout("sidebar_hidden_clicks", 49)).toBe(false);
    expect(hiddenClicksPromptsCheckout("sidebar_hidden_clicks", 50)).toBe(true);
    expect(hiddenClicksPromptsCheckout("link_analytics", 1568)).toBe(true);
    expect(hiddenClicksPromptsCheckout("analytics_overview", 0)).toBe(false);
  });

  test("only for hidden-clicks prompts", () => {
    expect(hiddenClicksPromptsCheckout("qr_analytics", 1568)).toBe(false);
    expect(hiddenClicksPromptsCheckout("sidebar_free", 1568)).toBe(false);
  });
});

describe("resolveHighlightPlan", () => {
  test("highlights paid plans above the current one", () => {
    expect(resolveHighlightPlan("pro", "free")).toBe("pro");
    expect(resolveHighlightPlan("ultra", "free")).toBe("ultra");
    expect(resolveHighlightPlan("ultra", "pro")).toBe("ultra");
  });

  test("ignores the current plan, lower plans and junk", () => {
    expect(resolveHighlightPlan("pro", "pro")).toBeNull();
    expect(resolveHighlightPlan("pro", "ultra")).toBeNull();
    expect(resolveHighlightPlan("free", "free")).toBeNull();
    expect(resolveHighlightPlan("enterprise", "free")).toBeNull();
    expect(resolveHighlightPlan(null, "free")).toBeNull();
  });
});

describe("resolveAutoUpgradePlan", () => {
  test("never starts checkout from an in-app highlight link", () => {
    const params = new URLSearchParams(buildUpgradeUrl("pro", "custom_domain").split("?")[1]);
    expect(resolveAutoUpgradePlan(params, "free", "checkout")).toBeNull();
  });

  test("keeps the ?plan= auto-upgrade used after signup", () => {
    expect(resolveAutoUpgradePlan(new URLSearchParams("plan=pro"), "free", "checkout")).toBe("pro");
    expect(resolveAutoUpgradePlan(new URLSearchParams("plan=ultra"), "pro", "update")).toBe(
      "ultra",
    );
  });

  test("skips plans at or below the current one and resumable subscriptions", () => {
    expect(resolveAutoUpgradePlan(new URLSearchParams("plan=pro"), "pro", "update")).toBeNull();
    expect(resolveAutoUpgradePlan(new URLSearchParams("plan=ultra"), "pro", "resume")).toBeNull();
    expect(resolveAutoUpgradePlan(new URLSearchParams("plan=free"), "free", "checkout")).toBeNull();
    expect(resolveAutoUpgradePlan(null, "free", "checkout")).toBeNull();
  });
});

describe("checkoutReturnSearch", () => {
  test("the sign-up entry no longer starts a checkout and keeps the plan preselected", () => {
    const search = checkoutReturnSearch("?plan=pro&interval=monthly", "pro");
    expect(search).toBe("?highlight=pro");
    const params = new URLSearchParams(search);
    expect(resolveAutoUpgradePlan(params, "free", "checkout")).toBeNull();
    expect(resolveHighlightPlan(params.get("highlight"), "free")).toBe("pro");
  });

  test("keeps the upgrade source and other params", () => {
    expect(checkoutReturnSearch("?highlight=pro&source=folders&utm_source=app", "ultra")).toBe(
      "?highlight=ultra&source=folders&utm_source=app",
    );
  });
});

describe("weekly summary upgrade links", () => {
  test("land on the analytics overview with the email's source", () => {
    expect(weeklySummaryUpgradePath("history")).toBe(
      "/dashboard/analytics/overview?source=weekly_summary_history",
    );
    expect(weeklySummaryUpgradePath("cap")).toBe(
      "/dashboard/analytics/overview?source=weekly_summary_cap",
    );
    expect(weeklySummaryUpgradePath("paused")).toBe(
      "/dashboard/analytics/overview?source=weekly_summary_paused",
    );
  });

  test("the overview reads the reason back from the source and ignores anything else", () => {
    expect(weeklySummaryUpgradeReason("weekly_summary_history")).toBe("history");
    expect(weeklySummaryUpgradeReason("weekly_summary_cap")).toBe("cap");
    expect(weeklySummaryUpgradeReason("weekly_summary_paused")).toBe("paused");
    for (const source of [
      undefined,
      null,
      "",
      "weekly_summary",
      "analytics_overview",
      "toString",
    ]) {
      expect(weeklySummaryUpgradeReason(source)).toBeNull();
    }
  });

  test("the card's checkout is created under the email's source", () => {
    for (const source of Object.values(WEEKLY_SUMMARY_UPGRADE_SOURCES)) {
      const href = buildCheckoutUrl("pro", UPGRADE_PROMPT_INTERVAL, source);
      const params = new URLSearchParams(href.split("?")[1]);
      expect(resolveAutoUpgradePlan(params, "free", "checkout")).toBe("pro");
      expect(params.get("interval")).toBe("monthly");
      expect(checkoutSource(readAttribution(params), "auto_signup")).toBe(source);
    }
  });

  test("compare plans shows the email's reason, with the hidden-click count for history", () => {
    expect(getUpgradeReason("weekly_summary_history", "pro", 2418)).toBe(
      "Your 2,418 clicks older than 7 days are on Pro",
    );
    expect(getUpgradeReason("weekly_summary_history", "pro")).toBe(
      "Every click older than 7 days is on Pro",
    );
    expect(getUpgradeReason("weekly_summary_cap", "pro")).toBe(
      "Recording every click after 1,000 a month is on Pro",
    );
    expect(getUpgradeReason("weekly_summary_paused", "pro")).toBe(
      "Recording every click again is on Pro",
    );
  });
});

describe("capForecast", () => {
  const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

  test("mid month: projects the stop day and the clicks past the cap", () => {
    // 10 days elapsed, 60 a day, 1,860 projected.
    const forecast = capForecast({ count: 600, limit: 1000, now: day("2026-12-11") });
    expect(forecast?.stopDay.toISOString()).toBe("2026-12-18T00:00:00.000Z");
    expect(forecast?.unrecorded).toBe(850);
  });

  test("early month: counts at least 3 elapsed days", () => {
    // 300 a day over 3 days (not 900 in one), so the cap falls on day 4.
    const forecast = capForecast({ count: 900, limit: 1000, now: day("2026-12-02") });
    expect(forecast?.stopDay.toISOString()).toBe("2026-12-05T00:00:00.000Z");
    expect(forecast?.unrecorded).toBe(8300);
  });

  test("no forecast below half the cap or on a pace that stays under it", () => {
    expect(capForecast({ count: 300, limit: 1000, now: day("2026-12-11") })).toBeNull();
    // 500 in 20 days projects 775.
    expect(capForecast({ count: 500, limit: 1000, now: day("2026-12-21") })).toBeNull();
  });

  test("no forecast when the stop day falls after the month", () => {
    // 990 in 29.5 days of November projects 1,006.8, reaching the cap on 1 Dec.
    expect(
      capForecast({ count: 990, limit: 1000, now: new Date("2026-11-30T12:00:00Z") }),
    ).toBeNull();
  });

  test("no forecast when the cap is reached today or already", () => {
    expect(capForecast({ count: 1000, limit: 1000, now: day("2026-12-11") })).toBeNull();
    expect(
      capForecast({ count: 1000, limit: 1000, now: new Date("2026-12-11T12:00:00Z") }),
    ).toBeNull();
  });

  test("rounds the clicks past the cap down to 50, at least 50", () => {
    // 693 in 20 days of November projects 1,039.5, reaching the cap on 30 Nov.
    const forecast = capForecast({ count: 693, limit: 1000, now: day("2026-11-21") });
    expect(forecast?.stopDay.toISOString()).toBe("2026-11-30T00:00:00.000Z");
    expect(forecast?.unrecorded).toBe(50);
  });

  test("no forecast without a cap", () => {
    expect(capForecast({ count: 5000, limit: null, now: day("2026-12-11") })).toBeNull();
  });
});
