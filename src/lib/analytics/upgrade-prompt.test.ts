import { afterEach, describe, expect, spyOn, test } from "bun:test";

import { toast } from "sonner";

import { ACTIVE_PROMO } from "@/lib/billing/promo";
import { monthlyLinkLimitMessage } from "@/server/lib/user-plan";

import * as events from "./events";
import {
  notifyPlanLimit,
  setUpgradePromptAccount,
  trackUpgradeClick,
  trackUpgradeShown,
  upgradePromptAccountProperties,
} from "./upgrade-prompt";

// ACTIVE_PROMO's window is a placeholder while no campaign is scheduled; copy is checked against a
// real launch-week window.
const launchWeek = {
  ...ACTIVE_PROMO,
  startsAt: "2026-12-15T08:00:00Z",
  endsAt: "2026-12-17T07:59:59Z",
};

afterEach(() => {
  Reflect.deleteProperty(globalThis, "window");
});

describe("notifyPlanLimit", () => {
  test("the toast's Upgrade action opens pricing with the required plan preselected", () => {
    notifyPlanLimit("Folders are available on Pro and Ultra plans.", "folder_create", "pro");

    const shown = toast.getHistory().at(-1);
    expect(shown && "title" in shown ? shown.title : null).toBe(
      "Folders are available on Pro and Ultra plans.",
    );
    const action = shown && "action" in shown ? shown.action : undefined;
    expect(action && "label" in action ? action.label : null).toBe("Upgrade");

    const location = { href: "" };
    // The action assigns window.location.href (and analytics checks window exists).
    Object.defineProperty(globalThis, "window", { value: { location }, configurable: true });
    if (action && "onClick" in action) {
      // SAFETY: the handler ignores its event argument.
      action.onClick({} as never);
    }
    expect(location.href).toBe("/dashboard/pricing?highlight=pro&source=folder_create");
  });

  test("records the limit and the prompt impression under the same source", () => {
    const spy = spyOn(events, "trackEvent").mockImplementation(() => {});
    notifyPlanLimit(monthlyLinkLimitMessage("free", 30), "link_create", "pro");
    const calls = spy.mock.calls;
    spy.mockRestore();
    expect(calls).toEqual([
      [
        events.POSTHOG_EVENTS.PLAN_LIMIT_REACHED,
        { source: "link_create", limit_key: "monthly_links" },
      ],
      [events.POSTHOG_EVENTS.UPGRADE_PROMPT_SHOWN, { source: "link_create" }],
    ]);
  });

  test("with a promo the toast states the offer and the prompt is attributed to it", () => {
    const spy = spyOn(events, "trackEvent").mockImplementation(() => {});
    notifyPlanLimit(monthlyLinkLimitMessage("free", 30), "link_create", "pro", launchWeek);

    const shown = toast.getHistory().at(-1);
    expect(shown && "description" in shown ? shown.description : null).toBe(
      "Launch week: Pro is 20% off your first year until Wednesday 16 December.",
    );
    const location = { href: "" };
    Object.defineProperty(globalThis, "window", { value: { location }, configurable: true });
    const action = shown && "action" in shown ? shown.action : undefined;
    if (action && "onClick" in action) {
      // SAFETY: the handler ignores its event argument.
      action.onClick({} as never);
    }
    const calls = spy.mock.calls;
    spy.mockRestore();

    expect(new URL(location.href, "https://ishortn.ink").searchParams.get("utm_campaign")).toBe(
      "producthunt_2026_12",
    );
    expect(calls).toEqual([
      [
        events.POSTHOG_EVENTS.PLAN_LIMIT_REACHED,
        { source: "link_create", limit_key: "monthly_links" },
      ],
      [
        events.POSTHOG_EVENTS.UPGRADE_PROMPT_SHOWN,
        { source: "link_create", promo: "PRODUCTHUNT20" },
      ],
      [
        events.POSTHOG_EVENTS.UPGRADE_PROMPT_CLICKED,
        { source: "link_create", promo: "PRODUCTHUNT20" },
      ],
    ]);
  });

  test("without a promo the toast has no description", () => {
    notifyPlanLimit("Folders are available on Pro and Ultra plans.", "folder_create", "pro", null);
    const shown = toast.getHistory().at(-1);
    expect(shown && "description" in shown ? shown.description : undefined).toBeUndefined();
  });
});

describe("trackUpgradeShown / trackUpgradeClick", () => {
  test("carry the promo code only when one is passed", () => {
    const spy = spyOn(events, "trackEvent").mockImplementation(() => {});
    trackUpgradeShown("sidebar_free");
    trackUpgradeShown("sidebar_free", { promo: "BFCM20" });
    trackUpgradeClick("sidebar_free");
    trackUpgradeClick("sidebar_free", { promo: "BFCM20" });
    const calls = spy.mock.calls;
    spy.mockRestore();
    expect(calls.map(([, properties]) => properties)).toEqual([
      { source: "sidebar_free" },
      { source: "sidebar_free", promo: "BFCM20" },
      { source: "sidebar_free" },
      { source: "sidebar_free", promo: "BFCM20" },
    ]);
  });
});

describe("upgradePromptAccountProperties", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const account = {
    plan: "free" as const,
    createdAt: new Date("2026-12-05T11:55:00Z"),
    trackedClicks: { count: 0, limit: 1000 },
  };

  test("nothing outside the dashboard, where no account is set", () => {
    expect(upgradePromptAccountProperties(null, now)).toEqual({});
  });

  test("account age counts whole days since sign-up", () => {
    expect(upgradePromptAccountProperties(account, now).account_age_days).toBe(0);
    const tenDays = { ...account, createdAt: new Date("2026-11-25T12:00:01Z") };
    expect(upgradePromptAccountProperties(tenDays, now).account_age_days).toBe(9);
    const noDate = { ...account, createdAt: null };
    expect(upgradePromptAccountProperties(noDate, now).account_age_days).toBeNull();
  });

  test("tracked-click share is rounded to 0.1 and can pass the cap", () => {
    const share = (count: number) =>
      upgradePromptAccountProperties({ ...account, trackedClicks: { count, limit: 1000 } }, now)
        .tracked_clicks_share;
    expect(share(0)).toBe(0);
    expect(share(849)).toBe(0.8);
    expect(share(850)).toBe(0.9);
    expect(share(1000)).toBe(1);
    expect(share(1234)).toBe(1.2);
  });

  test("tracked-click share is null when clicks are uncapped", () => {
    const ultra = { ...account, plan: "ultra" as const, trackedClicks: { count: 5, limit: null } };
    expect(upgradePromptAccountProperties(ultra, now)).toEqual({
      plan: "ultra",
      account_age_days: 0,
      tracked_clicks_share: null,
    });
  });

  test("impressions and clicks carry the account set by the dashboard", () => {
    const spy = spyOn(events, "trackEvent").mockImplementation(() => {});
    setUpgradePromptAccount({ ...account, trackedClicks: { count: 700, limit: 1000 } });
    trackUpgradeShown("sidebar_free", { price_shown: "pro_monthly" });
    trackUpgradeClick("sidebar_free", { price_shown: "pro_monthly" });
    setUpgradePromptAccount(null);
    const calls = spy.mock.calls;
    spy.mockRestore();
    for (const [, properties] of calls) {
      expect(properties).toEqual({
        plan: "free",
        account_age_days: expect.any(Number),
        tracked_clicks_share: 0.7,
        source: "sidebar_free",
        price_shown: "pro_monthly",
      });
    }
    expect(calls).toHaveLength(2);
  });
});
