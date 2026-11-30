import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import {
  fetchLinktreeAvatar,
  fetchLinktreePage,
  isLinktreeImageUrl,
  LINKTREE_ERRORS,
  parseLinktreePage,
  parseLinktreeUsername,
  splitByLinkLimit,
} from "./linktree";

const fixture = readFileSync(new URL("./__fixtures__/linktree-page.html", import.meta.url), "utf8");

type FetchCall = { url: string; init: RequestInit };

const stubFetch = (response: () => Response) => {
  const calls: FetchCall[] = [];
  const fetcher = (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(response());
  };
  return { fetcher, calls };
};

describe("parseLinktreeUsername", () => {
  test("accepts linktr.ee profile URLs", () => {
    expect(parseLinktreeUsername("https://linktr.ee/rosasbakery")).toBe("rosasbakery");
    expect(parseLinktreeUsername("https://www.linktr.ee/rosas.bakery_1/")).toBe("rosas.bakery_1");
    expect(parseLinktreeUsername("  linktr.ee/rosasbakery?utm_source=ig  ")).toBe("rosasbakery");
    expect(parseLinktreeUsername("http://linktr.ee/rosasbakery")).toBe("rosasbakery");
  });

  test("rejects other hosts, including lookalikes", () => {
    for (const input of [
      "https://linktr.ee.evil.com/rosasbakery",
      "https://evil-linktr.ee/rosasbakery",
      "https://evil.com/linktr.ee/rosasbakery",
      "https://linktr.ee@evil.com/rosasbakery",
      "https://user:pass@linktr.ee/rosasbakery",
      "https://linktr.ee:8443/rosasbakery",
      "https://beacons.ai/rosasbakery",
    ]) {
      expect(parseLinktreeUsername(input)).toBeNull();
    }
  });

  test("rejects IP literals and non-web schemes", () => {
    for (const input of [
      "http://127.0.0.1/rosasbakery",
      "https://[::1]/rosasbakery",
      "http://169.254.169.254/latest",
      "ftp://linktr.ee/rosasbakery",
      "javascript:alert(1)",
    ]) {
      expect(parseLinktreeUsername(input)).toBeNull();
    }
  });

  test("rejects anything but a single username path", () => {
    expect(parseLinktreeUsername("https://linktr.ee/")).toBeNull();
    expect(parseLinktreeUsername("https://linktr.ee/s/abc/def")).toBeNull();
    expect(parseLinktreeUsername("https://linktr.ee/rosas%2F..%2Fadmin")).toBeNull();
    expect(parseLinktreeUsername("not a url")).toBeNull();
  });
});

describe("parseLinktreePage", () => {
  const page = parseLinktreePage(fixture);

  test("reads the profile", () => {
    expect(page.username).toBe("rosasbakery");
    expect(page.title).toBe("Rosa's Bakery");
    expect(page.description).toBe("Fresh bread daily in Portland.");
    expect(page.avatarUrl).toBe(
      "https://ugc.production.linktr.ee/00000000-0000-4000-8000-000000000001_avatar.jpeg",
    );
    expect(page.socialsFirst).toBe(true);
  });

  test("imports web link buttons in page order, with group items after their header", () => {
    expect(page.links).toEqual([
      { label: "Book a table", url: "https://rosasbakery.example/book" },
      { label: "Our menu", url: "https://rosasbakery.example/menu?ref=bio" },
      { label: "Delivery", url: "http://order.example/rosas/delivery" },
      { label: "Pickup", url: "https://order.example/rosas/pickup" },
      {
        label: "reviews.example",
        url: "https://reviews.example/rosas-bakery?utm_source=newsletter",
      },
    ]);
  });

  test("drops the UTM tags Linktree adds but keeps the user's own", () => {
    expect(page.links[1]!.url).toBe("https://rosasbakery.example/menu?ref=bio");
    expect(page.links[4]!.url).toBe("https://reviews.example/rosas-bakery?utm_source=newsletter");
  });

  test("skips headers, embeds, shop items, locked items and non-web links", () => {
    // The group header, video, gift card, members-only, age-gated and tel: items.
    expect(page.skipped).toBe(6);
  });

  test("maps social icons to our platforms and drops ones without a web or mail link", () => {
    expect(page.socials).toEqual([
      { platform: "instagram", url: "https://instagram.com/rosasbakery" },
      { platform: "twitter", url: "https://x.com/rosasbakery" },
      { platform: "website", url: "https://open.spotify.com/user/rosasbakery" },
      { platform: "email", url: "mailto:hello@rosasbakery.example" },
    ]);
  });

  test("fails with the readable message when the page data is missing or malformed", () => {
    expect(() => parseLinktreePage("<html><body>Hi</body></html>")).toThrow(
      LINKTREE_ERRORS.unreadable,
    );
    expect(() =>
      parseLinktreePage('<script id="__NEXT_DATA__" type="application/json">{not json</script>'),
    ).toThrow(LINKTREE_ERRORS.unreadable);
    expect(() =>
      parseLinktreePage(
        '<script id="__NEXT_DATA__" type="application/json">{"props":{"pageProps":{}}}</script>',
      ),
    ).toThrow(LINKTREE_ERRORS.unreadable);
  });
});

