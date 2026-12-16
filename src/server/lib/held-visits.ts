import { and, count, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { bioPage, heldVisit, link } from "@/server/db/schema";

import { type DbClient, getUserPlanContext } from "./user-plan";

import type { SQL } from "drizzle-orm";

const log = logger.child({ component: "held-visits" });

const RELEASE_BATCH = 1000;

/**
 * Moves the visits held for a Free owner over their monthly quota (see click-ingest.ts) into
 * LinkVisit / BioPageView once the link or bio page's current owner is on a paid plan, or now
 * belongs to a team. Released visits keep their visitId and createdAt, aren't charged to the new
 * plan's quota and fire no milestones or webhooks. Held rows whose link or bio page is gone are
 * deleted. Idempotent: a second run finds nothing to move. Returns how many visits were released.
 */
export async function releaseHeldVisits(userId: string, dbClient: DbClient = db): Promise<number> {
  const ctx = await getUserPlanContext(userId, dbClient);
  if (!ctx) return 0;
  const paid = ctx.plan !== "free";

  const released =
    (await releaseKind(
      dbClient,
      "link",
      and(eq(link.userId, userId), paid ? undefined : isNotNull(link.teamId)),
    )) +
    (await releaseKind(
      dbClient,
      "bio",
      and(eq(bioPage.userId, userId), paid ? undefined : isNotNull(bioPage.teamId)),
    ));

  if (paid) await deleteOrphanedHeldVisits(dbClient, userId);
  if (released > 0) log.info({ userId, released }, "released held visits");
  return released;
}

async function releaseKind(
  dbClient: DbClient,
  kind: "link" | "bio",
  ownedBy: SQL | undefined,
): Promise<number> {
  let released = 0;
  for (;;) {
    const rows =
      kind === "link"
        ? await dbClient
            .select({ id: heldVisit.id })
            .from(heldVisit)
            .innerJoin(link, eq(link.id, heldVisit.linkId))
            .where(and(eq(heldVisit.kind, "link"), ownedBy))
            .limit(RELEASE_BATCH)
        : await dbClient
            .select({ id: heldVisit.id })
            .from(heldVisit)
            .innerJoin(bioPage, eq(bioPage.id, heldVisit.bioPageId))
            .where(and(eq(heldVisit.kind, "bio"), ownedBy))
            .limit(RELEASE_BATCH);
    if (rows.length === 0) return released;

    const ids = rows.map((row) => row.id);
    const batch = sql.join(
      ids.map((id) => sql`${id}`),
      sql`, `,
    );
    await dbClient.transaction(async (tx) => {
      if (kind === "link") {
        await tx.execute(sql`
          insert into LinkVisit
            (linkId, device, browser, os, model, referer, country, city, continent,
             matchedGeoRuleId, visitId, verifiedAt, automated, createdAt)
          select linkId, device, browser, os, model, referer, country, city, continent,
             matchedGeoRuleId, visitId, verifiedAt, automated, createdAt
          from HeldVisit where id in (${batch})
          on duplicate key update LinkVisit.visitId = LinkVisit.visitId`);
        await tx.execute(sql`
          insert into UniqueLinkVisit (linkId, ipHash, createdAt)
          select linkId, ipHash, createdAt from HeldVisit where id in (${batch})
          on duplicate key update UniqueLinkVisit.linkId = UniqueLinkVisit.linkId`);
      } else {
        await tx.execute(sql`
          insert into BioPageView
            (bioPageId, device, browser, os, model, referer, country, city, continent, viewId,
             createdAt)
          select bioPageId, device, browser, os, model, referer, country, city, continent, visitId,
             createdAt
          from HeldVisit where id in (${batch})
          on duplicate key update BioPageView.viewId = BioPageView.viewId`);
        await tx.execute(sql`
          insert into UniqueBioPageView (bioPageId, ipHash, createdAt)
          select bioPageId, ipHash, createdAt from HeldVisit where id in (${batch})
          on duplicate key update UniqueBioPageView.bioPageId = UniqueBioPageView.bioPageId`);
      }
      await tx.delete(heldVisit).where(inArray(heldVisit.id, ids));
    });
    released += ids.length;
    if (ids.length < RELEASE_BATCH) return released;
  }
}

// The delete paths remove held rows with their link or bio page; this catches any they missed.
async function deleteOrphanedHeldVisits(dbClient: DbClient, ownerId: string): Promise<void> {
  for (;;) {
    const rows = await dbClient
      .select({ id: heldVisit.id })
      .from(heldVisit)
      .leftJoin(link, and(eq(heldVisit.kind, "link"), eq(link.id, heldVisit.linkId)))
      .leftJoin(bioPage, and(eq(heldVisit.kind, "bio"), eq(bioPage.id, heldVisit.bioPageId)))
      .where(and(eq(heldVisit.ownerId, ownerId), isNull(link.id), isNull(bioPage.id)))
      .limit(RELEASE_BATCH);
    if (rows.length === 0) return;
    await dbClient.delete(heldVisit).where(
      inArray(
        heldVisit.id,
        rows.map((row) => row.id),
      ),
    );
    if (rows.length < RELEASE_BATCH) return;
  }
}

/**
 * releaseHeldVisits for every current owner of a held link visit or bio view, for the daily
 * reconcile: catches plan grants, link transfers, team links and missed billing webhooks. Free
 * owners with only personal links are skipped by releaseHeldVisits itself.
 */
export async function releaseAllHeldVisits(): Promise<number> {
  const [linkOwners, bioOwners] = await Promise.all([
    db
      .selectDistinct({ userId: link.userId })
      .from(heldVisit)
      .innerJoin(link, eq(link.id, heldVisit.linkId))
      .where(eq(heldVisit.kind, "link")),
    db
      .selectDistinct({ userId: bioPage.userId })
      .from(heldVisit)
      .innerJoin(bioPage, eq(bioPage.id, heldVisit.bioPageId))
      .where(eq(heldVisit.kind, "bio")),
  ]);
  const owners = new Set<string>();
  for (const row of [...linkOwners, ...bioOwners]) if (row.userId) owners.add(row.userId);

  let released = 0;
  for (const ownerId of owners) {
    try {
      released += await releaseHeldVisits(ownerId);
    } catch (error) {
      log.error({ err: error, ownerId }, "releasing held visits failed");
    }
  }
  return released;
}

export type HeldClicks = { count: number; since: Date | null };

export const NO_HELD_CLICKS: HeldClicks = { count: 0, since: null };

/**
 * How many held visits are stored (they're pruned after 30 days) and when the first was, for one
 * link, one bio page or a whole account, in one statement on the matching HeldVisit index.
 */
export async function heldClicksFor(
  target: { linkId: number } | { bioPageId: number } | { ownerId: string },
  dbClient: DbClient = db,
): Promise<HeldClicks> {
  const where =
    "linkId" in target
      ? eq(heldVisit.linkId, target.linkId)
      : "bioPageId" in target
        ? eq(heldVisit.bioPageId, target.bioPageId)
        : eq(heldVisit.ownerId, target.ownerId);
  const [row] = await dbClient
    .select({
      count: count(),
      since: sql`min(${heldVisit.createdAt})`.mapWith(heldVisit.createdAt),
    })
    .from(heldVisit)
    .where(where);
  return row && row.count > 0 ? { count: row.count, since: row.since } : NO_HELD_CLICKS;
}

/** Held visits per link, for the links in `linkIds` that have any. */
export async function countHeldVisitsByLink(
  linkIds: number[],
  dbClient: DbClient = db,
): Promise<Map<number, number>> {
  if (linkIds.length === 0) return new Map();
  const rows = await dbClient
    .select({ linkId: heldVisit.linkId, count: count() })
    .from(heldVisit)
    .where(inArray(heldVisit.linkId, linkIds))
    .groupBy(heldVisit.linkId);
  return new Map(rows.flatMap((row) => (row.linkId === null ? [] : [[row.linkId, row.count]])));
}
