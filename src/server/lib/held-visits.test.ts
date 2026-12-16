import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray, or } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { heldClicksFor, releaseAllHeldVisits, releaseHeldVisits } from "./held-visits";

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("releaseHeldVisits (MySQL)", () => {
  const OWNER = "held_visits_test_owner";
  let linkId = 0;
  let teamLinkId = 0;
  let bioPageId = 0;

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(eq(schema.link.userId, OWNER));
    const linkIds = links.map((row) => row.id);
    if (linkIds.length) {
      await db.delete(schema.linkVisit).where(inArray(schema.linkVisit.linkId, linkIds));
      await db
        .delete(schema.uniqueLinkVisit)
        .where(inArray(schema.uniqueLinkVisit.linkId, linkIds));
    }
    const pages = await db
      .select({ id: schema.bioPage.id })
      .from(schema.bioPage)
      .where(eq(schema.bioPage.userId, OWNER));
    const pageIds = pages.map((row) => row.id);
    if (pageIds.length) {
      await db.delete(schema.bioPageView).where(inArray(schema.bioPageView.bioPageId, pageIds));
      await db
        .delete(schema.uniqueBioPageView)
        .where(inArray(schema.uniqueBioPageView.bioPageId, pageIds));
    }
    await db.delete(schema.heldVisit).where(eq(schema.heldVisit.ownerId, OWNER));
    await db.delete(schema.bioPage).where(eq(schema.bioPage.userId, OWNER));
    await db.delete(schema.link).where(eq(schema.link.userId, OWNER));
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, OWNER));
    await db.delete(schema.user).where(eq(schema.user.id, OWNER));
  }

  beforeEach(async () => {
    await cleanup();
    await db.insert(schema.user).values({ id: OWNER, monthlyEventCount: 1000, heldEventCount: 5 });
    const [personal] = await db.insert(schema.link).values({
      url: "https://example.com",
      alias: "held-visits-test",
      domain: "ishortn.ink",
      userId: OWNER,
    });
    linkId = personal.insertId;
    const [team] = await db.insert(schema.link).values({
      url: "https://example.com/team",
      alias: "held-visits-test-team",
      domain: "ishortn.ink",
      userId: OWNER,
      teamId: 987654,
    });
    teamLinkId = team.insertId;
    const [page] = await db
      .insert(schema.bioPage)
      .values({ userId: OWNER, slug: "held-visits-test" });
    bioPageId = page.insertId;
  });

  afterAll(cleanup);

  const ipHash = (n: number) => String(n).padStart(64, "0");
  const at = (minutes: number) => new Date(Date.UTC(2026, 11, 10, 12, minutes, 0));

  const holdLinkVisit = (id: number, n: number, overrides: Partial<schema.HeldVisit> = {}) => ({
    kind: "link" as const,
    linkId: id,
    ownerId: OWNER,
    visitId: crypto.randomUUID(),
    ipHash: ipHash(n),
    device: "Mobile",
    browser: "Chrome",
    os: "Android",
    model: "Pixel 7",
    referer: "google.com",
    country: "Ghana",
    city: "Accra",
    continent: "Africa",
    automated: false,
    createdAt: at(n),
    ...overrides,
  });

  const holdBioView = (n: number) => ({
    kind: "bio" as const,
    bioPageId,
    ownerId: OWNER,
    visitId: crypto.randomUUID(),
    ipHash: ipHash(n),
    device: "Desktop",
    browser: "Firefox",
    os: "Linux",
    referer: "direct",
    country: "Ghana",
    city: "Kumasi",
    continent: "Africa",
    createdAt: at(n),
  });

  const upgradeToPro = () =>
    db.insert(schema.subscription).values({ userId: OWNER, plan: "pro", status: "active" });

  const held = () => db.select().from(schema.heldVisit).where(eq(schema.heldVisit.ownerId, OWNER));

  test("moves held link visits and bio views into analytics once the owner is on Pro", async () => {
    const verifiedAt = at(30);
    const visits = [
      holdLinkVisit(linkId, 1, { verifiedAt, matchedGeoRuleId: 7 }),
      // The same visitor twice: one unique visit.
      holdLinkVisit(linkId, 2),
      holdLinkVisit(linkId, 2, { createdAt: at(3), automated: true }),
    ];
    const views = [holdBioView(4)];
    await db.insert(schema.heldVisit).values([...visits, ...views]);
    await upgradeToPro();

    expect(await releaseHeldVisits(OWNER)).toBe(4);

    const recorded = await db
      .select()
      .from(schema.linkVisit)
      .where(eq(schema.linkVisit.linkId, linkId));
    expect(
      recorded
        .map((row) => ({
          visitId: row.visitId,
          createdAt: row.createdAt,
          verifiedAt: row.verifiedAt,
          automated: row.automated,
          matchedGeoRuleId: row.matchedGeoRuleId,
          referer: row.referer,
        }))
        .toSorted((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0)),
    ).toEqual(
      visits.map((v) => ({
        visitId: v.visitId,
        createdAt: v.createdAt,
        verifiedAt: v.verifiedAt ?? null,
        automated: v.automated,
        matchedGeoRuleId: v.matchedGeoRuleId ?? null,
        referer: "google.com",
      })),
    );
    const unique = await db
      .select()
      .from(schema.uniqueLinkVisit)
      .where(eq(schema.uniqueLinkVisit.linkId, linkId));
    expect(unique.map((row) => row.ipHash).toSorted()).toEqual([ipHash(1), ipHash(2)]);

    const pageViews = await db
      .select()
      .from(schema.bioPageView)
      .where(eq(schema.bioPageView.bioPageId, bioPageId));
    expect(pageViews).toMatchObject([
      { viewId: views[0]!.visitId, createdAt: views[0]!.createdAt, city: "Kumasi" },
    ]);
    const uniqueViews = await db
      .select()
      .from(schema.uniqueBioPageView)
      .where(eq(schema.uniqueBioPageView.bioPageId, bioPageId));
    expect(uniqueViews).toHaveLength(1);

    expect(await held()).toEqual([]);
    // Released visits aren't charged to the new plan's quota.
    const owner = await db.query.user.findFirst({ where: eq(schema.user.id, OWNER) });
    expect(owner?.monthlyEventCount).toBe(1000);

    // A second run finds nothing to move.
    expect(await releaseHeldVisits(OWNER)).toBe(0);
    const again = await db
      .select({ id: schema.linkVisit.id })
      .from(schema.linkVisit)
      .where(eq(schema.linkVisit.linkId, linkId));
    expect(again).toHaveLength(3);
  });

  test("does nothing for a Free owner's personal links and bio pages", async () => {
    await db.insert(schema.heldVisit).values([holdLinkVisit(linkId, 1), holdBioView(2)]);

    expect(await releaseHeldVisits(OWNER)).toBe(0);
    expect(await held()).toHaveLength(2);
    expect(await heldClicksFor({ linkId })).toEqual({ count: 1, since: at(1) });
    expect(await heldClicksFor({ ownerId: OWNER })).toEqual({ count: 2, since: at(1) });
  });

  test("releases a Free owner's team links, which are on the team's plan", async () => {
    await db
      .insert(schema.heldVisit)
      .values([holdLinkVisit(linkId, 1), holdLinkVisit(teamLinkId, 2)]);

    expect(await releaseAllHeldVisits()).toBe(1);
    const rows = await held();
    expect(rows.map((row) => row.linkId)).toEqual([linkId]);
    const teamVisits = await db
      .select({ id: schema.linkVisit.id })
      .from(schema.linkVisit)
      .where(eq(schema.linkVisit.linkId, teamLinkId));
    expect(teamVisits).toHaveLength(1);
  });

  test("removes held rows whose link or bio page is gone", async () => {
    await db
      .insert(schema.heldVisit)
      .values([
        holdLinkVisit(linkId, 1),
        holdLinkVisit(2_000_000_000, 2),
        { ...holdBioView(3), bioPageId: 2_000_000_000 },
      ]);
    await upgradeToPro();

    expect(await releaseHeldVisits(OWNER)).toBe(1);
    expect(await held()).toEqual([]);
    const orphanVisits = await db
      .select({ id: schema.linkVisit.id })
      .from(schema.linkVisit)
      .where(or(eq(schema.linkVisit.linkId, 2_000_000_000), eq(schema.linkVisit.linkId, linkId)));
    expect(orphanVisits).toHaveLength(1);
  });
});
