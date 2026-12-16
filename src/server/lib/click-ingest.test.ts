import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { getPlanCaps } from "@/lib/billing/plans";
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
    await db.delete(schema.heldVisit).where(eq(schema.heldVisit.ownerId, OWNER));
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, OWNER));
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

  const FREE_LIMIT = getPlanCaps("free").eventsLimit ?? 0;
  const PRO_LIMIT = getPlanCaps("pro").eventsLimit ?? 0;
  const setUsage = (monthlyEventCount: number) =>
    db
      .update(schema.user)
      .set({ monthlyEventCount, lastEventCountReset: new Date() })
      .where(eq(schema.user.id, OWNER));
  const ownerUsage = async () => {
    const [row] = await db
      .select({
        count: schema.user.monthlyEventCount,
        held: schema.user.heldEventCount,
        dropped: schema.user.droppedEventCount,
      })
      .from(schema.user)
      .where(eq(schema.user.id, OWNER));
    return row;
  };
  const visitIds = async () =>
    (
      await db
        .select({ id: schema.linkVisit.visitId })
        .from(schema.linkVisit)
        .where(eq(schema.linkVisit.linkId, linkId))
    ).map((row) => row.id);
  const held = () => db.select().from(schema.heldVisit).where(eq(schema.heldVisit.ownerId, OWNER));

  test("holds a capped Free owner's visits instead of recording or dropping them", async () => {
    await setUsage(FREE_LIMIT - 1);
    const t0 = Date.now();
    const at = (s: number) => new Date(t0 - 60_000 + s * 1000).toISOString();
    const first = click({ occurredAt: at(0) });
    const later = [
      click({ occurredAt: at(2) }),
      click({ occurredAt: at(1), userAgent: "curl/8.4.0", browser: "Unknown", os: "Unknown" }),
    ];
    await ingestClickBatch([...later, first]);

    expect(await visitIds()).toEqual([first.id]);
    const rows = await held();
    expect(rows.map((row) => row.visitId).toSorted()).toEqual(later.map((e) => e.id).toSorted());
    const curl = rows.find((row) => row.visitId === later[1]!.id);
    expect(curl).toMatchObject({
      kind: "link",
      linkId,
      bioPageId: null,
      referer: "workers.dev",
      automated: true,
      verifiedAt: null,
    });
    expect(curl?.createdAt.getTime()).toBe(new Date(at(1)).setMilliseconds(0));
    expect(await ownerUsage()).toEqual({ count: FREE_LIMIT, held: 2, dropped: 0 });
    // Per-link click limits still count every visit.
    const [limited] = await db
      .select({ count: schema.link.clickLimitCount })
      .from(schema.link)
      .where(eq(schema.link.id, linkId));
    expect(limited?.count).toBe(3);

    // A redelivered batch adds nothing.
    await ingestClickBatch([...later, first]);
    expect(await held()).toHaveLength(2);
    expect(await ownerUsage()).toEqual({ count: FREE_LIMIT, held: 2, dropped: 0 });
  });

  test("a verify event for a held visit sets its verifiedAt", async () => {
    await setUsage(FREE_LIMIT);
    const visit = click({});
    await ingestClickBatch([visit]);
    const verifiedAt = new Date(Date.now() - 5000);
    verifiedAt.setMilliseconds(0);
    await ingestClickBatch([
      { kind: "verify", visitId: visit.id, verifiedAt: verifiedAt.toISOString() },
    ]);
    const [row] = await held();
    expect(row?.verifiedAt?.getTime()).toBe(verifiedAt.getTime());
  });

  test("a capped Pro owner's visits are still dropped", async () => {
    await db.insert(schema.subscription).values({
      userId: OWNER,
      plan: "pro",
      status: "active",
    });
    await setUsage(PRO_LIMIT);
    await ingestClickBatch([click({}), click({})]);

    expect(await visitIds()).toEqual([]);
    expect(await held()).toEqual([]);
    expect(await ownerUsage()).toEqual({ count: PRO_LIMIT, held: 0, dropped: 2 });
  });
});
