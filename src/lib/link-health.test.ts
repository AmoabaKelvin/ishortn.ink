import { describe, expect, test } from "bun:test";

import { editLinkHash, parseEditLinkHash } from "./link-health";

describe("editLinkHash", () => {
  test("round-trips the link id and search", () => {
    expect(editLinkHash(42)).toBe("#edit=42");
    expect(editLinkHash(7, "menu a&b")).toBe("#edit=7&search=menu+a%26b");
    expect(parseEditLinkHash(editLinkHash(7, "menu a&b"))).toEqual({
      linkId: 7,
      search: "menu a&b",
    });
    expect(parseEditLinkHash("#edit=42")).toEqual({ linkId: 42, search: null });
  });

  test("ignores other fragments", () => {
    expect(parseEditLinkHash("")).toBeNull();
    expect(parseEditLinkHash("#notifications")).toBeNull();
    expect(parseEditLinkHash("#edit=abc")).toBeNull();
    expect(parseEditLinkHash("#edit=0")).toBeNull();
    expect(parseEditLinkHash("#edit=-3")).toBeNull();
    expect(parseEditLinkHash("#edit=99999999999999999999")).toBeNull();
  });
});
