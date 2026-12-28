import { and, asc, eq, gt, gte, inArray, isNull, min, sql } from "drizzle-orm";

import { isInternalEmail } from "@/lib/analytics/internal-accounts";
import { resolvePlan, type Plan } from "@/lib/billing/plans";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { link, linkVisit, subscription, user } from "@/server/db/schema";

import { humanVisitSql } from "./automated-visits";
import { sendFirstClickEmail, type SendFirstClickEmailInput } from "./notifications/first-click";
import { isSuppressedSql } from "./notifications/suppression";

const log = logger.child({ component: "first-click-email" });

const DAY_MS = 24 * 60 * 60 * 1000;
export const FIRST_CLICK_EMAIL_MAX_AGE_MS = 30 * DAY_MS;
/**
 * Only first clicks from this date count, so accounts that already had clicks when the email
 * shipped are left out and the first run doesn't send a backlog.
 */
export const FIRST_CLICK_EMAIL_CLICKS_FROM = new Date("2026-12-22T00:00:00Z");
/**
 * Visits this soon after a link is created are usually the owner testing it, so they don't count
 * as the first click.
 */
export const FIRST_CLICK_MIN_DELAY_MS = 30 * 60 * 1000;
const FIRST_CLICK_EMAIL_MAX_SENDS = 200;
const BATCH_SIZE = 100;

// mysql2 returns `exists (...)` as 0 or 1.
const isTrue = (value: number | string) => Number(value) === 1;

export type FirstClickEmailCandidate = {
  createdAt: Date | null;
  email: string | null;
  plan: Plan;
  isInternal: boolean;
  banned: boolean | null;
  restrictedAt: Date | null;
  deletedAt: Date | null;
  productEmailsEnabled: boolean;
  /** The address has an active hard bounce or complaint. */
  emailSuppressed: boolean;
  firstClickEmailSentAt: Date | null;
  /**
   * The account's first human (not automated) click on any link it created, ignoring clicks within
   * FIRST_CLICK_MIN_DELAY_MS of the link's creation.
   */
  firstClickAt: Date | null;
};

/**
 * Whether an account is due its one first-click email at `now`: a real Free account signed up in
 * the last 30 days that can be emailed, hasn't had the email, and whose first human click came
 * after FIRST_CLICK_EMAIL_CLICKS_FROM.
 */
export function isFirstClickEmailDue(candidate: FirstClickEmailCandidate, now: Date): boolean {
  return (
    candidate.firstClickAt !== null &&
    candidate.firstClickAt >= FIRST_CLICK_EMAIL_CLICKS_FROM &&
    canGetFirstClickEmail(candidate, now)
  );
}

/** Everything isFirstClickEmailDue checks but the click, so clicks are only looked up when needed. */
function canGetFirstClickEmail(
  candidate: Omit<FirstClickEmailCandidate, "firstClickAt">,
  now: Date,
): boolean {
  if (!candidate.createdAt || !candidate.email) return false;
  if (now.getTime() - candidate.createdAt.getTime() > FIRST_CLICK_EMAIL_MAX_AGE_MS) return false;
  return (
    candidate.plan === "free" &&
    !candidate.isInternal &&
    !isInternalEmail(candidate.email) &&
    !candidate.firstClickEmailSentAt &&
    !candidate.banned &&
    !candidate.restrictedAt &&
    !candidate.deletedAt &&
    candidate.productEmailsEnabled &&
    !candidate.emailSuppressed
  );
}

type SendFirstClick = (input: SendFirstClickEmailInput) => Promise<boolean>;

/**
 * The first human click on each account's links that came FIRST_CLICK_MIN_DELAY_MS or more after
 * its link was created: when, on which link, and where from. One query per batch of accounts,
 * never one per account.
 */
