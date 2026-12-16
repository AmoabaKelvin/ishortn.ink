import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { classifyAutomation } from "@/lib/core/analytics/automation";
import { canonicalReferrer } from "@/lib/core/analytics/referrer";
import { logger } from "@/lib/logger";
import { runBackgroundTask } from "@/lib/utils/background";
import { db } from "@/server/db";
import {
  bioPageView,
  heldVisit,
  link,
  linkVisit,
  uniqueBioPageView,
  uniqueLinkVisit,
} from "@/server/db/schema";

import { reserveEventUsage } from "./event-usage";
import { checkAndFireMilestones } from "./milestone-check";
import { type SendEventUsageEmailInput, sendEventUsageEmail } from "./notifications/event-usage";
import { clicksTowardLimitSql } from "./total-clicks";

import type { DbClient } from "./user-plan";
import type {
  BioViewEvent,
  ClickEvent,
  LinkClickEvent,
  VerifyEvent,
} from "@/lib/core/analytics/click-event";

const log = logger.child({ component: "click-ingest" });

type VisitEvent = LinkClickEvent | BioViewEvent;

async function alreadyRecorded(tx: DbClient, events: VisitEvent[]): Promise<Set<string>> {
  const recorded = new Set<string>();
  const linkIds = events.filter((e) => e.kind === "link").map((e) => e.id);
  if (linkIds.length) {
    const rows = await tx
      .select({ id: linkVisit.visitId })
      .from(linkVisit)
      .where(inArray(linkVisit.visitId, linkIds));
    for (const row of rows) if (row.id) recorded.add(row.id);
  }
  const bioIds = events.filter((e) => e.kind === "bio").map((e) => e.id);
  if (bioIds.length) {
    const rows = await tx
      .select({ id: bioPageView.viewId })
      .from(bioPageView)
      .where(inArray(bioPageView.viewId, bioIds));
    for (const row of rows) if (row.id) recorded.add(row.id);
  }
  const ids = events.map((e) => e.id);
  if (ids.length) {
    const rows = await tx
      .select({ id: heldVisit.visitId })
      .from(heldVisit)
      .where(inArray(heldVisit.visitId, ids));
    for (const row of rows) recorded.add(row.id);
  }
  return recorded;
}

async function applyQuota(
  tx: DbClient,
  events: VisitEvent[],
): Promise<{ accepted: VisitEvent[]; held: VisitEvent[]; alerts: SendEventUsageEmailInput[] }> {
  const byOwner = new Map<string, VisitEvent[]>();
  for (const event of events) {
    const bucket = byOwner.get(event.ownerId);
    if (bucket) bucket.push(event);
    else byOwner.set(event.ownerId, [event]);
  }

  const accepted: VisitEvent[] = [];
  const held: VisitEvent[] = [];
  const alerts: SendEventUsageEmailInput[] = [];
  for (const [ownerId, ownerEvents] of byOwner) {
    ownerEvents.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    const reservation = await reserveEventUsage(ownerId, ownerEvents.length, tx);
    const heldEnd = reservation.allowed + reservation.held;
    accepted.push(...ownerEvents.slice(0, reservation.allowed));
    held.push(...ownerEvents.slice(reservation.allowed, heldEnd));
    if (reservation.alert) alerts.push(reservation.alert);
    if (reservation.allowed < ownerEvents.length) {
      log.debug(
        { ownerId, held: reservation.held, dropped: ownerEvents.length - heldEnd },
        "events over monthly quota",
      );
    }
  }
  return { accepted, held, alerts };
}

// Counts every visit to a link with a click limit, including those over the owner's event quota,
// so the limit still closes the link once analytics stop recording. Runs before this batch's
// visits are inserted: a counter that starts here starts from the visits recorded before it.
async function countClicksTowardLimits(tx: DbClient, events: VisitEvent[]): Promise<void> {
  const visitsByLink = new Map<number, number>();
  for (const event of events) {
    if (event.kind !== "link" || !event.countsTowardLimit) continue;
    visitsByLink.set(event.linkId, (visitsByLink.get(event.linkId) ?? 0) + 1);
  }
  if (visitsByLink.size === 0) return;

  const increment = sql.join(
    [
      sql`case ${link.id}`,
      ...[...visitsByLink].map(([linkId, visits]) => sql`when ${linkId} then ${visits}`),
      sql`end`,
    ],
    sql` `,
  );
  await tx
    .update(link)
    .set({ clickLimitCount: sql`${clicksTowardLimitSql} + ${increment}` })
    .where(and(inArray(link.id, [...visitsByLink.keys()]), isNotNull(link.disableLinkAfterClicks)));
}

