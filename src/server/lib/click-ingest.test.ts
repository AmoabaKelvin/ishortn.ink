import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { stubCloudflareContext } from "../../../test/cloudflare-context";
import { ingestClickBatch } from "./click-ingest";

import type { LinkClickEvent } from "@/lib/core/analytics/click-event";

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("ingestClickBatch (MySQL)", () => {
  const OWNER = "click_ingest_test_owner";
  let linkId = 0;
  // Milestone checks run through runBackgroundTask after the batch commits.
  let restoreCloudflareContext: () => void;

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    restoreCloudflareContext = stubCloudflareContext();
  });

  async function cleanup() {
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(eq(schema.link.userId, OWNER));
    const ids = links.map((row) => row.id);
    if (ids.length) {
      await db.delete(schema.linkVisit).where(inArray(schema.linkVisit.linkId, ids));
      await db.delete(schema.uniqueLinkVisit).where(inArray(schema.uniqueLinkVisit.linkId, ids));
      await db.delete(schema.linkMilestone).where(inArray(schema.linkMilestone.linkId, ids));
    }
    await db.delete(schema.link).where(eq(schema.link.userId, OWNER));
    await db.delete(schema.user).where(eq(schema.user.id, OWNER));
  }

  beforeEach(async () => {
    await cleanup();
    await db.insert(schema.user).values({ id: OWNER, monthlyEventCount: 0 });
    const [result] = await db.insert(schema.link).values({
      url: "https://example.com",
      alias: "click-ingest-test",
      domain: "ishortn.ink",
      userId: OWNER,
      disableLinkAfterClicks: 100,
    });
    linkId = result.insertId;
  });

  afterAll(async () => {
    await cleanup();
    restoreCloudflareContext();
  });

  const click = (overrides: Partial<LinkClickEvent>): LinkClickEvent => ({
    kind: "link",
    id: crypto.randomUUID(),
    linkId,
    ownerId: OWNER,
    matchedGeoRuleId: null,
    countsTowardLimit: true,
    ipHash: crypto.randomUUID().replaceAll("-", "").padEnd(64, "0"),
    device: "Mobile",
    browser: "Chrome WebView",
    os: "Android",
    model: "Pixel 7",
    referer: "workers.dev",
    country: "Ghana",
    city: "Accra",
    continent: "Africa",
    occurredAt: new Date().toISOString(),
    ...overrides,
  });

  test("labels automated clicks and charges quota and click limits for every click", async () => {
    const browser = click({
      userAgent:
        "Mozilla/5.0 (Linux; Android 13; Pixel 7 Build/TQ3A.230901.001; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/118.0.5993.111 Mobile Safari/537.36",
    });
    const curl = click({
      userAgent: "curl/8.4.0",
      browser: "Unknown",
      os: "Unknown",
      device: "Desktop",
      model: "Unknown",
      referer: "direct",
    });
    // Queued before the user agent was part of the message.
    const legacy = click({});
    await ingestClickBatch([browser, curl, legacy]);

    const rows = await db
      .select({ visitId: schema.linkVisit.visitId, automated: schema.linkVisit.automated })
      .from(schema.linkVisit)
      .where(eq(schema.linkVisit.linkId, linkId));
    const automatedById = new Map(rows.map((row) => [row.visitId, row.automated]));
    expect(automatedById.get(browser.id)).toBe(false);
    expect(automatedById.get(curl.id)).toBe(true);
    expect(automatedById.get(legacy.id)).toBe(false);

    const [owner] = await db
      .select({ count: schema.user.monthlyEventCount })
      .from(schema.user)
      .where(eq(schema.user.id, OWNER));
    expect(owner?.count).toBe(3);
    const [limited] = await db
      .select({ count: schema.link.clickLimitCount })
      .from(schema.link)
      .where(eq(schema.link.id, linkId));
    expect(limited?.count).toBe(3);
  });
});
