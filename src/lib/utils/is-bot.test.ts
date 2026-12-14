import { describe, expect, test } from "bun:test";

import { isScannerClick } from "./is-bot";

const CHROME_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const MICROSOFT = 8075;
const COMCAST = 7922;

// What Chrome sends when a person clicks a link to a new site.
const USER_NAVIGATION = {
  "user-agent": CHROME_UA,
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-US,en;q=0.9",
  "sec-fetch-dest": "document",
  "sec-fetch-mode": "navigate",
  "sec-fetch-site": "cross-site",
  "sec-fetch-user": "?1",
};

describe("isScannerClick", () => {
  test("a Chrome user agent from Microsoft's network without navigation headers is a scanner", () => {
    expect(isScannerClick(new Headers({ "user-agent": CHROME_UA }), MICROSOFT)).toBe(true);
  });

  test("the same user agent from a residential network is a person", () => {
    expect(isScannerClick(new Headers(USER_NAVIGATION), COMCAST)).toBe(false);
    expect(isScannerClick(new Headers({ "user-agent": CHROME_UA }), COMCAST)).toBe(false);
  });

  test("a listed network with a person's full navigation headers is a person", () => {
    expect(isScannerClick(new Headers(USER_NAVIGATION), MICROSOFT)).toBe(false);
  });

  test("a listed network missing any of those headers is a scanner", () => {
    for (const header of [
      "accept-language",
      "sec-fetch-mode",
      "sec-fetch-dest",
      "sec-fetch-user",
    ]) {
      const headers = new Headers(USER_NAVIGATION);
      headers.delete(header);
      expect(isScannerClick(headers, MICROSOFT)).toBe(true);
    }
    // A subresource or prefetch rather than a top-level navigation.
    const prefetch = new Headers({ ...USER_NAVIGATION, "sec-fetch-mode": "no-cors" });
    expect(isScannerClick(prefetch, MICROSOFT)).toBe(true);
  });

  test("an unknown network is never a scanner", () => {
    expect(isScannerClick(new Headers({ "user-agent": CHROME_UA }), undefined)).toBe(false);
  });
});