async function insertLinkVisits(tx: DbClient, events: LinkClickEvent[]): Promise<void> {
  if (events.length === 0) return;
  await tx
    .insert(linkVisit)
    .values(
      events.map((e) => ({
        linkId: e.linkId,
        device: e.device,
        browser: e.browser,
        os: e.os,
        model: e.model,
        referer: canonicalReferrer(e.referer),
        country: e.country,
        city: e.city,
        continent: e.continent,
        matchedGeoRuleId: e.matchedGeoRuleId,
        visitId: e.id,
        automated:
          classifyAutomation({ userAgent: e.userAgent, browser: e.browser, os: e.os }) !== null,
        createdAt: new Date(e.occurredAt),
      })),
    )
    .onDuplicateKeyUpdate({ set: { visitId: sql`visitId` } });
  await tx
    .insert(uniqueLinkVisit)
    .values(
      events.map((e) => ({
        linkId: e.linkId,
        ipHash: e.ipHash,
        createdAt: new Date(e.occurredAt),
      })),
    )
    .onDuplicateKeyUpdate({ set: { linkId: sql`linkId` } });
}

async function insertBioViews(tx: DbClient, events: BioViewEvent[]): Promise<void> {
  if (events.length === 0) return;
  await tx
    .insert(bioPageView)
    .values(
      events.map((e) => ({
        bioPageId: e.bioPageId,
        device: e.device,
        browser: e.browser,
        os: e.os,
        model: e.model,
        referer: canonicalReferrer(e.referer),
        country: e.country,
        city: e.city,
        continent: e.continent,
        viewId: e.id,
        createdAt: new Date(e.occurredAt),
      })),
    )
    .onDuplicateKeyUpdate({ set: { viewId: sql`viewId` } });
  await tx
    .insert(uniqueBioPageView)
    .values(
      events.map((e) => ({
        bioPageId: e.bioPageId,
        ipHash: e.ipHash,
        createdAt: new Date(e.occurredAt),
      })),
    )
    .onDuplicateKeyUpdate({ set: { bioPageId: sql`bioPageId` } });
}

// Over-quota visits a Free owner can still see after upgrading; releaseHeldVisits
// (held-visits.ts) copies them into LinkVisit / BioPageView as they are stored here.
async function insertHeldVisits(tx: DbClient, events: VisitEvent[]): Promise<void> {
  if (events.length === 0) return;
  await tx
    .insert(heldVisit)
    .values(
      events.map((e) => ({
        kind: e.kind,
        linkId: e.kind === "link" ? e.linkId : null,
        bioPageId: e.kind === "bio" ? e.bioPageId : null,
        ownerId: e.ownerId,
        visitId: e.id,
        ipHash: e.ipHash,
        device: e.device,
        browser: e.browser,
        os: e.os,
        model: e.model,
        referer: canonicalReferrer(e.referer),
        country: e.country,
        city: e.city,
        continent: e.continent,
        matchedGeoRuleId: e.kind === "link" ? e.matchedGeoRuleId : null,
        automated:
          e.kind === "link"
            ? classifyAutomation({ userAgent: e.userAgent, browser: e.browser, os: e.os }) !== null
            : null,
        createdAt: new Date(e.occurredAt),
      })),
    )
    .onDuplicateKeyUpdate({ set: { visitId: sql`visitId` } });
}

// Verify events are enqueued with a delay, so the click row is normally there;
// a miss (bot-filtered, or over the held allowance) is ignored.
async function markVerified(tx: DbClient, events: VerifyEvent[]): Promise<void> {
  for (const event of events) {
    const verifiedAt = new Date(event.verifiedAt);
    const [result] = await tx
      .update(linkVisit)
      .set({ verifiedAt })
      .where(and(eq(linkVisit.visitId, event.visitId), isNull(linkVisit.verifiedAt)));
    if (result.affectedRows > 0) continue;
    await tx
      .update(heldVisit)
      .set({ verifiedAt })
      .where(and(eq(heldVisit.visitId, event.visitId), isNull(heldVisit.verifiedAt)));
  }
}

// Already-recorded events are skipped before quota is charged, so a redelivered
// batch cannot double count. Emails and milestone checks run after commit.
export async function ingestClickBatch(events: ClickEvent[]): Promise<void> {
  const visits = events.filter((e): e is VisitEvent => e.kind !== "verify");

  const { accepted, alerts } = await db.transaction(async (tx) => {
    const recorded = await alreadyRecorded(tx, visits);
    const fresh = visits.filter((e) => !recorded.has(e.id));
    const { accepted, held, alerts } = await applyQuota(tx, fresh);
    await countClicksTowardLimits(tx, fresh);
    await insertLinkVisits(
      tx,
      accepted.filter((e): e is LinkClickEvent => e.kind === "link"),
    );
    await insertBioViews(
      tx,
      accepted.filter((e): e is BioViewEvent => e.kind === "bio"),
    );
    await insertHeldVisits(tx, held);
    await markVerified(
      tx,
      events.filter((e): e is VerifyEvent => e.kind === "verify"),
    );
    return { accepted, alerts };
  });

  for (const alert of alerts) {
    void runBackgroundTask(sendEventUsageEmail(alert));
  }

  const milestoneTargets = new Map<number, string>();
  for (const event of accepted) {
    if (event.kind === "link") milestoneTargets.set(event.linkId, event.ownerId);
  }
  for (const [linkId, ownerId] of milestoneTargets) {
    void runBackgroundTask(checkAndFireMilestones(linkId, ownerId));
  }
}
