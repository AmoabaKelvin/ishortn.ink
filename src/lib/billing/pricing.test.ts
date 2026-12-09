import { describe, expect, test } from "bun:test";

import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import { checkoutSource, readAttribution } from "./attribution";
import {
  formatUsd,
  planChangeDiscountTo,
  planPriceDisplay,
  planPriceShort,
  planSignupHref,
  resolveBillingInterval,
  subscribedPriceDisplay,
  subscriptionDiscount,
} from "./pricing";
import { ACTIVE_PROMO } from "./promo";

describe("resolveBillingInterval", () => {
  test("defaults to monthly without a param", () => {
    expect(resolveBillingInterval(null)).toBe("monthly");
    expect(resolveBillingInterval(undefined)).toBe("monthly");
    expect(resolveBillingInterval("weekly")).toBe("monthly");
  });

  test("honours an explicit interval param", () => {
    expect(resolveBillingInterval("monthly")).toBe("monthly");
    expect(resolveBillingInterval("annual")).toBe("annual");
    expect(resolveBillingInterval("annual", "free", "monthly")).toBe("annual");
    expect(resolveBillingInterval("annual", "pro", "monthly")).toBe("annual");
    expect(resolveBillingInterval(new URLSearchParams("interval=monthly").get("interval"))).toBe(
      "monthly",
    );
  });

  test("free accounts default to monthly, subscribers to their current interval", () => {
    expect(resolveBillingInterval(null, "free", "monthly")).toBe("monthly");
    expect(resolveBillingInterval(null, "free", "annual")).toBe("monthly");
    expect(resolveBillingInterval(null, "pro", "monthly")).toBe("monthly");
    expect(resolveBillingInterval(null, "ultra", "annual")).toBe("annual");
  });
});

describe("formatUsd", () => {
  test("drops cents on whole dollars and pads fractional ones", () => {
    expect(formatUsd(8)).toBe("8");
    expect(formatUsd(80 / 12)).toBe("6.67");
    expect(formatUsd(150 / 12)).toBe("12.50");
    expect(formatUsd(0)).toBe("0");
  });
});

describe("planPriceDisplay", () => {
  test("annual shows the per-month equivalent and the yearly charge", () => {
    expect(planPriceDisplay("pro", "annual")).toEqual({
      perMonth: "6.67",
      compareAt: "8",
      note: "billed $80 yearly",
    });
    expect(planPriceDisplay("ultra", "annual")).toEqual({
      perMonth: "12.50",
      compareAt: "15",
      note: "billed $150 yearly",
    });
  });

  test("monthly shows the list price", () => {
    expect(planPriceDisplay("pro", "monthly")).toEqual({
      perMonth: "8",
      compareAt: null,
      note: "billed monthly",
    });
  });

  test("free is the same on both intervals", () => {
    expect(planPriceDisplay("free", "annual")).toEqual(planPriceDisplay("free", "monthly"));
    expect(planPriceDisplay("free", "annual").perMonth).toBe("0");
  });

  test("a promo discounts the first year against the same interval's list price", () => {
    expect(planPriceDisplay("pro", "monthly", ACTIVE_PROMO)).toEqual({
      perMonth: "6.40",
      compareAt: "8",
      note: "for 12 months, then $8/mo",
    });
    expect(planPriceDisplay("ultra", "monthly", ACTIVE_PROMO)).toEqual({
      perMonth: "12",
      compareAt: "15",
      note: "for 12 months, then $15/mo",
    });
    expect(planPriceDisplay("pro", "annual", ACTIVE_PROMO)).toEqual({
      perMonth: "5.33",
      compareAt: "6.67",
      note: "billed $64 first year, then $80/yr",
    });
    expect(planPriceDisplay("ultra", "annual", ACTIVE_PROMO)).toEqual({
      perMonth: "10",
      compareAt: "12.50",
      note: "billed $120 first year, then $150/yr",
    });
  });

  test("a promo leaves free unchanged", () => {
    expect(planPriceDisplay("free", "annual", ACTIVE_PROMO)).toEqual(
      planPriceDisplay("free", "annual"),
    );
  });
});

