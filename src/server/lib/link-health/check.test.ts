import { describe, expect, test } from "bun:test";

import { describeLinkHealth } from "@/lib/link-health";

import {
  checkDestination,
  classifyFetchError,
  classifyStatus,
  createCheckResolver,
  DnsLookupFailed,
  LINK_CHECK_CONFIRM_USER_AGENT,
  LINK_CHECK_USER_AGENT,
  type OwnLink,
  type OwnLinks,
} from "./check";

const PUBLIC_IP = "93.184.216.34";
const resolve = async (hostname: string) => (hostname === "gone.invalid" ? [] : [PUBLIC_IP]);

type Route = (init: RequestInit) => Response | Promise<Response>;

function fakeFetch(routes: Record<string, Route>) {
  const calls: Array<{ url: string; method: string; userAgent: string | null }> = [];
  // SAFETY: the fake takes the (url, init) calls checkDestination makes; nothing else calls it.
  const impl = (async (input: string | URL | Request, init: RequestInit = {}) => {
    const url = String(input);
    calls.push({
      url,
      method: init.method ?? "GET",
      userAgent: new Headers(init.headers).get("user-agent"),
    });
    const route = routes[url];
    if (!route) throw new Error(`unexpected fetch ${url}`);
    return route(init);
  }) as typeof fetch;
  return { impl, calls };
}

const status = (code: number, headers?: Record<string, string>) => () =>
  new Response(null, { status: code, headers });

describe("checkDestination", () => {
  test("200 is ok, with a HEAD request and the iShortn user agent", async () => {
    const { impl, calls } = fakeFetch({ "https://ok.test/": status(200) });
    expect(await checkDestination("https://ok.test/", { fetch: impl, resolve })).toEqual({
      kind: "ok",
      status: 200,
    });
    expect(calls).toEqual([
      { url: "https://ok.test/", method: "HEAD", userAgent: LINK_CHECK_USER_AGENT },
    ]);
  });

  test("404, 410 and 5xx are failures, 5xx only after a confirming GET", async () => {
    for (const code of [404, 410, 500, 503]) {
      const { impl } = fakeFetch({ "https://x.test/": status(code) });
      expect(await checkDestination("https://x.test/", { fetch: impl, resolve })).toEqual({
        kind: "failure",
        status: code,
        error: null,
      });
    }
  });

  test("401, 403, 429 and bot challenges are inconclusive", async () => {
    for (const route of [status(401), status(403), status(429)]) {
      const { impl } = fakeFetch({ "https://x.test/": route });
      expect(await checkDestination("https://x.test/", { fetch: impl, resolve })).toEqual({
        kind: "inconclusive",
      });
    }
    const { impl } = fakeFetch({ "https://x.test/": status(503, { "cf-mitigated": "challenge" }) });
    expect((await checkDestination("https://x.test/", { fetch: impl, resolve })).kind).toBe(
      "inconclusive",
    );
  });

  test("falls back to GET when HEAD is refused", async () => {
    const { impl, calls } = fakeFetch({
      "https://x.test/": (init) =>
        new Response(null, { status: init.method === "HEAD" ? 405 : 200 }),
    });
    expect(await checkDestination("https://x.test/", { fetch: impl, resolve })).toEqual({
      kind: "ok",
      status: 200,
    });
    expect(calls.map((call) => call.method)).toEqual(["HEAD", "GET"]);
  });

  test("follows redirects and judges the final page", async () => {
    const { impl } = fakeFetch({
      "http://x.test/a": status(301, { location: "https://x.test/b" }),
      "https://x.test/b": status(302, { location: "/c" }),
      "https://x.test/c": status(404),
    });
    expect(await checkDestination("http://x.test/a", { fetch: impl, resolve })).toEqual({
      kind: "failure",
      status: 404,
      error: null,
    });
  });

  test("more than 5 redirects is a failure", async () => {
    const { impl, calls } = fakeFetch({
      "https://x.test/loop": status(302, { location: "https://x.test/loop" }),
    });
    expect(await checkDestination("https://x.test/loop", { fetch: impl, resolve })).toEqual({
      kind: "failure",
      status: null,
      error: "too_many_redirects",
    });
    expect(calls).toHaveLength(6);
  });

  test("an unresolvable host is a DNS failure, without a fetch", async () => {
    const { impl, calls } = fakeFetch({});
    expect(await checkDestination("https://gone.invalid/", { fetch: impl, resolve })).toEqual({
      kind: "failure",
      status: null,
      error: "dns_failure",
    });
    expect(calls).toHaveLength(0);
  });

  test("a failed DNS lookup is inconclusive, without a fetch", async () => {
    const { impl, calls } = fakeFetch({});
    const failing = async () => {
      throw new DnsLookupFailed("lookup failed");
    };
    expect(await checkDestination("https://x.test/", { fetch: impl, resolve: failing })).toEqual({
      kind: "inconclusive",
    });
    expect(calls).toHaveLength(0);
  });

  test("private addresses are never fetched", async () => {
    const { impl, calls } = fakeFetch({});
    const check = await checkDestination("http://127.0.0.1/admin", { fetch: impl, resolve });
    expect(check).toEqual({ kind: "inconclusive" });
    expect(calls).toHaveLength(0);
  });

  const hang: Route = (init) =>
    new Promise((_, reject) =>
      init.signal?.addEventListener("abort", () => reject(init.signal?.reason)),
    );
  const refuse: Route = () => {
    throw new TypeError("fetch failed", {
      cause: Object.assign(new Error("connect failed"), { code: "ECONNREFUSED" }),
    });
  };
  /** The first answer for the iShortn user agent, the second for the confirming request. */
  const byAgent =
    (first: Route, confirm: Route): Route =>
    (init) =>
      new Headers(init.headers).get("user-agent") === LINK_CHECK_CONFIRM_USER_AGENT
        ? confirm(init)
        : first(init);
  const fast = { timeoutMs: 20, confirmTimeoutMs: 20 };

  test("a timeout alone is not a failure: it is retried as a browser-like GET", async () => {
    const recovered = fakeFetch({ "https://slow.test/": byAgent(hang, status(200)) });
    expect(
      await checkDestination("https://slow.test/", { fetch: recovered.impl, resolve, ...fast }),
    ).toEqual({ kind: "ok", status: 200 });
    expect(recovered.calls.map(({ method, userAgent }) => [method, userAgent])).toEqual([
      ["HEAD", LINK_CHECK_USER_AGENT],
      ["GET", LINK_CHECK_CONFIRM_USER_AGENT],
    ]);

    const walled = fakeFetch({ "https://slow.test/": byAgent(hang, status(403)) });
    expect(
      await checkDestination("https://slow.test/", { fetch: walled.impl, resolve, ...fast }),
    ).toEqual({ kind: "inconclusive" });
  });

  test("a timeout the confirming GET repeats is a failure", async () => {
    const { impl, calls } = fakeFetch({ "https://slow.test/": hang });
    expect(await checkDestination("https://slow.test/", { fetch: impl, resolve, ...fast })).toEqual(
      { kind: "failure", status: null, error: "timeout" },
    );
    expect(calls).toHaveLength(2);
  });

  test("connection errors and 5xx are confirmed the same way", async () => {
    const reset = fakeFetch({ "https://down.test/": byAgent(refuse, status(200)) });
    expect(await checkDestination("https://down.test/", { fetch: reset.impl, resolve })).toEqual({
      kind: "ok",
      status: 200,
    });

    const refused = fakeFetch({ "https://down.test/": refuse });
    expect(await checkDestination("https://down.test/", { fetch: refused.impl, resolve })).toEqual({
      kind: "failure",
      status: null,
      error: "connection_failed",
    });

    const flaky = fakeFetch({ "https://x.test/": byAgent(status(502), status(200)) });
    expect(await checkDestination("https://x.test/", { fetch: flaky.impl, resolve })).toEqual({
      kind: "ok",
      status: 200,
    });
  });

  test("a 404 is a failure without a retry", async () => {
    const { impl, calls } = fakeFetch({ "https://x.test/": status(404) });
    expect(await checkDestination("https://x.test/", { fetch: impl, resolve })).toEqual({
      kind: "failure",
      status: 404,
      error: null,
    });
    expect(calls).toHaveLength(1);
  });
});

