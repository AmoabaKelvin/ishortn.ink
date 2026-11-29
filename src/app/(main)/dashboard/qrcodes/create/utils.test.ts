import { describe, expect, it } from "bun:test";

import { destinationFromSearch } from "./utils";

describe("destinationFromSearch", () => {
  it("prefills a valid web address, adding https:// when the scheme is missing", () => {
    expect(destinationFromSearch("https://ishortn.ink/p/rosas-bakery")).toBe(
      "https://ishortn.ink/p/rosas-bakery",
    );
    expect(destinationFromSearch("example.com/menu")).toBe("https://example.com/menu");
  });

  it("ignores invalid values and other schemes", () => {
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,hi",
      "mailto:a@example.com",
      "not a url",
      "word",
      `https://example.com/${"a".repeat(2100)}`,
    ]) {
      expect(destinationFromSearch(value)).toBeNull();
    }
  });

  it("ignores a missing or empty value", () => {
    expect(destinationFromSearch(null)).toBeNull();
    expect(destinationFromSearch("")).toBeNull();
  });
});