describe("planPriceShort", () => {
  test("quotes the list price from the plan constants", () => {
    expect(planPriceShort("pro", "annual")).toBe(`$${PLAN_PRICES_ANNUAL_USD.pro}/year`);
    expect(planPriceShort("ultra", "annual")).toBe(`$${PLAN_PRICES_ANNUAL_USD.ultra}/year`);
    expect(planPriceShort("pro", "monthly")).toBe(`$${PLAN_PRICES_USD.pro}/month`);
    expect(planPriceShort("pro", "annual")).toBe("$80/year");
    expect(planPriceShort("ultra", "annual")).toBe("$150/year");
  });

  test("abbreviates the unit for tight spaces", () => {
    expect(planPriceShort("pro", "annual", null, { short: true })).toBe("$80/yr");
    expect(planPriceShort("pro", "monthly", null, { short: true })).toBe("$8/mo");
  });

  test("matches the pricing cards' first-year price during a promo", () => {
    expect(planPriceShort("pro", "annual", ACTIVE_PROMO)).toBe("$64 first year");
    expect(planPriceShort("pro", "annual", ACTIVE_PROMO, { short: true })).toBe("$64 first yr");
    expect(planPriceShort("pro", "monthly", ACTIVE_PROMO)).toBe("$6.40/month for 12 months");
    expect(planPriceDisplay("pro", "annual", ACTIVE_PROMO).note).toContain("billed $64 first year");
  });
});

describe("planSignupHref", () => {
  test("carries the selected interval through sign-up", () => {
    const annual = new URL(planSignupHref("pro", "annual"), "https://ishortn.ink");
    expect(annual.pathname).toBe("/auth/sign-up");
    expect(annual.searchParams.get("next")).toBe(
      "/dashboard/pricing?plan=pro&interval=annual&source=pricing_public",
    );

    const monthly = new URL(planSignupHref("ultra", "monthly"), "https://ishortn.ink");
    expect(monthly.searchParams.get("next")).toBe(
      "/dashboard/pricing?plan=ultra&interval=monthly&source=pricing_public",
    );
  });

  test("links with interval=monthly when no interval was picked", () => {
    const href = new URL(
      planSignupHref("pro", resolveBillingInterval(null)),
      "https://ishortn.ink",
    );
    expect(href.searchParams.get("next")).toBe(
      "/dashboard/pricing?plan=pro&interval=monthly&source=pricing_public",
    );
  });

  test("keeps the visit's own source instead of the public pricing fallback", () => {
    const href = planSignupHref("pro", "monthly", { source: "compare_bitly" });
    expect(new URL(href, "https://ishortn.ink").searchParams.get("next")).toBe(
      "/dashboard/pricing?plan=pro&interval=monthly&source=compare_bitly",
    );
  });

  test("logs the checkout after sign-up under the plan button's source, not auto_signup", () => {
    const next = new URL(planSignupHref("ultra", "annual"), "https://ishortn.ink").searchParams.get(
      "next",
    );
    const attribution = readAttribution(new URL(next ?? "", "https://ishortn.ink").searchParams);
    expect(checkoutSource(attribution, "auto_signup")).toBe("pricing_public");
  });

  test("carries the visit's source and UTM tags to the checkout after sign-up", () => {
    const href = planSignupHref("pro", "annual", { utm_source: "browser-extension" });
    expect(new URL(href, "https://ishortn.ink").searchParams.get("next")).toBe(
      "/dashboard/pricing?plan=pro&interval=annual&utm_source=browser-extension",
    );
  });
});

