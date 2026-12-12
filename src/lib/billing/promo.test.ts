import { describe, expect, test } from "bun:test";

import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import {
  ACTIVE_PROMO,
  checkoutDiscountCode,
  findFirstYearPromo,
  formatPromoEnd,
  formatPromoEndShort,
  getActivePromo,
  isLaunchStripActive,
  promoBannerText,
  promoOfferLine,
  promoPrice,
} from "./promo";

describe("getActivePromo", () => {
  test("is null before the window", () => {
    expect(getActivePromo(new Date("2026-11-28T12:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-11-30T23:59:59.999Z"))).toBeNull();
  });

  test("returns the promo inside the window, including both boundaries", () => {
    expect(getActivePromo(new Date("2026-12-01T00:00:00Z"))).toBe(ACTIVE_PROMO);
    expect(getActivePromo(new Date("2026-12-01T00:00:00.500Z"))).toBe(ACTIVE_PROMO);
    expect(getActivePromo(new Date("2026-12-01T00:00:01Z"))).toBe(ACTIVE_PROMO);
  });

  test("is null after the window", () => {
    expect(getActivePromo(new Date("2026-12-01T00:00:01.001Z"))).toBeNull();
    expect(getActivePromo(new Date("2027-01-15T00:00:00Z"))).toBeNull();
  });

  test("is off through the unscheduled 15-16 Dec launch week", () => {
    expect(getActivePromo(new Date("2026-12-15T08:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-15T09:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-16T15:30:00Z"))).toBeNull();
  });
});

describe("findFirstYearPromo", () => {
  test("the active campaign's code is registered with the same percent", () => {
    expect(findFirstYearPromo(ACTIVE_PROMO.code)).toEqual({
      code: ACTIVE_PROMO.code,
      percentOff: ACTIVE_PROMO.percentOff,
      kind: "first_year",
    });
  });

  test("the Product Hunt launch code is a 20% first-year promo", () => {
    expect(findFirstYearPromo("PRODUCTHUNT20")).toEqual({
      code: "PRODUCTHUNT20",
      percentOff: 20,
      kind: "first_year",
    });
  });

  test("the nonprofit code is a 20% first-year promo", () => {
    expect(findFirstYearPromo("NONPROFIT20")).toEqual({
      code: "NONPROFIT20",
      percentOff: 20,
      kind: "first_year",
    });
  });

  test("unknown and missing codes are not first-year promos", () => {
    expect(findFirstYearPromo("SOMETHINGELSE")).toBeNull();
    expect(findFirstYearPromo(null)).toBeNull();
    expect(findFirstYearPromo("")).toBeNull();
  });
});

describe("isLaunchStripActive", () => {
  test("is false before the window", () => {
    expect(isLaunchStripActive(new Date("2026-11-28T12:00:00Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-11-30T23:59:59.999Z"))).toBe(false);
  });

  test("is true inside the window, including both boundaries", () => {
    expect(isLaunchStripActive(new Date("2026-12-01T00:00:00Z"))).toBe(true);
    expect(isLaunchStripActive(new Date("2026-12-01T00:00:01Z"))).toBe(true);
  });

  test("is false after the window", () => {
    expect(isLaunchStripActive(new Date("2026-12-01T00:00:01.001Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-08T09:00:00Z"))).toBe(false);
  });

  test("is off on the unscheduled 15 Dec launch day", () => {
    expect(isLaunchStripActive(new Date("2026-12-15T08:00:00Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-15T09:00:00Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-16T07:59:59Z"))).toBe(false);
  });

  test("follows a range passed in", () => {
    const launchDay = { startsAt: "2026-12-15T08:00:00Z", endsAt: "2026-12-16T07:59:59Z" };
    expect(isLaunchStripActive(new Date("2026-12-15T07:59:59.999Z"), launchDay)).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-15T08:00:00Z"), launchDay)).toBe(true);
    expect(isLaunchStripActive(new Date("2026-12-16T07:59:59Z"), launchDay)).toBe(true);
    expect(isLaunchStripActive(new Date("2026-12-16T07:59:59.001Z"), launchDay)).toBe(false);
  });
});

describe("checkoutDiscountCode", () => {
  test("applies the code only inside the window", () => {
    expect(checkoutDiscountCode(new Date("2026-12-01T00:00:00Z"))).toBe("PRODUCTHUNT20");
    expect(checkoutDiscountCode(new Date("2026-12-01T00:00:01Z"))).toBe("PRODUCTHUNT20");
    expect(checkoutDiscountCode(new Date("2026-11-30T23:59:59Z"))).toBeUndefined();
    expect(checkoutDiscountCode(new Date("2026-12-01T00:00:02Z"))).toBeUndefined();
    expect(checkoutDiscountCode(new Date("2026-12-15T09:00:00Z"))).toBeUndefined();
  });
});

describe("promoPrice", () => {
  test("takes 20% off the list prices, rounded to cents", () => {
    expect(promoPrice(PLAN_PRICES_USD.pro, ACTIVE_PROMO)).toBe(6.4);
    expect(promoPrice(PLAN_PRICES_USD.ultra, ACTIVE_PROMO)).toBe(12);
    expect(promoPrice(PLAN_PRICES_ANNUAL_USD.pro, ACTIVE_PROMO)).toBe(64);
    expect(promoPrice(PLAN_PRICES_ANNUAL_USD.ultra, ACTIVE_PROMO)).toBe(120);
  });

  test("rounds fractional cents", () => {
    expect(promoPrice(9.99, ACTIVE_PROMO)).toBe(7.99);
    expect(promoPrice(80 / 12, ACTIVE_PROMO)).toBe(5.33);
  });
});

// ACTIVE_PROMO's window is a placeholder while no campaign is scheduled; the copy is checked
// against a real launch-week window.
const launchWeek = {
  ...ACTIVE_PROMO,
  startsAt: "2026-12-15T08:00:00Z",
  endsAt: "2026-12-17T07:59:59Z",
};

describe("promoBannerText", () => {
  test("names the end as a UTC date", () => {
    expect(promoBannerText(launchWeek)).toBe(
      "Launch week: 20% off your first year of Pro or Ultra. Applied at checkout, until Wednesday 16 December.",
    );
  });
});

describe("promoOfferLine", () => {
  test("names the plan, the discount and the last day", () => {
    expect(promoOfferLine(launchWeek, "Pro")).toBe(
      "Launch week: Pro is 20% off your first year until Wednesday 16 December.",
    );
  });
});

describe("formatPromoEnd", () => {
  test("long and short forms of the last day, in UTC", () => {
    expect(formatPromoEnd(launchWeek.endsAt)).toBe("Wednesday 16 December");
    expect(formatPromoEndShort(launchWeek.endsAt)).toBe("Wed 16 Dec");
  });

  test("a window ending at the close of a UTC day names that day", () => {
    expect(formatPromoEnd("2026-12-01T23:59:59Z")).toBe("Tuesday 1 December");
    expect(formatPromoEndShort("2026-12-01T23:59:59Z")).toBe("Tue 1 Dec");
  });

  test("a window ending partway through a UTC day names the day before, its last full day", () => {
    expect(formatPromoEnd("2026-12-17T07:59:59Z")).toBe("Wednesday 16 December");
    expect(formatPromoEnd("2026-12-17T00:00:00Z")).toBe("Wednesday 16 December");
  });
});