async function firstHumanClicks(userIds: string[]) {
  const countedVisit = and(
    humanVisitSql,
    sql`${linkVisit.createdAt} >= ${link.createdAt} + interval ${FIRST_CLICK_MIN_DELAY_MS / 1000} second`,
  );
  const firsts = db
    .select({ userId: link.userId, at: min(linkVisit.createdAt).as("firstClickAt") })
    .from(linkVisit)
    .innerJoin(link, eq(link.id, linkVisit.linkId))
    .where(and(inArray(link.userId, userIds), countedVisit))
    .groupBy(link.userId)
    .as("firsts");

  const rows = await db
    .select({
      userId: firsts.userId,
      at: firsts.at,
      linkId: link.id,
      domain: link.domain,
      alias: link.alias,
      city: linkVisit.city,
      country: linkVisit.country,
      device: linkVisit.device,
    })
    .from(firsts)
    .innerJoin(link, eq(link.userId, firsts.userId))
    .innerJoin(
      linkVisit,
      and(eq(linkVisit.linkId, link.id), eq(linkVisit.createdAt, firsts.at), countedVisit),
    )
    .orderBy(asc(linkVisit.id));

  // Timestamps are to the second, so two clicks can tie; the earlier row wins.
  const byUser = new Map<string, (typeof rows)[number]>();
  for (const row of rows) if (!byUser.has(row.userId)) byUser.set(row.userId, row);
  return byUser;
}

/**
 * Emails every account that is due the first-click email, up to 200 per run. Each account is
 * claimed (`firstClickEmailSentAt` set while still null) before its email goes out, so
 * overlapping runs can't both send; the claim is released only when the send is rejected, so the
 * next hourly run retries it.
 */
export async function sendFirstClickEmails({
  now = new Date(),
  send = sendFirstClickEmail,
  maxSends = FIRST_CLICK_EMAIL_MAX_SENDS,
}: { now?: Date; send?: SendFirstClick; maxSends?: number } = {}) {
  const counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
  const windowStart = new Date(now.getTime() - FIRST_CLICK_EMAIL_MAX_AGE_MS);
  let cursor = "";

  while (counts.sent < maxSends) {
    // The window and the claim column bound the scan to a month of signups; the rest of the
    // rules are applied by isFirstClickEmailDue so they live in one place.
    const rows = await db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
        isInternal: user.isInternal,
        banned: user.banned,
        restrictedAt: user.restrictedAt,
        deletedAt: user.deletedAt,
        productEmailsEnabled: user.productEmailsEnabled,
        firstClickEmailSentAt: user.firstClickEmailSentAt,
        subscription,
        emailSuppressed: isSuppressedSql(user.email).mapWith(isTrue),
      })
      .from(user)
      .leftJoin(subscription, eq(subscription.userId, user.id))
      .where(
        and(
          gt(user.id, cursor),
          gte(user.createdAt, windowStart),
          isNull(user.firstClickEmailSentAt),
        ),
      )
      .orderBy(asc(user.id))
      .limit(BATCH_SIZE);
    if (!rows.length) break;
    cursor = rows[rows.length - 1]!.id;

    const accounts = rows.map((row) => ({
      ...row,
      plan: resolvePlan(row.subscription, now.getTime()),
    }));
    const eligible = accounts.filter((row) => canGetFirstClickEmail(row, now));
    const clicks = eligible.length
      ? await firstHumanClicks(eligible.map((row) => row.id))
      : new Map<string, never>();

    for (const row of accounts) {
      if (counts.sent >= maxSends) break;
      counts.checked++;
      const click = clicks.get(row.id);
      const candidate = { ...row, firstClickAt: click?.at ?? null };
      if (!row.email || !click || !isFirstClickEmailDue(candidate, now)) {
        counts.skipped++;
        continue;
      }

      const [claim] = await db
        .update(user)
        .set({ firstClickEmailSentAt: now })
        .where(and(eq(user.id, row.id), isNull(user.firstClickEmailSentAt)));
      if (claim.affectedRows !== 1) {
        counts.skipped++;
        continue;
      }

      const sent = await send({
        userId: row.id,
        email: row.email,
        name: row.name,
        linkId: click.linkId,
        shortUrl: `${click.domain}/${click.alias ?? ""}`,
        city: click.city,
        country: click.country,
        device: click.device,
      });
      if (sent) {
        counts.sent++;
      } else {
        counts.failed++;
        await db.update(user).set({ firstClickEmailSentAt: null }).where(eq(user.id, row.id));
      }
    }

    if (rows.length < BATCH_SIZE) break;
  }

  log.info(counts, "first click emails processed");
  return counts;
}
