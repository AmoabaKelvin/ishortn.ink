import { describe, expect, test } from "bun:test";

import { normalizeTagName, normalizeTagNames, sameTagNames } from "./utils";

describe("normalizeTagName", () => {
  test("trims and lowercases", () => {
    expect(normalizeTagName("  Marketing ")).toBe("marketing");
  });
});

describe("normalizeTagNames", () => {
  test("drops names that differ only in case or whitespace", () => {
    expect(normalizeTagNames(["marketing", "Marketing", " MARKETING ", "Sales"])).toEqual([
      "marketing",
      "sales",
    ]);
  });

  test("drops blank names", () => {
    expect(normalizeTagNames(["", "  ", "q4"])).toEqual(["q4"]);
  });
});

describe("sameTagNames", () => {
  test("ignores order, case and duplicates", () => {
    expect(sameTagNames(["Sales", "marketing"], ["marketing", "sales", "SALES"])).toBe(true);
    expect(sameTagNames([], [])).toBe(true);
  });

  test("tells added or removed tags apart", () => {
    expect(sameTagNames(["marketing"], ["marketing", "q4"])).toBe(false);
    expect(sameTagNames(["marketing", "q4"], ["marketing"])).toBe(false);
    expect(sameTagNames(["marketing"], [])).toBe(false);
  });
});
