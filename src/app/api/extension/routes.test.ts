import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";
import crypto from "node:crypto";

import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";

import { env } from "@/env.mjs";
import { API_RATE_LIMITS } from "@/lib/billing/plans";
import { ACCOUNT_RESTRICTED_MESSAGE } from "@/lib/constants/moderation";
import { EXTENSION_UPGRADE_URL } from "@/lib/extension/connect";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";
import * as posthogServer from "@/server/lib/analytics/posthog-server";
import { monthlyLinkLimitMessage } from "@/server/lib/user-plan";

import { GET as v1ListLinks, POST as v1CreateLink } from "../v1/links/route";
import { GET as listLinks, OPTIONS as linksPreflight, POST as createLink } from "./links/route";
import { GET as getMe, OPTIONS as mePreflight } from "./me/route";
import { DELETE as signOut, OPTIONS as sessionPreflight } from "./session/route";

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("/api/extension (MySQL)", () => {
  const USER_ID = "extension_routes_test";
  const EXTENSION_TOKEN = "extension-routes-test-token";
  const API_KEY = "extension-routes-test-api-key";
  // localhost is refused by the metadata scraper, so the URL safety check fails open offline.
  const TARGET_URL = "http://localhost/extension-test";

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  const hash = (value: string) => crypto.createHash("sha256").update(value).digest("hex");

  async function cleanup() {
    await db.delete(schema.link).where(eq(schema.link.userId, USER_ID));
    await db.delete(schema.customDomain).where(eq(schema.customDomain.userId, USER_ID));
    await db.delete(schema.token).where(eq(schema.token.userId, USER_ID));
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  }

  async function reset(values: Partial<typeof schema.user.$inferInsert> = {}) {
    await cleanup();
    await db.insert(schema.user).values({
      id: USER_ID,
      email: "extension@example.com",
      monthlyLinkCount: 0,
      lastLinkCountReset: new Date(),
      planCheckedAt: new Date(),
      ...values,
    });
    await db.insert(schema.token).values([
      {
        userId: USER_ID,
        token: hash(EXTENSION_TOKEN),
        kind: "extension",
        label: "Chrome on macOS",
      },
      { userId: USER_ID, token: hash(API_KEY), kind: "api" },
    ]);
  }

  function extensionRequest(path: string, init: RequestInit = {}, bearer = EXTENSION_TOKEN) {
    return new NextRequest(`http://localhost/api/extension${path}`, {
      ...init,
      headers: { authorization: `Bearer ${bearer}`, "content-type": "application/json" },
    });
  }

  function shorten(body: { url?: string; alias?: string } = {}, bearer = EXTENSION_TOKEN) {
    return createLink(
      extensionRequest(
        "/links",
        { method: "POST", body: JSON.stringify({ url: TARGET_URL, ...body }) },
        bearer,
      ),
    );
  }

  // Stands in for the PostHog client, so no test sends an event even with a real key in the env.
  let captureSpy: ReturnType<typeof spyOn<typeof posthogServer, "captureServerEvent">>;

  beforeEach(() => {
    captureSpy = spyOn(posthogServer, "captureServerEvent").mockImplementation(() => {});
    return reset();
  });
  afterEach(() => captureSpy.mockRestore());
  afterAll(cleanup);

  test("creates a link on the free plan and counts it", async () => {
    const response = await shorten({ alias: "ext-route-test" });
    expect(response.status).toBe(201);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    const body = await response.json();
    expect(body).toMatchObject({ alias: "ext-route-test", url: TARGET_URL });
    expect(body.shortUrl).toBe(`https://${body.domain}/ext-route-test`);

    const user = await db.query.user.findFirst({ where: eq(schema.user.id, USER_ID) });
    expect(user?.monthlyLinkCount).toBe(1);
  });

  test("reports the create steps in Server-Timing and exposes the header", async () => {
    const response = await shorten();
    expect(response.status).toBe(201);
    const names = response.headers
      .get("server-timing")
      ?.split(", ")
      .map((metric) => metric.split(";")[0]);
    expect(names).toEqual(
      expect.arrayContaining(["auth", "domain", "alias", "safety", "db", "total"]),
    );
    expect(response.headers.get("access-control-expose-headers")).toBe("Server-Timing");
    expect(response.headers.get("timing-allow-origin")).toBe("*");
  });

  test("answers the free monthly limit with 403 and the upgrade URL", async () => {
    await reset({ monthlyLinkCount: 29 });
    expect((await shorten()).status).toBe(201);

    const response = await shorten();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({
      error: monthlyLinkLimitMessage("free", 30),
      upgradeUrl: EXTENSION_UPGRADE_URL,
    });
    expect(response.headers.get("server-timing")).toMatch(/^auth;dur=\d+, domain;dur=\d+, /);
    expect(response.headers.get("server-timing")).toContain("db;dur=");
    expect(captureSpy).toHaveBeenLastCalledWith(
      { id: USER_ID, email: "extension@example.com" },
      "extension_limit_hit",
      { plan: "free", limit_key: "monthly_links" },
    );
  });

  test("marks a refused create from an internal account as internal in PostHog", async () => {
    await reset({ email: "qa@euploading.com", monthlyLinkCount: 30 });
    captureSpy.mockRestore();
    const { NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_POSTHOG_HOST } = env;
    Object.assign(env, {
      NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
      NEXT_PUBLIC_POSTHOG_HOST: "https://posthog.invalid",
    });
    const realFetch = globalThis.fetch;
    const isPostHog = (input: Parameters<typeof fetch>[0]) =>
      String(input instanceof Request ? input.url : input).includes("posthog.invalid");
    const fetchSpy = spyOn(globalThis, "fetch").mockImplementation((input, init) =>
      isPostHog(input) ? Promise.resolve(new Response(null)) : realFetch(input, init),
    );
    try {
      expect((await shorten()).status).toBe(403);
      const posthogCalls = fetchSpy.mock.calls.filter(([input]) => isPostHog(input));
      expect(posthogCalls).toHaveLength(1);
      expect(JSON.parse(String(posthogCalls[0]?.[1]?.body)).properties).toMatchObject({
        internal: true,
        $set: { internal: true },
      });
    } finally {
      fetchSpy.mockRestore();
      Object.assign(env, { NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_POSTHOG_HOST });
    }
  });

  test("refuses API keys", async () => {
    const response = await shorten({}, API_KEY);
    expect(response.status).toBe(401);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
    expect((await getMe(extensionRequest("/me", {}, API_KEY))).status).toBe(401);
  });

  test("extension tokens are refused by /api/v1", async () => {
    const created = await v1CreateLink(
      new Request("http://localhost/api/v1/links", {
        method: "POST",
        headers: { "x-api-key": EXTENSION_TOKEN, "content-type": "application/json" },
        body: JSON.stringify({ url: TARGET_URL }),
      }),
    );
    expect(created.status).toBe(401);
    const listed = await v1ListLinks(
      new NextRequest("http://localhost/api/v1/links", {
        headers: { "x-api-key": EXTENSION_TOKEN },
      }),
    );
    expect(listed.status).toBe(401);
  });

  test("ignores cookies and requests without a bearer token", async () => {
    const response = await createLink(
      new Request("http://localhost/api/extension/links", {
        method: "POST",
        headers: { cookie: "__session=abc", "content-type": "application/json" },
        body: JSON.stringify({ url: TARGET_URL }),
      }),
    );
    expect(response.status).toBe(401);
  });

  test("refuses banned and deleted accounts and unknown tokens with 401", async () => {
    await reset({ banned: true });
    expect((await shorten()).status).toBe(401);
    await reset({ deletedAt: new Date() });
    expect((await getMe(extensionRequest("/me"))).status).toBe(401);
    await reset();
    const unknown = await getMe(extensionRequest("/me", {}, "not-a-token"));
    expect(unknown.status).toBe(401);
    expect(unknown.headers.get("x-ratelimit-limit")).toBeNull();
  });

  test("counts each request against the plan's rate limit in the headers", async () => {
    const first = await getMe(extensionRequest("/me"));
    const second = await getMe(extensionRequest("/me"));
    expect(second.status).toBe(200);
    // The minute window is closest to its limit, so it is the one reported.
    expect(second.headers.get("x-ratelimit-limit")).toBe(String(API_RATE_LIMITS.free.perMinute));
    expect(Number(second.headers.get("x-ratelimit-remaining"))).toBe(
      Number(first.headers.get("x-ratelimit-remaining")) - 1,
    );
    expect(Number(second.headers.get("x-ratelimit-reset")) % 60).toBe(0);
    expect(second.headers.get("access-control-allow-origin")).toBe("*");
  });

  test("refuses link creation from a restricted account with 403", async () => {
    await reset({ restrictedAt: new Date() });
    const response = await shorten();
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: ACCOUNT_RESTRICTED_MESSAGE });
  });

  test("passes the server's message on for an invalid destination", async () => {
    const response = await shorten({ url: "not a url" });
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBeString();
  });

  test("returns the account, usage and domains from /me", async () => {
    await reset({ monthlyLinkCount: 12 });
    const response = await getMe(extensionRequest("/me"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({
      email: "extension@example.com",
      plan: "free",
      linksUsedThisMonth: 12,
      linksLimit: 30,
      upgradeUrl: EXTENSION_UPGRADE_URL,
    });
    expect(body.domains.filter((d: { isDefault: boolean }) => d.isDefault)).toHaveLength(1);
  });

  test("lists the newest links", async () => {
    await shorten({ alias: "ext-recent-one" });
    await shorten({ alias: "ext-recent-two" });
    const response = await listLinks(extensionRequest("/links?limit=1"));
    expect(response.status).toBe(200);
    const { links } = await response.json();
    expect(links).toHaveLength(1);
    expect(links[0].url).toBe(TARGET_URL);
  });

  test("lists links on active personal custom domains but not on inactive ones", async () => {
    await db.insert(schema.customDomain).values([
      { userId: USER_ID, domain: "go.extension-active.test", status: "active" },
      { userId: USER_ID, domain: "go.extension-lapsed.test", status: "invalid" },
    ]);
    await db.insert(schema.link).values([
      { userId: USER_ID, url: TARGET_URL, alias: "ext-platform", domain: "ishortn.ink" },
      { userId: USER_ID, url: TARGET_URL, alias: "ext-active", domain: "go.extension-active.test" },
      { userId: USER_ID, url: TARGET_URL, alias: "ext-lapsed", domain: "go.extension-lapsed.test" },
    ]);
    const response = await listLinks(extensionRequest("/links?limit=20"));
    expect(response.status).toBe(200);
    const { links } = await response.json();
    expect(links.map((l: { shortUrl: string }) => l.shortUrl).sort()).toEqual([
      "https://go.extension-active.test/ext-active",
      "https://ishortn.ink/ext-platform",
    ]);
  });

  test("sign out deletes the calling token only", async () => {
    const response = await signOut(extensionRequest("/session", { method: "DELETE" }));
    expect(response.status).toBe(204);
    const tokens = await db.select().from(schema.token).where(eq(schema.token.userId, USER_ID));
    expect(tokens.map((t) => t.kind)).toEqual(["api"]);
    expect((await getMe(extensionRequest("/me"))).status).toBe(401);
  });
});

describe("CORS preflight", () => {
  for (const [path, preflight] of [
    ["/links", linksPreflight],
    ["/me", mePreflight],
    ["/session", sessionPreflight],
  ] as const) {
    test(`${path} answers OPTIONS with 204 and the CORS headers`, () => {
      const response = preflight();
      expect(response.status).toBe(204);
      expect(response.headers.get("access-control-allow-origin")).toBe("*");
      expect(response.headers.get("access-control-allow-headers")).toBe(
        "Authorization, Content-Type",
      );
      expect(response.headers.get("access-control-allow-methods")).toBe(
        "GET, POST, DELETE, OPTIONS",
      );
    });
  }
});