describe("splitByLinkLimit", () => {
  const links = Array.from({ length: 5 }, (_, i) => ({
    label: `Link ${i + 1}`,
    url: `https://example.com/${i + 1}`,
  }));

  test("keeps the first links up to the limit and lists the rest", () => {
    const { links: kept, overLimit } = splitByLinkLimit(links, 3);
    expect(kept.map((l) => l.label)).toEqual(["Link 1", "Link 2", "Link 3"]);
    expect(overLimit.map((l) => l.label)).toEqual(["Link 4", "Link 5"]);
  });

  test("keeps everything without a limit or under it", () => {
    expect(splitByLinkLimit(links, undefined)).toEqual({ links, overLimit: [] });
    expect(splitByLinkLimit(links, 10)).toEqual({ links, overLimit: [] });
  });
});

describe("fetchLinktreePage", () => {
  test("fetches only the rebuilt linktr.ee URL, without following redirects", async () => {
    const { fetcher, calls } = stubFetch(() => new Response(fixture, { status: 200 }));
    const page = await fetchLinktreePage("rosasbakery", fetcher);
    expect(page.links).toHaveLength(5);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.url).toBe("https://linktr.ee/rosasbakery");
    expect(calls[0]!.init.redirect).toBe("manual");
    expect(calls[0]!.init.signal).toBeDefined();
  });

  test("refuses usernames that could change the request URL", async () => {
    const { fetcher, calls } = stubFetch(() => new Response(fixture));
    await expect(fetchLinktreePage("../evil", fetcher)).rejects.toThrow(LINKTREE_ERRORS.invalidUrl);
    expect(calls).toHaveLength(0);
  });

  test("treats a redirect as unreadable", async () => {
    const { fetcher } = stubFetch(
      () => new Response(null, { status: 302, headers: { location: "https://evil.com/" } }),
    );
    await expect(fetchLinktreePage("rosasbakery", fetcher)).rejects.toThrow(
      LINKTREE_ERRORS.unreadable,
    );
  });

  test("reports a missing profile", async () => {
    const { fetcher } = stubFetch(() => new Response("", { status: 406 }));
    await expect(fetchLinktreePage("nobody", fetcher)).rejects.toThrow(LINKTREE_ERRORS.notFound);
  });

  test("refuses pages over 1 MB", async () => {
    const { fetcher } = stubFetch(
      () => new Response(fixture + " ".repeat(1_000_001), { status: 200 }),
    );
    await expect(fetchLinktreePage("rosasbakery", fetcher)).rejects.toThrow(
      LINKTREE_ERRORS.unreadable,
    );
  });

  test("reports a network failure or timeout as unreadable", async () => {
    const fetcher = () => Promise.reject(new DOMException("timed out", "TimeoutError"));
    await expect(fetchLinktreePage("rosasbakery", fetcher)).rejects.toThrow(
      LINKTREE_ERRORS.unreadable,
    );
  });
});

describe("fetchLinktreeAvatar", () => {
  const avatarUrl = "https://ugc.production.linktr.ee/abc_avatar.png";
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47]);

  test("only accepts Linktree's own https image hosts", () => {
    expect(isLinktreeImageUrl(avatarUrl)).toBe(true);
    expect(isLinktreeImageUrl("https://linktr.ee.evil.com/a.png")).toBe(false);
    expect(isLinktreeImageUrl("http://ugc.production.linktr.ee/a.png")).toBe(false);
    expect(isLinktreeImageUrl("https://169.254.169.254/a.png")).toBe(false);
  });

  test("returns the image as a data URL", async () => {
    const { fetcher, calls } = stubFetch(
      () => new Response(png, { status: 200, headers: { "content-type": "image/png" } }),
    );
    expect(await fetchLinktreeAvatar(avatarUrl, fetcher)).toBe("data:image/png;base64,iVBORw==");
    expect(calls[0]!.init.redirect).toBe("manual");
  });

  test("never fetches another host", async () => {
    const { fetcher, calls } = stubFetch(() => new Response(png));
    expect(await fetchLinktreeAvatar("https://evil.com/a.png", fetcher)).toBeNull();
    expect(calls).toHaveLength(0);
  });

  test("skips non-images, redirects and failures", async () => {
    const html = stubFetch(
      () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }),
    );
    expect(await fetchLinktreeAvatar(avatarUrl, html.fetcher)).toBeNull();
    const redirect = stubFetch(
      () => new Response(null, { status: 301, headers: { location: "https://evil.com/a.png" } }),
    );
    expect(await fetchLinktreeAvatar(avatarUrl, redirect.fetcher)).toBeNull();
    expect(await fetchLinktreeAvatar(avatarUrl, () => Promise.reject(new Error("x")))).toBeNull();
  });
});
