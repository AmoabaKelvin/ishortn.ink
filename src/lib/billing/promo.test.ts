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
    expect(getActivePromo(new Date("2026-12-04T12:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-08T09:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-15T07:59:59Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-15T07:59:59.999Z"))).toBeNull();
  });

  test("returns the promo inside the window, including both boundaries", () => {
    expect(getActivePromo(new Date("2026-12-15T08:00:00Z"))).toBe(ACTIVE_PROMO);
    expect(getActivePromo(new Date("2026-12-16T15:30:00Z"))).toBe(ACTIVE_PROMO);
    expect(getActivePromo(new Date("2026-12-17T07:59:59Z"))).toBe(ACTIVE_PROMO);
  });

  test("is null after the window", () => {
    expect(getActivePromo(new Date("2026-12-17T07:59:59.001Z"))).toBeNull();
    expect(getActivePromo(new Date("2026-12-17T08:00:00Z"))).toBeNull();
    expect(getActivePromo(new Date("2027-01-15T00:00:00Z"))).toBeNull();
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
  test("is false before launch day starts in Pacific time", () => {
    expect(isLaunchStripActive(new Date("2026-11-28T12:00:00Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-08T09:00:00Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-15T07:59:59.999Z"))).toBe(false);
  });

  test("is true through launch day, including both boundaries", () => {
    expect(isLaunchStripActive(new Date("2026-12-15T08:00:00Z"))).toBe(true);
    expect(isLaunchStripActive(new Date("2026-12-15T20:00:00Z"))).toBe(true);
    expect(isLaunchStripActive(new Date("2026-12-16T07:59:59Z"))).toBe(true);
  });

  test("is false after launch day", () => {
    expect(isLaunchStripActive(new Date("2026-12-16T07:59:59.001Z"))).toBe(false);
    expect(isLaunchStripActive(new Date("2026-12-17T00:00:00Z"))).toBe(false);
  });
});

describe("checkoutDiscountCode", () => {
  test("applies the code only inside the window", () => {
    expect(checkoutDiscountCode(new Date("2026-12-15T08:00:00Z"))).toBe("PRODUCTHUNT20");
    expect(checkoutDiscountCode(new Date("2026-12-17T07:59:59Z"))).toBe("PRODUCTHUNT20");
    expect(checkoutDiscountCode(new Date("2026-12-15T07:59:59Z"))).toBeUndefined();
    expect(checkoutDiscountCode(new Date("2026-12-17T08:00:00Z"))).toBeUndefined();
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

describe("promoBannerText", () => {
  test("names the end as a UTC date", () => {
    expect(promoBannerText(ACTIVE_PROMO)).toBe(
      "Launch week: 20% off your first year of Pro or Ultra. Applied at checkout, until Wednesday 16 December.",
    );
  });
});

describe("promoOfferLine", () => {
  test("names the plan, the discount and the last day", () => {
    expect(promoOfferLine(ACTIVE_PROMO, "Pro")).toBe(
      "Launch week: Pro is 20% off your first year until Wednesday 16 December.",
    );
  });
});

describe("formatPromoEnd", () => {
  test("long and short forms of the last day, in UTC", () => {
    expect(formatPromoEnd(ACTIVE_PROMO.endsAt)).toBe("Wednesday 16 December");
    expect(formatPromoEndShort(ACTIVE_PROMO.endsAt)).toBe("Wed 16 Dec");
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