describe("subscriptionDiscount", () => {
  const checkout = {
    plan: "pro" as const,
    interval: "monthly" as const,
    promoCode: ACTIVE_PROMO.code,
    provider: "lemonsqueezy",
    createdAt: new Date("2026-11-25T12:00:00Z"),
  };
  const subscription = {
    plan: "pro" as const,
    interval: "monthly" as const,
    provider: "lemonsqueezy",
  };
  const now = new Date("2026-12-10T00:00:00Z");

  test("a known promo code gives its percent until 12 months after checkout", () => {
    expect(subscriptionDiscount(checkout, subscription, now)).toEqual({
      code: ACTIVE_PROMO.code,
      percentOff: ACTIVE_PROMO.percentOff,
      endsAt: new Date("2027-11-25T12:00:00Z"),
    });
    expect(
      subscriptionDiscount(checkout, subscription, new Date("2027-11-25T12:00:00Z")),
    ).toBeNull();
  });

  test("an unknown code is still a discount, without a percent", () => {
    expect(
      subscriptionDiscount({ ...checkout, promoCode: "PARTNER10" }, subscription, now),
    ).toMatchObject({ code: "PARTNER10", percentOff: null });
  });

  test("no code, or a plan, interval or provider other than the checkout's, is no discount", () => {
    expect(subscriptionDiscount(null, subscription, now)).toBeNull();
    expect(subscriptionDiscount({ ...checkout, promoCode: null }, subscription, now)).toBeNull();
    expect(subscriptionDiscount(checkout, { ...subscription, plan: "ultra" }, now)).toBeNull();
    expect(subscriptionDiscount(checkout, { ...subscription, interval: "annual" }, now)).toBeNull();
    expect(subscriptionDiscount(checkout, { ...subscription, provider: "paddle" }, now)).toBeNull();
  });

  describe("on Paddle, after plan and interval changes", () => {
    const paddleCheckout = { ...checkout, provider: "paddle" };
    const startedAt = new Date("2026-11-25T12:05:00Z");
    const firstYearEnd = new Date("2027-11-25T12:05:00Z");

    test("a monthly Pro/Ultra switch keeps the discount to the end of the first year", () => {
      expect(
        subscriptionDiscount(
          paddleCheckout,
          {
            plan: "ultra",
            interval: "monthly",
            provider: "paddle",
            startedAt,
            periodEndsAt: new Date("2027-01-25T12:05:00Z"),
          },
          now,
        ),
      ).toEqual({
        code: ACTIVE_PROMO.code,
        percentOff: ACTIVE_PROMO.percentOff,
        endsAt: firstYearEnd,
      });
    });

    test("monthly to annual shows the discounted annual period, then nothing", () => {
      const periodEndsAt = new Date("2028-03-01T00:00:00Z");
      const annual = {
        plan: "pro" as const,
        interval: "annual" as const,
        provider: "paddle",
        startedAt,
        periodEndsAt,
      };
      expect(
        subscriptionDiscount(paddleCheckout, annual, new Date("2027-03-01T00:00:00Z")),
      ).toMatchObject({ endsAt: periodEndsAt });
      expect(
        subscriptionDiscount(
          paddleCheckout,
          { ...annual, periodEndsAt: new Date("2029-03-01T00:00:00Z") },
          new Date("2028-03-02T00:00:00Z"),
        ),
      ).toBeNull();
    });

    test("a reused row's older createdAt counts from the promo checkout", () => {
      expect(
        subscriptionDiscount(
          paddleCheckout,
          {
            plan: "ultra",
            interval: "monthly",
            provider: "paddle",
            startedAt: new Date("2024-03-01T00:00:00Z"),
            periodEndsAt: new Date("2027-01-25T12:00:00Z"),
          },
          now,
        ),
      ).toMatchObject({ endsAt: new Date("2027-11-25T12:00:00Z") });
    });

    test("monthly after an annual period, once the change removed the discount, shows none", () => {
      expect(
        subscriptionDiscount(
          paddleCheckout,
          {
            plan: "pro",
            interval: "monthly",
            provider: "paddle",
            startedAt,
            periodEndsAt: new Date("2027-08-25T12:05:00Z"),
            discountEndedAt: new Date("2027-07-25T12:05:00Z"),
          },
          new Date("2027-07-26T00:00:00Z"),
        ),
      ).toBeNull();
    });

    test("a past campaign's code keeps its percent after ACTIVE_PROMO moves on", () => {
      const promos = [{ code: "SPRING15", percentOff: 15 }];
      expect(
        subscriptionDiscount(
          { ...paddleCheckout, promoCode: "SPRING15" },
          { plan: "pro", interval: "monthly", provider: "paddle", startedAt },
          now,
          promos,
        ),
      ).toEqual({ code: "SPRING15", percentOff: 15, endsAt: firstYearEnd });
    });

    test("after the first year nothing is shown", () => {
      expect(
        subscriptionDiscount(
          paddleCheckout,
          {
            plan: "ultra",
            interval: "monthly",
            provider: "paddle",
            startedAt,
            periodEndsAt: new Date("2027-12-25T12:05:00Z"),
          },
          new Date("2027-11-26T00:00:00Z"),
        ),
      ).toBeNull();
    });
  });
});

