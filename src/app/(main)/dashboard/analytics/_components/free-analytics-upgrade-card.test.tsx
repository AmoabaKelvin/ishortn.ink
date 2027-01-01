import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  setSystemTime,
  spyOn,
  test,
} from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import * as events from "@/lib/analytics/events";

import { UpgradeOfferProvider } from "../../_components/upgrade-offer";
import { FreeAnalyticsNotice, FreeAnalyticsUpgradeCard } from "./free-analytics-upgrade-card";

import type { UpgradePromptAccount } from "@/lib/analytics/upgrade-prompt";
import type { Root } from "react-dom/client";

let container: HTMLDivElement;
let root: Root;
let trackEvent: ReturnType<typeof spyOn<typeof events, "trackEvent">>;

beforeAll(() => {
  GlobalRegistrator.register();
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
});

afterAll(async () => {
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  await GlobalRegistrator.unregister();
});

beforeEach(() => {
  // The grey line formats its day span against the real clock, which drops the year only in NOW's year.
  setSystemTime(NOW);
  window.localStorage.clear();
  trackEvent = spyOn(events, "trackEvent").mockImplementation(() => {});
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  trackEvent.mockRestore();
  setSystemTime();
});

// 10 days into December: 600 tracked clicks project 1,860 and the cap on 18 Dec.
const NOW = new Date("2026-12-11T00:00:00Z");

type RenderOptions = {
  count?: number;
  plan?: UpgradePromptAccount["plan"];
  directCheckout?: boolean;
  trackingPaused?: boolean;
  hiddenClicks?: number;
  scope?: "link" | "overview";
};

function render({
  count = 600,
  plan = "free",
  directCheckout = true,
  trackingPaused = false,
  hiddenClicks = 120,
  scope = "link",
}: RenderOptions = {}) {
  const account = { plan, createdAt: null, trackedClicks: { count, limit: 1000 } };
  const props = {
    hiddenClicks,
    hiddenClickSpan: { from: "2026-11-02", to: "2026-12-03" },
    scope,
    now: NOW,
  };
  act(() =>
    root.render(
      <UpgradeOfferProvider
        promo={null}
        directCheckout={directCheckout}
        account={account}
        trackingPaused={trackingPaused}
      >
        <FreeAnalyticsNotice {...props} />
        <FreeAnalyticsUpgradeCard {...props} />
      </UpgradeOfferProvider>,
    ),
  );
}

const heading = () => container.querySelector("h2")?.textContent ?? null;
const ctaHref = () => container.querySelector("a")?.getAttribute("href");
const shownEvents = () =>
  trackEvent.mock.calls
    .filter(([name]) => name === events.POSTHOG_EVENTS.UPGRADE_PROMPT_SHOWN)
    .map(([, properties]) => properties);

describe("FreeAnalyticsUpgradeCard", () => {
  test("the cap forecast wins over hidden clicks and opens the checkout", () => {
    render();
    expect(heading()).toBe("At this pace, you'll pass Free's 1,000 tracked clicks around 18 Dec");
    expect(container.textContent).toContain(
      "Your links have 600 clicks so far this month. After 18 Dec, Free keeps recording about 850 more but hides them until you upgrade. Pro shows up to 10,000 a month.",
    );
    expect(container.textContent).toContain("Upgrade to Pro · $8/month");
    expect(ctaHref()).toBe(
      "/dashboard/pricing?plan=pro&interval=monthly&source=analytics_cap_forecast",
    );
    expect(shownEvents()).toEqual([
      expect.objectContaining({
        source: "analytics_cap_forecast",
        cta: "checkout",
        price_shown: "pro_monthly",
        variant: "card",
        card_state: "cap_forecast",
        hidden_clicks: 120,
        tracked_clicks: 600,
        projected_unrecorded: 850,
        stop_day: "2026-12-18",
      }),
    ]);
    // The card replaces the grey line.
    expect(container.querySelectorAll("p")).toHaveLength(1);
  });

  test("hidden clicks need at least 50 before the card replaces the grey line", () => {
    render({ count: 100, hiddenClicks: 49 });
    expect(heading()).toBeNull();
    expect(container.textContent).toContain("49 clicks from 2 Nov – 3 Dec are hidden on Free");
    expect(shownEvents()).toEqual([expect.objectContaining({ source: "link_analytics" })]);
    expect(shownEvents()[0]?.variant).toBeUndefined();

    act(() => root.unmount());
    root = createRoot(container);
    trackEvent.mockClear();
    render({ count: 100, hiddenClicks: 50 });
    expect(heading()).toBe("Free hides 50 older clicks on this link");
    expect(container.textContent).toContain(
      "Free shows the last 7 days. We still have your clicks from 2 Nov – 3 Dec, and Pro shows them.",
    );
    expect(ctaHref()).toBe("/dashboard/pricing?plan=pro&interval=monthly&source=link_analytics");
    expect(shownEvents()).toEqual([
      expect.objectContaining({
        source: "link_analytics",
        variant: "card",
        card_state: "hidden_clicks",
        hidden_clicks: 50,
      }),
    ]);
  });

  test("the overview names your links", () => {
    render({ count: 100, scope: "overview" });
    expect(heading()).toBe("Free hides 120 older clicks on your links");
  });

  test("paid plans, team workspaces and paused tracking get no card", () => {
    for (const options of [
      { plan: "pro" as const },
      { directCheckout: false },
      { trackingPaused: true },
    ]) {
      render(options);
      expect(heading()).toBeNull();
    }
  });

  test("dismissing hides the card for 7 days and brings back the grey line", () => {
    render();
    const dismiss = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Hide for 7 days"]',
    );
    act(() => dismiss?.click());

    expect(heading()).toBeNull();
    expect(container.textContent).toContain("120 clicks from 2 Nov – 3 Dec are hidden on Free");
    expect(trackEvent).toHaveBeenCalledWith(events.POSTHOG_EVENTS.UPGRADE_CARD_DISMISSED, {
      source: "analytics_cap_forecast",
      card_state: "cap_forecast",
    });
    expect(
      Number(window.localStorage.getItem("ishortn:analytics-upgrade-card:cap_forecast")),
    ).toBeGreaterThan(0);

    // A dismissal from over 7 days ago no longer hides it.
    const eightDaysAgo = Date.now() - 8 * 24 * 60 * 60 * 1000;
    window.localStorage.setItem(
      "ishortn:analytics-upgrade-card:cap_forecast",
      String(eightDaysAgo),
    );
    act(() => root.unmount());
    root = createRoot(container);
    render();
    expect(heading()).toBe("At this pace, you'll pass Free's 1,000 tracked clicks around 18 Dec");
  });
});
