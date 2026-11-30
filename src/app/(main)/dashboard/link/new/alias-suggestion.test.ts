import { describe, expect, test } from "bun:test";

import { canReplaceAlias, nextAliasIndex } from "./alias-suggestion";

describe("canReplaceAlias", () => {
  test("type alias, then paste URL, alias survives", () => {
    // No suggestions yet: the user typed before entering the URL.
    expect(canReplaceAlias("spring-sale", [])).toBe(false);
  });

  test("a typed alias is not replaced when suggestions load", () => {
    expect(canReplaceAlias("spring-sale", ["summer-deals", "shop-now"])).toBe(false);
  });

  test("an edited suggestion counts as the user's text", () => {
    expect(canReplaceAlias("summer-deals-2", ["summer-deals", "shop-now"])).toBe(false);
  });

  test("an empty field takes the first suggestion", () => {
    expect(canReplaceAlias("", ["summer-deals"])).toBe(true);
    expect(canReplaceAlias(undefined, ["summer-deals"])).toBe(true);
  });

  test("an unedited suggestion is cleared when the URL changes", () => {
    expect(canReplaceAlias("shop-now", ["summer-deals", "shop-now"])).toBe(true);
  });
});

describe("nextAliasIndex", () => {
  test("wraps in both directions", () => {
    expect(nextAliasIndex(2, 3, "up")).toBe(0);
    expect(nextAliasIndex(0, 3, "down")).toBe(2);
    expect(nextAliasIndex(1, 3, "down")).toBe(0);
  });

  test("starts from the user's own text at the first or last suggestion", () => {
    expect(nextAliasIndex(-1, 3, "up")).toBe(0);
    expect(nextAliasIndex(-1, 3, "down")).toBe(2);
  });
});
