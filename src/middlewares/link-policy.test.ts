import { describe, expect, test } from "bun:test";

import { appendUtmParams, forwardQueryParams } from "./link-policy";

describe("forwardQueryParams", () => {
  test("leaves the destination alone when the short URL has no query", () => {
    expect(forwardQueryParams("https://example.com/landing", "")).toBe(
      "https://example.com/landing",
    );
    expect(forwardQueryParams("https://example.com/landing", "?")).toBe(
      "https://example.com/landing",
    );
  });

  test("appends the short URL's params", () => {
    expect(forwardQueryParams("https://example.com/landing", "?fbclid=XYZ&gclid=abc")).toBe(
      "https://example.com/landing?fbclid=XYZ&gclid=abc",
    );
    expect(forwardQueryParams("https://example.com", "fbclid=XYZ")).toBe(
      "https://example.com/?fbclid=XYZ",
    );
  });

  test("keeps the destination's value when a key is on both", () => {
    expect(
      forwardQueryParams("https://example.com/p?utm_source=newsletter", "?utm_source=x&fbclid=1"),
    ).toBe("https://example.com/p?utm_source=newsletter&fbclid=1");
  });

  test("merges after the destination's query and keeps its fragment last", () => {
    expect(forwardQueryParams("https://example.com/p?ref=a#pricing", "?ttclid=T&msclkid=M")).toBe(
      "https://example.com/p?ref=a&ttclid=T&msclkid=M#pricing",
    );
  });

  test("keeps repeated keys and the incoming encoding", () => {
    expect(forwardQueryParams("https://example.com/", "?tag=a&tag=b&q=hello%20world")).toBe(
      "https://example.com/?tag=a&tag=b&q=hello%20world",
    );
  });

  test("drops the params the redirect path consumes", () => {
    expect(
      forwardQueryParams(
        "https://example.com/",
        "?_rsc=1a2b&__clerk_db_jwt=x&__clerk_handshake=y&fbclid=Z",
      ),
    ).toBe("https://example.com/?fbclid=Z");
    expect(forwardQueryParams("https://example.com/", "?_rsc=1a2b")).toBe("https://example.com/");
  });

  test("ignores empty pairs and keys", () => {
    expect(forwardQueryParams("https://example.com/", "?&=x&&gclid=1&")).toBe(
      "https://example.com/?gclid=1",
    );
  });

  test("leaves non-http destinations and invalid URLs alone", () => {
    expect(forwardQueryParams("mailto:hi@example.com", "?fbclid=1")).toBe("mailto:hi@example.com");
    expect(forwardQueryParams("not a url", "?fbclid=1")).toBe("not a url");
  });

  test("the link's own UTM values win over incoming ones", () => {
    const destination = appendUtmParams("https://example.com/", {
      utm_source: "ishortn",
    });
    expect(forwardQueryParams(destination, "?utm_source=ad&utm_medium=cpc")).toBe(
      "https://example.com/?utm_source=ishortn&utm_medium=cpc",
    );
  });
});
