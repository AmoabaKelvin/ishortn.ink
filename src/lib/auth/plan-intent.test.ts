import { describe, expect, test } from "bun:test";

import { planSignupHref } from "@/lib/billing/pricing";
import { ACTIVE_PROMO, getActivePromo } from "@/lib/billing/promo";
import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import { planIntentPrice, readPlanIntent } from "./plan-intent";
import { getPostAuthUrl } from "./shorten-intent";

const APP_URL = "https://ishortn.ink";

describe("readPlanIntent", () => {
  test("reads the plan and interval of a pricing page destination", () => {
    expect(readPlanIntent("/dashboard/pricing?plan=pro&interval=annual")).toEqual({
      plan: "pro",
      interval: "annual",
    });
    expect(readPlanIntent("/dashboard/pricing?plan=ultra&interval=monthly")).toEqual({
      plan: "ultra",
      interval: "monthly",
    });
  });

  test("defaults the interval to monthly", () => {
    expect(readPlanIntent("/dashboard/pricing?plan=ultra")).toEqual({
      plan: "ultra",
      interval: "monthly",
    });
    expect(readPlanIntent("/dashboard/pricing?plan=pro&interval=weekly")).toEqual({
      plan: "pro",
      interval: "monthly",
    });
  });

  test("reads the destination a plan button's sign-up link carries", () => {
    const href = new URL(
      planSignupHref("pro", "monthly", { utm_source: "browser-extension" }),
      APP_URL,
    );
    const destination = getPostAuthUrl({
      next: href.searchParams.get("next") ?? undefined,
      redirectUrl: undefined,
      intent: undefined,
      appUrl: APP_URL,
    });
    expect(readPlanIntent(destination)).toEqual({ plan: "pro", interval: "monthly" });
  });

  test("reads a same-origin redirect_url when there is no next", () => {
    const destination = getPostAuthUrl({
      next: undefined,
      redirectUrl: `${APP_URL}/dashboard/pricing?plan=ultra&interval=annual`,
      intent: "https://example.org",
      appUrl: APP_URL,
    });
    expect(readPlanIntent(destination)).toEqual({ plan: "ultra", interval: "annual" });
  });

  test("ignores other plans and other pages", () => {
    expect(readPlanIntent("/dashboard/pricing?plan=free")).toBeNull();
    expect(readPlanIntent("/dashboard/pricing?plan=enterprise&interval=annual")).toBeNull();
    expect(readPlanIntent("/dashboard/pricing")).toBeNull();
    expect(readPlanIntent("/dashboard")).toBeNull();
    expect(readPlanIntent("/dashboard/pricing/extra?plan=pro")).toBeNull();
    expect(readPlanIntent("/pricing?plan=pro")).toBeNull();
    expect(readPlanIntent(undefined)).toBeNull();
    expect(readPlanIntent("")).toBeNull();
  });

  test("ignores destinations on another origin", () => {
    expect(readPlanIntent("https://evil.example/dashboard/pricing?plan=pro")).toBeNull();
    expect(readPlanIntent("//evil.example/dashboard/pricing?plan=pro")).toBeNull();
    expect(readPlanIntent("/\\evil.example/dashboard/pricing?plan=pro")).toBeNull();
    expect(readPlanIntent("dashboard/pricing?plan=pro")).toBeNull();
    const destination = getPostAuthUrl({
      next: undefined,
      redirectUrl: "https://evil.example/dashboard/pricing?plan=pro",
      intent: undefined,
      appUrl: APP_URL,
    });
    expect(readPlanIntent(destination)).toBeNull();
  });
});

describe("planIntentPrice", () => {
  test("quotes the plan constants outside a promo", () => {
    expect(planIntentPrice({ plan: "pro", interval: "monthly" }, null)).toBe("$8 a month");
    expect(planIntentPrice({ plan: "ultra", interval: "monthly" }, null)).toBe("$15 a month");
    expect(planIntentPrice({ plan: "pro", interval: "annual" }, null)).toBe(
      `$${PLAN_PRICES_ANNUAL_USD.pro} a year`,
    );
    expect(planIntentPrice({ plan: "pro", interval: "monthly" }, null)).toBe(
      `$${PLAN_PRICES_USD.pro} a month`,
    );
    expect(planIntentPrice({ plan: "ultra", interval: "monthly" }, null)).toBe(
      `$${PLAN_PRICES_USD.ultra} a month`,
    );
    expect(planIntentPrice({ plan: "ultra", interval: "annual" }, null)).toBe(
      `$${PLAN_PRICES_ANNUAL_USD.ultra} a year`,
    );
  });

  test("quotes the promo price the pricing cards show while a promo runs", () => {
    const promo = { ...ACTIVE_PROMO, percentOff: 20 };
    expect(planIntentPrice({ plan: "pro", interval: "annual" }, promo)).toBe(
      `$${PLAN_PRICES_ANNUAL_USD.pro * 0.8} for the first year`,
    );
    expect(planIntentPrice({ plan: "pro", interval: "monthly" }, promo)).toBe(
      `$${(PLAN_PRICES_USD.pro * 0.8).toFixed(2)} a month for 12 months`,
    );
  });

  test("shows no promo price once the promo window has ended", () => {
    const after = new Date(Date.parse(ACTIVE_PROMO.endsAt) + 1000);
    expect(planIntentPrice({ plan: "pro", interval: "annual" }, getActivePromo(after))).toBe(
      `$${PLAN_PRICES_ANNUAL_USD.pro} a year`,
    );
  });
});
