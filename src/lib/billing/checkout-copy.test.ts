import { describe, expect, test } from "bun:test";

import { checkoutCountry, checkoutDescription, checkoutName } from "./checkout-copy";

const items = (html: string) => [...html.matchAll(/<li>(.*?)<\/li>/g)].map((match) => match[1]);

describe("checkoutDescription", () => {
  test("Pro lists its analytics, domains, limits and how to cancel", () => {
    expect(items(checkoutDescription("pro", "pricing"))).toEqual([
      "1 year of detailed analytics, not just the last 7 days",
      "3 custom domains for short links and bio pages",
      "1,000 links and 10,000 tracked clicks a month",
      "Cancel any time from Settings &gt; Billing",
    ]);
  });

  test("Ultra lists its unlimited caps and team workspaces", () => {
    expect(items(checkoutDescription("ultra", null))).toEqual([
      "Unlimited links, tracked clicks and custom domains",
      "Team workspaces",
      "Cancel any time from Settings &gt; Billing",
    ]);
  });

  test("a hidden-clicks checkout leads with the account's count", () => {
    const [first, ...rest] = items(checkoutDescription("pro", "sidebar_hidden_clicks", 1568));
    expect(first).toBe("Your 1,568 clicks older than 7 days show as soon as you upgrade.");
    expect(rest).toHaveLength(3);
    expect(items(checkoutDescription("pro", "analytics_range", 1))[0]).toBe(
      "Your 1 click older than 7 days shows as soon as you upgrade.",
    );
    expect(items(checkoutDescription("ultra", "link_analytics", 20))).toHaveLength(4);
  });

  test("the count appears only for hidden-clicks sources with hidden clicks", () => {
    expect(checkoutDescription("pro", "pricing", 1568)).toBe(checkoutDescription("pro", "pricing"));
    expect(checkoutDescription("pro", "analytics_chart", 0)).toBe(
      checkoutDescription("pro", "pricing"),
    );
  });
});

describe("checkoutCountry", () => {
  test("accepts two-letter codes Lemon Squeezy knows", () => {
    expect(checkoutCountry("GH")).toBe("GH");
    expect(checkoutCountry("us")).toBe("US");
  });

  test("leaves anything else unset", () => {
    for (const code of [null, undefined, "", "XX", "T1", "XK", "USA", "U"]) {
      expect(checkoutCountry(code)).toBeUndefined();
    }
  });
});

test("checkoutName prefills only a non-blank name", () => {
  expect(checkoutName(" Ada Lovelace ")).toBe("Ada Lovelace");
  expect(checkoutName("  ")).toBeUndefined();
  expect(checkoutName(null)).toBeUndefined();
});
