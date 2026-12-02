import { describe, expect, test } from "bun:test";

import { foldVisitCounts } from "./visit-counts";

describe("foldVisitCounts", () => {
  test("builds totals, per-day series and breakdowns from grouped rows", () => {
    const result = foldVisitCounts([
      { dim: "date", k: "2026-11-01", n: 3, v: 1, a: 1 },
      { dim: "date", k: "2026-11-02", n: 2, v: 0, a: 2 },
      { dim: "unique", k: "2026-11-01", n: 2, v: 0, a: 0 },
      { dim: "clicksPerCountry", k: "GH", n: 4, v: 0, a: 0 },
      { dim: "clicksPerCountry", k: "US", n: 1, v: 0, a: 0 },
      { dim: "clicksPerBrowser", k: "Chrome", n: 5, v: 0, a: 0 },
    ]);

    expect(result.totalClicks).toBe(5);
    expect(result.verifiedClicks).toBe(1);
    expect(result.clicksPerDate).toEqual({ "2026-11-01": 3, "2026-11-02": 2 });
    expect(result.verifiedClicksPerDate).toEqual({ "2026-11-01": 1 });
    expect(result.uniqueClicksPerDate).toEqual({ "2026-11-01": 2 });
    expect(result.clicksPerCountry).toEqual({ GH: 4, US: 1 });
    expect(result.clicksPerBrowser).toEqual({ Chrome: 5 });
    expect(result.clicksPerDevice).toEqual({});
  });

  test("human clicks are the total without automated ones; the total is unchanged", () => {
    const result = foldVisitCounts([
      { dim: "date", k: "2026-11-01", n: 3, v: 1, a: 1 },
      { dim: "date", k: "2026-11-02", n: 2, v: 0, a: 2 },
      { dim: "date", k: "2026-11-03", n: 4, v: 0, a: 0 },
    ]);

    expect(result.totalClicks).toBe(9);
    expect(result.humanClicks).toBe(6);
    expect(result.clicksPerDate).toEqual({ "2026-11-01": 3, "2026-11-02": 2, "2026-11-03": 4 });
    expect(result.humanClicksPerDate).toEqual({
      "2026-11-01": 2,
      "2026-11-02": 0,
      "2026-11-03": 4,
    });
    expect(result.verifiedClicks).toBe(1);
  });

  test("labels referrers and merges values that share a label", () => {
    const result = foldVisitCounts([
      { dim: "clicksPerReferrer", k: "direct", n: 3, v: 0, a: 0 },
      { dim: "clicksPerReferrer", k: "null", n: 1, v: 0, a: 0 },
      { dim: "clicksPerReferrer", k: "twitter", n: 2, v: 0, a: 0 },
      { dim: "clicksPerReferrer", k: "instagram.com", n: 4, v: 0, a: 0 },
      { dim: "clicksPerReferrer", k: "https://www.instagram.com/p/abc", n: 1, v: 0, a: 0 },
    ]);

    expect(result.clicksPerReferrer).toEqual({ Direct: 4, X: 2, Instagram: 5 });
  });

  test("ignores unknown dimensions", () => {
    const result = foldVisitCounts([{ dim: "toString", k: "x", n: 1, v: 0, a: 0 }]);
    expect(result.totalClicks).toBe(0);
  });
});