describe("checkDestination on our own domains", () => {
  const live: OwnLink = {
    url: "https://shop.test/menu",
    blocked: false,
    disabled: false,
    disableLinkAfterDate: null,
  };
  function ownLinks(links: Record<string, OwnLink>, customDomains = ["go.brand.test"]) {
    const lookups: string[] = [];
    const deps: OwnLinks = {
      isCustomDomain: async (hostname) => customDomains.includes(hostname),
      find: async (domain, alias) => {
        lookups.push(`${domain}/${alias}`);
        return links[`${domain}/${alias}`] ?? null;
      },
    };
    return { deps, lookups };
  }

  test("a platform short link is resolved in the database and its destination checked", async () => {
    const { impl, calls } = fakeFetch({ "https://shop.test/menu": status(200) });
    const own = ownLinks({ "ishortn.ink/menu": live });
    expect(
      await checkDestination("https://ishortn.ink/Menu", {
        fetch: impl,
        resolve,
        ownLinks: own.deps,
      }),
    ).toEqual({ kind: "ok", status: 200 });
    expect(own.lookups).toEqual(["ishortn.ink/menu"]);
    expect(calls.map((call) => call.url)).toEqual(["https://shop.test/menu"]);
  });

  test("a custom-domain short link reached by a redirect is never fetched", async () => {
    const { impl, calls } = fakeFetch({
      "https://x.test/go": status(301, { location: "https://www.go.brand.test/promo" }),
      "https://shop.test/menu": status(404),
    });
    const own = ownLinks({ "go.brand.test/promo": live });
    expect(
      await checkDestination("https://x.test/go", { fetch: impl, resolve, ownLinks: own.deps }),
    ).toEqual({ kind: "failure", status: 404, error: null });
    expect(calls.map((call) => call.url)).toEqual(["https://x.test/go", "https://shop.test/menu"]);
  });

  test("a chain of our own links is followed one level and never fetched", async () => {
    const { impl, calls } = fakeFetch({});
    const own = ownLinks({
      "isht.ink/a": { ...live, url: "https://go.brand.test/b" },
      "go.brand.test/b": { ...live, url: "https://isht.ink/a" },
    });
    expect(
      await checkDestination("https://isht.ink/a", { fetch: impl, resolve, ownLinks: own.deps }),
    ).toEqual({ kind: "ok", status: 307 });
    expect(own.lookups).toEqual(["isht.ink/a", "go.brand.test/b"]);
    expect(calls).toHaveLength(0);
  });

  test("missing, disabled and blocked targets", async () => {
    const own = ownLinks({
      "isht.app/off": { ...live, disabled: true },
      "isht.app/bad": { ...live, blocked: true },
    });
    const { impl, calls } = fakeFetch({});
    const check = (url: string) =>
      checkDestination(url, { fetch: impl, resolve, ownLinks: own.deps });
    expect(await check("https://isht.app/gone")).toEqual({
      kind: "failure",
      status: 404,
      error: null,
    });
    expect(await check("https://isht.app/off")).toEqual({
      kind: "failure",
      status: 410,
      error: null,
    });
    expect(await check("https://isht.app/bad")).toEqual({ kind: "inconclusive" });
    // App pages aren't short links, so they aren't judged.
    expect(await check("https://ishortn.ink/pricing")).toEqual({ kind: "inconclusive" });
    expect(calls).toHaveLength(0);
  });

  test("a failed database lookup is inconclusive", async () => {
    const { impl, calls } = fakeFetch({});
    const failing: OwnLinks = {
      isCustomDomain: async () => {
        throw new Error("db down");
      },
      find: async () => null,
    };
    expect(
      await checkDestination("https://brand.test/x", { fetch: impl, resolve, ownLinks: failing }),
    ).toEqual({ kind: "inconclusive" });
    expect(calls).toHaveLength(0);
  });
});

