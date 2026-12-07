import { describe, expect, test } from "bun:test";

import { weeklySummaryUpgradeCopy } from "./weekly-summary-upgrade-copy";

describe("weeklySummaryUpgradeCopy", () => {
  test("history names the hidden clicks, singular for one", () => {
    expect(weeklySummaryUpgradeCopy("history", 2418).body).toBe(
      "2,418 clicks older than 7 days are hidden. Pro shows all of them.",
    );
    expect(weeklySummaryUpgradeCopy("history", 1).body).toBe(
      "1 click older than 7 days is hidden. Pro shows it.",
    );
    expect(weeklySummaryUpgradeCopy("history", 0).body).toBe(
      "Free shows the last 7 days of clicks. Pro shows every click older than that.",
    );
  });

  test("cap and paused quote the monthly tracked-click limits", () => {
    expect(weeklySummaryUpgradeCopy("cap", 2418).body).toBe(
      "Free records 1,000 clicks a month. Pro records 10,000.",
    );
    expect(weeklySummaryUpgradeCopy("paused", 0).body).toBe(
      "Free stops recording after 1,000 clicks a month. Pro records 10,000 and resumes tracking as soon as you upgrade.",
    );
  });
});
