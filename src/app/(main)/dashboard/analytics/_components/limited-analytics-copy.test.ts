import { describe, expect, test } from "bun:test";

import {
  formatDaySpan,
  heldClicksCopy,
  limitedAnalyticsCopy,
  lockedRangeCopy,
} from "./limited-analytics-copy";

const sentence = (hiddenClicks: number, span?: { from: string; to: string }) => {
  const { lead, tail } = limitedAnalyticsCopy(hiddenClicks, span);
  return `${lead} Upgrade to Pro ${tail}`;
};

describe("limitedAnalyticsCopy", () => {
  test("keeps the generic line when no clicks are hidden", () => {
    expect(sentence(0)).toBe(
      "Viewing limited analytics (last 7 days). Upgrade to Pro for full data.",
    );
  });

  test("names a single hidden click in the singular", () => {
    expect(sentence(1)).toBe(
      "1 older click is hidden on Free (last 7 days shown). Upgrade to Pro to see it.",
    );
  });

  test("names many hidden clicks with a grouped count", () => {
    expect(sentence(2)).toBe(
      "2 older clicks are hidden on Free (last 7 days shown). Upgrade to Pro to see all of them.",
    );
    expect(sentence(1284)).toBe(
      "1,284 older clicks are hidden on Free (last 7 days shown). Upgrade to Pro to see all of them.",
    );
    expect(sentence(12_345_678)).toStartWith("12,345,678 older clicks");
  });

  test("leads with the count and the days the hidden clicks fall on", () => {
    const thisYear = new Date().getUTCFullYear();
    expect(sentence(312, { from: `${thisYear}-11-01`, to: `${thisYear}-11-24` })).toBe(
      "312 clicks from 1–24 Nov are hidden on Free (last 7 days shown). Upgrade to Pro to see all of them.",
    );
    expect(sentence(1, { from: `${thisYear}-11-24`, to: `${thisYear}-11-24` })).toBe(
      "1 click from 24 Nov is hidden on Free (last 7 days shown). Upgrade to Pro to see it.",
    );
  });
});

describe("formatDaySpan", () => {
  const now = new Date("2026-12-09T12:00:00Z");

  test("collapses one day and one month", () => {
    expect(formatDaySpan({ from: "2026-11-24", to: "2026-11-24" }, now)).toBe("24 Nov");
    expect(formatDaySpan({ from: "2026-11-01", to: "2026-11-24" }, now)).toBe("1–24 Nov");
  });

  test("names both months across a month", () => {
    expect(formatDaySpan({ from: "2026-09-28", to: "2026-11-24" }, now)).toBe("28 Sep – 24 Nov");
  });

  test("adds years across a year or outside the current one", () => {
    expect(formatDaySpan({ from: "2025-12-28", to: "2026-01-03" }, now)).toBe(
      "28 Dec 2025 – 3 Jan 2026",
    );
    expect(formatDaySpan({ from: "2025-03-01", to: "2025-03-14" }, now)).toBe("1–14 Mar 2025");
    expect(formatDaySpan({ from: "2025-03-14", to: "2025-03-14" }, now)).toBe("14 Mar 2025");
  });
});

describe("lockedRangeCopy", () => {
  test("names the hidden clicks when there are some", () => {
    expect(lockedRangeCopy(1284, "$80/year")).toBe(
      "Free shows the last 7 days. 1,284 older clicks on this link are hidden. Pro keeps a year of detailed analytics for $80/year.",
    );
    expect(lockedRangeCopy(1, "$80/year")).toBe(
      "Free shows the last 7 days. 1 older click on this link is hidden. Pro keeps a year of detailed analytics for $80/year.",
    );
  });

  test("drops the hidden-click sentence when the count is 0 or unknown", () => {
    const withoutCount =
      "Free shows the last 7 days. Pro keeps a year of detailed analytics for $80/year.";
    expect(lockedRangeCopy(0, "$80/year")).toBe(withoutCount);
    expect(lockedRangeCopy(null, "$80/year")).toBe(withoutCount);
    expect(lockedRangeCopy(undefined, "$80/year")).toBe(withoutCount);
  });
});

describe("heldClicksCopy", () => {
  const now = new Date("2026-12-16T12:00:00Z");
  const since = new Date("2026-12-03T23:30:00Z");

  test("names the held clicks per scope, with the UTC day of the first", () => {
    expect(heldClicksCopy(2410, since, "link", now)).toEqual({
      lead: "2,410 more clicks on this link since 3 Dec are hidden on Free.",
      tail: "to see them.",
    });
    expect(heldClicksCopy(2410, since, "account", now).lead).toBe(
      "2,410 more clicks on your links since 3 Dec are hidden on Free.",
    );
    expect(heldClicksCopy(1, since, "bio", now)).toEqual({
      lead: "1 more view of this page since 3 Dec is hidden on Free.",
      tail: "to see it.",
    });
  });
});
