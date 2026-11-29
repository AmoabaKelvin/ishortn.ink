import { describe, expect, test } from "bun:test";

import { limitedAnalyticsCopy, lockedRangeCopy } from "./limited-analytics-copy";

const sentence = (hiddenClicks: number) => {
  const { lead, tail } = limitedAnalyticsCopy(hiddenClicks);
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