describe("classifyStatus", () => {
  // Response can't be built with a status outside 200-599, but servers send them.
  test("non-standard codes such as LinkedIn's 999 are inconclusive", () => {
    expect(classifyStatus(999, new Headers())).toEqual({ kind: "inconclusive" });
  });
});

describe("classifyFetchError", () => {
  test("recognises DNS and TLS errors", () => {
    expect(
      classifyFetchError(
        new TypeError("x", {
          cause: Object.assign(new Error("lookup failed"), { code: "ENOTFOUND" }),
        }),
      ),
    ).toBe("dns_failure");
    expect(
      classifyFetchError(new TypeError("x", { cause: new Error("certificate has expired") })),
    ).toBe("tls_error");
  });
});

describe("describeLinkHealth", () => {
  test("labels statuses and errors", () => {
    expect(describeLinkHealth(404, null)).toBe("404 Not Found");
    expect(describeLinkHealth(522, null)).toBe("522 Server error");
    expect(describeLinkHealth(null, "dns_failure")).toBe("DNS lookup failed");
    expect(describeLinkHealth(null, null)).toBe("Unreachable");
  });
});

describe("createCheckResolver", () => {
  const dnsError = (code: string) => Object.assign(new Error(`queryA ${code} x.test`), { code });
  type Lookup = (hostname: string) => Promise<string[]>;
  const found =
    (addresses: string[]): Lookup =>
    async () =>
      addresses;
  const fails =
    (code: string): Lookup =>
    async () => {
      throw dnsError(code);
    };
  const resolver = (resolve4: Lookup, resolve6: Lookup) =>
    createCheckResolver({ resolve4, resolve6 });

  test("returns the addresses any lookup found", async () => {
    expect(await resolver(found([PUBLIC_IP]), fails("ETIMEOUT"))("x.test")).toEqual([PUBLIC_IP]);
    expect(await resolver(fails("ENODATA"), found(["2606:2800::1"]))("x.test")).toEqual([
      "2606:2800::1",
    ]);
  });

  test("NXDOMAIN and no records mean the name has no address", async () => {
    expect(await resolver(fails("ENOTFOUND"), fails("ENOTFOUND"))("x.test")).toEqual([]);
    expect(await resolver(fails("ENODATA"), fails("ENOTFOUND"))("x.test")).toEqual([]);
    expect(await resolver(found([]), fails("ENODATA"))("x.test")).toEqual([]);
  });

  for (const code of ["ETIMEOUT", "ESERVFAIL", "ECONNREFUSED", "EBADRESP", "EBADQUERY"]) {
    test(`${code} from the resolver throws instead of reading as a missing name`, async () => {
      await expect(resolver(fails("ENOTFOUND"), fails(code))("x.test")).rejects.toBeInstanceOf(
        DnsLookupFailed,
      );
      await expect(resolver(fails(code), fails(code))("x.test")).rejects.toBeInstanceOf(
        DnsLookupFailed,
      );
    });
  }

  test("an error without a code throws", async () => {
    const lookup = async () => {
      throw new Error("network down");
    };
    await expect(
      createCheckResolver({ resolve4: lookup, resolve6: lookup })("x.test"),
    ).rejects.toThrow(DnsLookupFailed);
  });
});