describe("planChangeDiscountTo", () => {
  const checkout = {
    plan: "pro" as const,
    interval: "monthly" as const,
    promoCode: "BFCM20",
    provider: "paddle",
    createdAt: new Date("2026-11-25T12:00:00Z"),
  };
  const startedAt = new Date("2026-11-25T12:05:00Z");
  const monthlyPro = {
    plan: "pro" as const,
    interval: "monthly" as const,
    provider: "paddle",
    startedAt,
    periodEndsAt: new Date("2027-01-25T12:05:00Z"),
  };
  const now = new Date("2026-12-27T00:00:00Z");

  test("in the first year a monthly switch keeps the promo to the end of that year", () => {
    expect(planChangeDiscountTo(checkout, monthlyPro, "monthly", now)).toEqual({
      code: "BFCM20",
      percentOff: 20,
      endsAt: new Date("2027-11-25T12:05:00Z"),
    });
  });

  test("monthly to annual gets the promo once, on the annual period starting now", () => {
    expect(planChangeDiscountTo(checkout, monthlyPro, "annual", now)).toEqual({
      code: "BFCM20",
      percentOff: 20,
      endsAt: new Date("2027-12-27T00:00:00Z"),
    });
  });

  test("annual to annual keeps the current period's end; annual to monthly has no promo", () => {
    const annualPro = {
      ...monthlyPro,
      interval: "annual" as const,
      periodEndsAt: new Date("2027-11-25T12:05:00Z"),
    };
    const annualCheckout = { ...checkout, interval: "annual" as const };
    expect(planChangeDiscountTo(annualCheckout, annualPro, "annual", now)).toMatchObject({
      endsAt: new Date("2027-11-25T12:05:00Z"),
    });
    expect(planChangeDiscountTo(annualCheckout, annualPro, "monthly", now)).toBeNull();
  });

  test("without an active promo the rows keep list prices", () => {
    // After the first year.
    expect(
      planChangeDiscountTo(checkout, monthlyPro, "monthly", new Date("2027-11-26T00:00:00Z")),
    ).toBeNull();
    // No code, an unknown code, or Lemon Squeezy.
    expect(planChangeDiscountTo(null, monthlyPro, "monthly", now)).toBeNull();
    expect(
      planChangeDiscountTo({ ...checkout, promoCode: null }, monthlyPro, "monthly", now),
    ).toBeNull();
    expect(
      planChangeDiscountTo({ ...checkout, promoCode: "PARTNER10" }, monthlyPro, "annual", now),
    ).toBeNull();
    expect(
      planChangeDiscountTo(
        { ...checkout, provider: "lemonsqueezy" },
        { ...monthlyPro, provider: "lemonsqueezy" },
        "monthly",
        now,
      ),
    ).toBeNull();
    // A change already ended the promo.
    expect(
      planChangeDiscountTo(
        checkout,
        { ...monthlyPro, discountEndedAt: new Date("2026-12-20T00:00:00Z") },
        "monthly",
        now,
      ),
    ).toBeNull();
  });

  test("the row shows the discounted price, the list price and the end date", () => {
    const discount = planChangeDiscountTo(checkout, monthlyPro, "monthly", now);
    expect(subscribedPriceDisplay("ultra", "monthly", discount)).toEqual({
      perMonth: "12",
      compareAt: "15",
      note: "20% off with BFCM20 until 25 Nov 2027, then $15/mo",
    });
    const annual = planChangeDiscountTo(checkout, monthlyPro, "annual", now);
    expect(subscribedPriceDisplay("pro", "annual", annual)).toEqual({
      perMonth: "5.33",
      compareAt: "6.67",
      note: "billed $64, 20% off with BFCM20 until 27 Dec 2027, then $80/yr",
    });
  });
});

describe("subscribedPriceDisplay", () => {
  const endsAt = new Date("2027-11-25T12:00:00Z");

  test("without a discount it is the list price", () => {
    expect(subscribedPriceDisplay("pro", "monthly", null)).toEqual(
      planPriceDisplay("pro", "monthly"),
    );
  });

  test("a monthly discount shows the billed amount and when it ends", () => {
    expect(
      subscribedPriceDisplay("pro", "monthly", { code: "BFCM20", percentOff: 20, endsAt }),
    ).toEqual({
      perMonth: "6.40",
      compareAt: "8",
      note: "20% off with BFCM20 until 25 Nov 2027, then $8/mo",
    });
  });

  test("an annual discount shows the first year's charge", () => {
    expect(
      subscribedPriceDisplay("ultra", "annual", { code: "BFCM20", percentOff: 20, endsAt }),
    ).toEqual({
      perMonth: "10",
      compareAt: "12.50",
      note: "billed $120, 20% off with BFCM20 until 25 Nov 2027, then $150/yr",
    });
  });

  test("a discount of unknown size shows the list price with discount applied", () => {
    expect(
      subscribedPriceDisplay("pro", "annual", { code: "PARTNER10", percentOff: null, endsAt }),
    ).toEqual({
      ...planPriceDisplay("pro", "annual"),
      note: "billed $80 yearly, discount applied",
    });
  });
});
