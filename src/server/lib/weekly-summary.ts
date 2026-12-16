import {
  and,
  asc,
  count,
  eq,
  gte,
  inArray,
  isNotNull,
  isNull,
  lt,
  lte,
  or,
  sql,
  sum,
} from "drizzle-orm";

import { effectivePlan } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { bucketKey, freeAnalyticsWindowStart } from "@/lib/core/analytics";
import { groupReferrers, isSocialReferrer, normalizeReferrer } from "@/lib/core/analytics/referrer";
import { describeLinkHealth } from "@/lib/link-health";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import {
  bioPage,
  link,
  linkHealth,
  linkVisit,
  linkVisitDailySummary,
  qrcode,
  scheduledReport,
  subscription,
  user,
  weeklySummaryEmail,
} from "@/server/db/schema";

import { automatedVisitCount } from "./automated-visits";
import { onQrCode } from "./link-health";
import { liveLink } from "./link-health/status";
import { isSuppressedSql } from "./notifications/suppression";
import {
  sendWeeklySummaryEmail,
  type SendWeeklySummaryInput,
  type WeeklySummaryAttentionLink,
  type WeeklySummaryContent,
  type WeeklySummaryTryThisContent,
} from "./notifications/weekly-summary";

import type { WeeklySummaryUpgrade } from "@/emails/weekly-summary";
import type { Plan } from "@/lib/billing/plans";
import type { WeeklySummaryTip } from "@/lib/try-this";

const log = logger.child({ component: "weekly-summary" });

const DAY_MS = 24 * 60 * 60 * 1000;
export const WEEKLY_SUMMARY_MIN_CLICKS = 5;
const TOP_LINKS = 3;
const ATTENTION_LINKS = 3;
/** Share of the Free monthly event cap at which the summary starts showing usage. */
export const WEEKLY_SUMMARY_CAP_WARNING = 0.6;
const WEEKLY_SUMMARY_MAX_SENDS = 300;
const CHUNK_SIZE = 100;
// Resend allows 2 requests per second per team by default; stay just under it.
const SEND_INTERVAL_MS = 550;
// A run of rejected sends means a rate limit, an exhausted quota or a bad sender: stop and let
// the next scheduled run retry instead of releasing and re-failing every claim.
const MAX_CONSECUTIVE_FAILURES = 5;

// mysql2 returns `exists (...)` as 0 or 1.
const isTrue = (value: number | string) => Number(value) === 1;

// Event counters reset at the start of the month in UTC (the Workers clock).
const monthStart = (now: Date) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));

export type SummaryWeek = {
  /** Monday 00:00 UTC of the summarised week. */
  start: Date;
  /** The following Monday 00:00 UTC (exclusive). */
  end: Date;
  /** Monday 00:00 UTC of the week before, for the comparison. */
  previousStart: Date;
  /** `start` as YYYY-MM-DD, the idempotency key. */
  key: string;
  /** "16-22 Nov" or "30 Nov-6 Dec". */
  label: string;
};

function weekStartingAt(start: Date): SummaryWeek {
  const lastDay = new Date(start.getTime() + 6 * DAY_MS);
  const month = (date: Date) =>
    date.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  const sameMonth = start.getUTCMonth() === lastDay.getUTCMonth();
  return {
    start,
    end: new Date(start.getTime() + 7 * DAY_MS),
    previousStart: new Date(start.getTime() - 7 * DAY_MS),
    key: start.toISOString().slice(0, 10),
    label: `${start.getUTCDate()}${sameMonth ? "" : ` ${month(start)}`}-${lastDay.getUTCDate()} ${month(lastDay)}`,
  };
}

/** The last complete Monday-Sunday week (UTC) before `now`. */
export function summaryWeek(now: Date): SummaryWeek {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysSinceMonday = (now.getUTCDay() + 6) % 7;
  return weekStartingAt(new Date(today - (daysSinceMonday + 7) * DAY_MS));
}

/** The week starting on `key` (YYYY-MM-DD), or null unless it's a Monday. */
export function summaryWeekStarting(key: string): SummaryWeek | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return null;
  const start = new Date(`${key}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || start.getUTCDay() !== 1) return null;
  return weekStartingAt(start);
}

export type WeeklySummaryCandidate = {
  email: string | null;
  banned: boolean | null;
  restrictedAt: Date | null;
  deletedAt: Date | null;
  productEmailsEnabled: boolean;
  weeklySummaryEnabled: boolean;
  /** The address has an active hard bounce or complaint. */
  emailSuppressed: boolean;
  /** Clicks on the account's personal links in the summarised week. */
  clicks: number;
  /** A personal link behind one of the account's QR codes has a destination that's down. */
  hasBrokenQrLink: boolean;
};

/**
 * Whether an account gets the summary: enough clicks or a broken QR-code link, both email
 * settings on, reachable.
 */
export function isWeeklySummaryDue(candidate: WeeklySummaryCandidate): boolean {
  return (
    !!candidate.email &&
    (candidate.clicks >= WEEKLY_SUMMARY_MIN_CLICKS || candidate.hasBrokenQrLink) &&
    candidate.productEmailsEnabled &&
    candidate.weeklySummaryEnabled &&
    !candidate.emailSuppressed &&
    !candidate.banned &&
    !candidate.restrictedAt &&
    !candidate.deletedAt
  );
}

/**
 * The Free account's event-cap line: clicks held or dropped this month while over the cap, else
 * visits tracked this month once they reach 60% of the cap. Null for paid plans and lighter use.
 */
export function eventUpgradeLine(
  input: {
    plan: Plan;
    createdAt: Date | null;
    monthlyEventCount: number | null;
    lastEventCountReset: Date | null;
    heldEventCount: number;
    droppedEventCount: number | null;
    eventTrackingPausedAt: Date | null;
  },
  now: Date,
): WeeklySummaryUpgrade | null {
  const limit = PLAN_CAPS.free.eventsLimit;
  if (input.plan !== "free" || limit === undefined) return null;
  // The counters reset lazily, so a pause or reset from an earlier month is stale.
  const start = monthStart(now);
  const held = input.heldEventCount;
  const overCap = held + (input.droppedEventCount ?? 0);
  if (overCap > 0 && input.eventTrackingPausedAt && input.eventTrackingPausedAt >= start) {
    return { reason: "paused", count: overCap, held };
  }
  const lastReset = input.lastEventCountReset ?? input.createdAt;
  const used = !lastReset || lastReset < start ? 0 : (input.monthlyEventCount ?? 0);
  if (used < limit * WEEKLY_SUMMARY_CAP_WARNING) return null;
  return { reason: "cap", count: Math.min(used, limit) };
}

/** The upgrade line: the event-cap line first, else clicks hidden by the Free history window. */
export function weeklySummaryUpgrade(
  eventLine: WeeklySummaryUpgrade | null,
  hiddenClicks: number,
): WeeklySummaryUpgrade | null {
  if (eventLine) return eventLine;
  return hiddenClicks > 0 ? { reason: "history", count: hiddenClicks } : null;
}

// Values the click pipeline stores when it couldn't resolve a location.
export const UNKNOWN_COUNTRIES = new Set(["", "Unknown", "undefined", "N/A"]);

const byClicks = <T extends { clicks: number }>(a: T, b: T) => b.clicks - a.clicks;

export type BrokenQrLinkRow = {
  linkId: number;
  domain: string;
  alias: string | null;
  name: string | null;
  isQrCode: boolean | null;
  lastStatus: number | null;
  lastError: string | null;
  brokenSince: Date | null;
  /** The account's broken QR-code links in all, of which `rows` holds the first few. */
  total: number;
};

/** The "Needs attention" block: the first 3 broken QR-code links, the rest counted. */
export function buildAttention(
  rows: BrokenQrLinkRow[],
  plan: Plan,
): WeeklySummaryContent["attention"] {
  const links = rows.flatMap((row): WeeklySummaryAttentionLink[] =>
    row.brokenSince
      ? [
          {
            linkId: row.linkId,
            alias: row.alias,
            shortUrl: `${row.domain}/${row.alias ?? ""}`,
            name: row.name && row.name !== "Untitled Link" ? row.name : null,
            problem: describeLinkHealth(row.lastStatus, row.lastError),
            brokenSince: row.brokenSince,
            qrCodeOnly: !!row.isQrCode,
          },
        ]
      : [],
  );
  const shown = links
    .sort((a, b) => a.brokenSince.getTime() - b.brokenSince.getTime() || a.linkId - b.linkId)
    .slice(0, ATTENTION_LINKS);
  if (!shown.length) return null;
  const total = Math.max(...rows.map((row) => row.total), shown.length);
  return { links: shown, moreCount: total - shown.length, showProAlerts: plan === "free" };
}

type WeekLinkRow = { domain: string; alias: string | null; name: string | null; clicks: number };

const shortUrlOf = (row: { domain: string; alias: string | null }) =>
  `${row.domain}/${row.alias ?? ""}`;

/** The week's links by clicks, ties by short URL: the order of the email's "Top links". */
function rankLinks<T extends WeekLinkRow>(links: T[]): Array<T & { shortUrl: string }> {
  return links
    .map((row) => ({ ...row, shortUrl: shortUrlOf(row) }))
    .sort((a, b) => byClicks(a, b) || a.shortUrl.localeCompare(b.shortUrl));
}

/** Stored referrer counts summed per stored value, as `groupReferrers` takes them. */
function refererCounts(rows: Array<{ referer: string | null; clicks: number }>) {
  const referers: Record<string, number> = {};
  for (const row of rows) {
    const stored = row.referer ?? "null";
    referers[stored] = (referers[stored] ?? 0) + row.clicks;
  }
  return referers;
}

/** Assembles the email content from one account's grouped click counts. */
export function buildWeeklySummaryContent(input: {
  week: SummaryWeek;
  clicks: number;
  humanClicks: number;
  previousHumanClicks: number;
  links: WeekLinkRow[];
  countries: Array<{ country: string | null; clicks: number }>;
  referrers: Array<{ referer: string | null; clicks: number }>;
  upgrade: WeeklySummaryUpgrade | null;
  attention: WeeklySummaryContent["attention"];
  tryThis: WeeklySummaryTryThisContent | null;
}): WeeklySummaryContent {
  const topLinks = rankLinks(input.links)
    .slice(0, TOP_LINKS)
    .map(({ shortUrl, name, clicks }) => ({ shortUrl, name, clicks }));

  const [topCountry] = input.countries
    .filter(
      (row): row is { country: string; clicks: number } =>
        !!row.country && !UNKNOWN_COUNTRIES.has(row.country),
    )
    .sort((a, b) => byClicks(a, b) || a.country.localeCompare(b.country));

  const [topSource] = groupReferrers(refererCounts(input.referrers)).sort(
    (a, b) => byClicks(a, b) || a.source.localeCompare(b.source),
  );

  return {
    weekLabel: input.week.label,
    clicks: input.clicks,
    humanClicks: input.humanClicks,
    previousHumanClicks: input.previousHumanClicks,
    topLinks,
    topCountry: topCountry ? { name: topCountry.country, clicks: topCountry.clicks } : null,
    topSource: topSource ? { name: topSource.name, clicks: topSource.clicks } : null,
    upgrade: input.upgrade,
    attention: input.attention,
    tryThis: input.tryThis,
  };
}

// "Try this" thresholds; see `selectTryThis`.
export const TRY_THIS_MIN_ACTIVE_LINKS = 3;
export const TRY_THIS_MIN_LINKTREE_CLICKS = 5;
export const TRY_THIS_MIN_SOCIAL_CLICKS = 10;
/** Weekly sends before this one that must not have carried the same tip. */
export const TRY_THIS_REPEAT_WEEKS = 2;
// Where Linktree sends clicks from (its link wrapper and its pages), after `normalizeReferrer`.
const LINKTREE_SOURCES = new Set(["lltrco.com", "linktr.ee"]);

/** A name, or the short URL when it's empty or the placeholder new links get. */
const nameOrShortUrl = (name: string | null, shortUrl: string) =>
  name?.trim() && name !== "Untitled Link" ? name : shortUrl;

/** A personal QR code whose live link got visits in the week. */
export type TryThisQrCode = {
  qrCodeId: number;
  title: string | null;
  domain: string;
  alias: string | null;
  /** The code encodes its own hidden link, so every visit is a scan. */
  isQrCode: boolean | null;
  visits: number;
};

export type TryThisInput = {
  plan: Plan;
  upgrade: WeeklySummaryUpgrade | null;
  attention: WeeklySummaryContent["attention"];
  /** Tips the account's previous weekly sends carried. */
  recentTips: ReadonlySet<WeeklySummaryTip>;
  /** The week's clicks on personal links. */
  clicks: number;
  links: Array<WeekLinkRow & { linkId: number }>;
  referrers: Array<{ referer: string | null; clicks: number }>;
  hasScheduledReport: boolean;
  hasBioPage: boolean;
  qrCodes: TryThisQrCode[];
};

/**
 * The one feature the email suggests, from data the send already loaded: the first rule that
 * matches and wasn't shown in the last two weeks, or null. Paused Free accounts get none (the
 * email leads with the upgrade).
 */
export function selectTryThis(input: TryThisInput): WeeklySummaryTryThisContent | null {
  if (input.upgrade?.reason === "paused") return null;
  const allowed = (tip: WeeklySummaryTip) => !input.recentTips.has(tip);

  // 1. Scheduled report: paid plans with schedule capacity, several links in use, none set up.
  const reportLimit = PLAN_CAPS[input.plan].scheduledReportLimit;
  const [topLink] = rankLinks(input.links);
  if (
    allowed("scheduled_report") &&
    input.plan !== "free" &&
    (reportLimit === undefined || reportLimit > 0) &&
    !input.hasScheduledReport &&
    input.links.length >= TRY_THIS_MIN_ACTIVE_LINKS &&
    topLink
  ) {
    return {
      tip: "scheduled_report",
      linkId: topLink.linkId,
      activeLinks: input.links.length,
      linkName: nameOrShortUrl(topLink.name, topLink.shortUrl),
    };
  }

  // 2. Bio page: clicks arrive through a Linktree, or mostly from social apps.
  if (!input.hasBioPage) {
    let linktree = 0;
    const social: Record<string, number> = {};
    let socialClicks = 0;
    for (const [stored, clicks] of Object.entries(refererCounts(input.referrers))) {
      if (LINKTREE_SOURCES.has(normalizeReferrer(stored))) linktree += clicks;
      else if (isSocialReferrer(stored)) {
        social[stored] = clicks;
        socialClicks += clicks;
      }
    }
    if (allowed("bio_page_linktree") && linktree >= TRY_THIS_MIN_LINKTREE_CLICKS) {
      return { tip: "bio_page_linktree", clicks: linktree, freePlan: input.plan === "free" };
    }
    const total = Math.max(input.clicks, socialClicks);
    if (
      allowed("bio_page_social") &&
      socialClicks >= TRY_THIS_MIN_SOCIAL_CLICKS &&
      socialClicks * 2 >= total
    ) {
      const [top] = groupReferrers(social).sort(
        (a, b) => byClicks(a, b) || a.source.localeCompare(b.source),
      );
      return {
        tip: "bio_page_social",
        // Floored, so a mostly-social week never reads as 100%.
        percent: Math.floor((socialClicks / total) * 100),
        source: top && top.clicks * 2 >= socialClicks ? top.name : "social apps",
      };
    }
  }

  // 3. Print PDF: a scanned QR code, unless one of the account's codes needs fixing first.
  const [qr] = [...input.qrCodes].sort((a, b) => b.visits - a.visits || b.qrCodeId - a.qrCodeId);
  if (allowed("qr_pdf") && input.attention === null && qr && qr.visits > 0) {
    return {
      tip: "qr_pdf",
      qrCodeId: qr.qrCodeId,
      qrCodeName: nameOrShortUrl(qr.title, shortUrlOf(qr)),
      visits: qr.visits,
      scans: !!qr.isQrCode,
    };
  }

  return null;
}

// Matches the analytics overview: personal-workspace links, without QR codes and bio-page links.
const personalLinks = and(isNull(link.teamId), eq(link.isQrCode, false), eq(link.isBioLink, false));
const visitedBetween = (from: Date, to: Date) =>
  and(gte(linkVisit.createdAt, from), lt(linkVisit.createdAt, to));
// The same health rows the dashboard's "Destination down" badge reads, on personal QR-code links.
const brokenQrLink = () =>
  and(isNotNull(linkHealth.brokenSince), liveLink(), isNull(link.teamId), onQrCode());

/** The first few broken QR-code links of each account and each account's total, in one query. */
function loadBrokenQrLinks(userIds: string[]) {
  const ranked = db
    .select({
      userId: link.userId,
      linkId: link.id,
      domain: link.domain,
      alias: link.alias,
      name: link.name,
      isQrCode: link.isQrCode,
      lastStatus: linkHealth.lastStatus,
      lastError: linkHealth.lastError,
      brokenSince: linkHealth.brokenSince,
      position:
        sql<number>`row_number() over (partition by ${link.userId} order by ${linkHealth.brokenSince}, ${link.id})`
          .mapWith(Number)
          .as("position"),
      total: sql<number>`count(*) over (partition by ${link.userId})`.mapWith(Number).as("total"),
    })
    .from(linkHealth)
    .innerJoin(link, eq(link.id, linkHealth.linkId))
    .where(and(brokenQrLink(), inArray(link.userId, userIds)))
    .as("ranked");
  return db.select().from(ranked).where(lte(ranked.position, ATTENTION_LINKS));
}

/**
 * What the "Try this" rules read beyond the click rows, in one query each for a chunk: the tips
 * of the previous two weekly sends, which accounts have a personal schedule or bio page, and the
 * week's visits per personal QR code on a live link.
 */
async function loadTryThisData(userIds: string[], week: SummaryWeek) {
  const previousWeeks = Array.from({ length: TRY_THIS_REPEAT_WEEKS }, (_, index) =>
    new Date(week.start.getTime() - (index + 1) * 7 * DAY_MS).toISOString().slice(0, 10),
  );
  const [tips, reports, pages, qrCodes] = await Promise.all([
    db
      .select({ userId: weeklySummaryEmail.userId, tip: weeklySummaryEmail.tip })
      .from(weeklySummaryEmail)
      .where(
        and(
          inArray(weeklySummaryEmail.userId, userIds),
          inArray(weeklySummaryEmail.weekStart, previousWeeks),
          isNotNull(weeklySummaryEmail.tip),
        ),
      ),
    db
      .selectDistinct({ userId: scheduledReport.userId })
      .from(scheduledReport)
      .where(and(inArray(scheduledReport.userId, userIds), isNull(scheduledReport.teamId))),
    db
      .selectDistinct({ userId: bioPage.userId })
      .from(bioPage)
      .where(and(inArray(bioPage.userId, userIds), isNull(bioPage.teamId))),
    db
      .select({
        userId: qrcode.userId,
        qrCodeId: qrcode.id,
        title: qrcode.title,
        domain: link.domain,
        alias: link.alias,
        isQrCode: link.isQrCode,
        visits: count(),
      })
      .from(qrcode)
      .innerJoin(link, eq(link.id, qrcode.linkId))
      .innerJoin(linkVisit, eq(linkVisit.linkId, qrcode.linkId))
      .where(
        and(
          inArray(qrcode.userId, userIds),
          isNull(qrcode.teamId),
          liveLink(),
          visitedBetween(week.start, week.end),
        ),
      )
      .groupBy(qrcode.id),
  ]);
  const recentTips = new Map<string, Set<WeeklySummaryTip>>();
  for (const row of tips) {
    if (!row.tip) continue;
    const set = recentTips.get(row.userId) ?? new Set();
    set.add(row.tip);
    recentTips.set(row.userId, set);
  }
  return {
    recentTips,
    withScheduledReport: new Set(reports.map((row) => row.userId)),
    withBioPage: new Set(pages.map((row) => row.userId)),
    qrCodes,
  };
}

type SendSummary = (input: SendWeeklySummaryInput) => Promise<boolean>;

export type WeeklySummaryPreview = { userId: string; content: WeeklySummaryContent };

/**
 * Emails last week's click summary to every account whose personal links got at least 5 clicks
 * or that has a broken QR-code link, up to 300 per run, paced under Resend's rate limit. Each
 * send is claimed first by inserting the (user, week) row, so retried or overlapping runs never
 * send a week twice; a rejected send removes its claim so the next run retries it. The claim
 * records the email's "Try this" tip, so the next two weeks don't repeat it. `dryRun` returns the
 * recipients and contents in `previews` without claiming or sending.
 *
 * Reads raw visits: LinkVisitDailySummary is only written for visits past retention and holds
 * no country or source. The range is indexed (LinkVisit.createdAt) and the job runs weekly.
 */
export async function sendWeeklySummaries({
  now = new Date(),
  week = summaryWeek(now),
  send = sendWeeklySummaryEmail,
  maxSends = WEEKLY_SUMMARY_MAX_SENDS,
  sendIntervalMs = SEND_INTERVAL_MS,
  dryRun = false,
}: {
  now?: Date;
  week?: SummaryWeek;
  send?: SendSummary;
  maxSends?: number;
  sendIntervalMs?: number;
  dryRun?: boolean;
} = {}) {
  const counts = { candidates: 0, alreadySent: 0, sent: 0, skipped: 0, failed: 0 };
  const previews: WeeklySummaryPreview[] = [];

  // Accounts with a broken QR-code link get the summary in a quieter week too; one row each.
  const brokenQrUsers = new Set(
    (
      await db
        .selectDistinct({ userId: link.userId })
        .from(linkHealth)
        .innerJoin(link, eq(link.id, linkHealth.linkId))
        .where(brokenQrLink())
    ).map((row) => row.userId),
  );

  // One row per account with clicks, so the result is bounded by active accounts.
  const clickTotals = await db
    .select({ userId: link.userId, clicks: count(), automated: automatedVisitCount() })
    .from(linkVisit)
    .innerJoin(link, eq(link.id, linkVisit.linkId))
    .where(and(visitedBetween(week.start, week.end), personalLinks))
    .groupBy(link.userId)
    .having(
      or(
        gte(count(), WEEKLY_SUMMARY_MIN_CLICKS),
        brokenQrUsers.size ? inArray(link.userId, [...brokenQrUsers]) : undefined,
      ),
    );
  const withClicks = new Set(clickTotals.map((row) => row.userId));
  const totals = [
    ...clickTotals,
    ...[...brokenQrUsers].flatMap((userId) =>
      withClicks.has(userId) ? [] : [{ userId, clicks: 0, automated: 0 }],
    ),
  ].sort((a, b) => (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0));
  counts.candidates = totals.length;

  const claimed = new Set(
    (
      await db
        .select({ userId: weeklySummaryEmail.userId })
        .from(weeklySummaryEmail)
        .where(eq(weeklySummaryEmail.weekStart, week.key))
    ).map((row) => row.userId),
  );
  const pending = totals.filter((row) => !claimed.has(row.userId));
  counts.alreadySent = totals.length - pending.length;

  let lastSendAt = 0;
  let consecutiveFailures = 0;
  const done = () =>
    (dryRun ? previews.length : counts.sent) >= maxSends ||
    consecutiveFailures >= MAX_CONSECUTIVE_FAILURES;

  for (let offset = 0; offset < pending.length && !done(); offset += CHUNK_SIZE) {
    const chunk = pending.slice(offset, offset + CHUNK_SIZE);
    const clicksByUser = new Map(chunk.map((row) => [row.userId, row.clicks]));
    const automatedByUser = new Map(chunk.map((row) => [row.userId, row.automated]));

    const users = await db
      .select({
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
        banned: user.banned,
        restrictedAt: user.restrictedAt,
        deletedAt: user.deletedAt,
        productEmailsEnabled: user.productEmailsEnabled,
        weeklySummaryEnabled: user.weeklySummaryEnabled,
        monthlyEventCount: user.monthlyEventCount,
        lastEventCountReset: user.lastEventCountReset,
        heldEventCount: user.heldEventCount,
        droppedEventCount: user.droppedEventCount,
        eventTrackingPausedAt: user.eventTrackingPausedAt,
        planGracePlan: user.planGracePlan,
        planGraceEndsAt: user.planGraceEndsAt,
        planGraceReason: user.planGraceReason,
        subscription,
        emailSuppressed: isSuppressedSql(user.email).mapWith(isTrue),
      })
      .from(user)
      .leftJoin(subscription, eq(subscription.userId, user.id))
      .where(inArray(user.id, [...clicksByUser.keys()]))
      .orderBy(asc(user.id));

    const due = users.filter((row) =>
      isWeeklySummaryDue({
        ...row,
        clicks: clicksByUser.get(row.id) ?? 0,
        hasBrokenQrLink: brokenQrUsers.has(row.id),
      }),
    );
    counts.skipped += chunk.length - due.length;
    if (!due.length) continue;

    // Hidden history is only counted for Free accounts without an event-cap line.
    const eventLines = new Map<string, WeeklySummaryUpgrade>();
    const historyIds: string[] = [];
    const plans = new Map<string, Plan>();
    for (const row of due) {
      const plan = effectivePlan(row.subscription ?? undefined, row, now);
      plans.set(row.id, plan);
      const line = eventUpgradeLine({ ...row, plan }, now);
      if (line) eventLines.set(row.id, line);
      else if (plan === "free") historyIds.push(row.id);
    }
    const windowStart = freeAnalyticsWindowStart(now);

    // Grouped per chunk, never per account.
    const dueIds = due.map((row) => row.id);
    const forDue = (from: Date, to: Date) =>
      and(visitedBetween(from, to), personalLinks, inArray(link.userId, dueIds));
    const [previous, links, countries, referrers, olderVisits, olderArchived] = await Promise.all([
      db
        .select({ userId: link.userId, clicks: count(), automated: automatedVisitCount() })
        .from(linkVisit)
        .innerJoin(link, eq(link.id, linkVisit.linkId))
        .where(forDue(week.previousStart, week.start))
        .groupBy(link.userId),
      db
        .select({
          userId: link.userId,
          linkId: link.id,
          domain: link.domain,
          alias: link.alias,
          name: link.name,
          clicks: count(),
        })
        .from(linkVisit)
        .innerJoin(link, eq(link.id, linkVisit.linkId))
        .where(forDue(week.start, week.end))
        .groupBy(link.id),
      db
        .select({ userId: link.userId, country: linkVisit.country, clicks: count() })
        .from(linkVisit)
        .innerJoin(link, eq(link.id, linkVisit.linkId))
        .where(forDue(week.start, week.end))
        .groupBy(link.userId, linkVisit.country),
      db
        .select({ userId: link.userId, referer: linkVisit.referer, clicks: count() })
        .from(linkVisit)
        .innerJoin(link, eq(link.id, linkVisit.linkId))
        .where(forDue(week.start, week.end))
        .groupBy(link.userId, linkVisit.referer),
      // Clicks before the Free window, as the analytics overview counts them: raw visits plus
      // the daily summaries archived past retention. `windowStart` is a UTC midnight.
      historyIds.length
        ? db
            .select({ userId: link.userId, clicks: count() })
            .from(linkVisit)
            .innerJoin(link, eq(link.id, linkVisit.linkId))
            .where(
              and(
                lt(linkVisit.createdAt, windowStart),
                personalLinks,
                inArray(link.userId, historyIds),
              ),
            )
            .groupBy(link.userId)
        : [],
      historyIds.length
        ? db
            .select({
              userId: link.userId,
              clicks: sum(linkVisitDailySummary.clicks).mapWith(Number),
            })
            .from(linkVisitDailySummary)
            .innerJoin(link, eq(link.id, linkVisitDailySummary.linkId))
            .where(
              and(
                lt(linkVisitDailySummary.date, bucketKey(windowStart)),
                personalLinks,
                inArray(link.userId, historyIds),
              ),
            )
            .groupBy(link.userId)
        : [],
    ]);
    const brokenIds = dueIds.filter((id) => brokenQrUsers.has(id));
    const [broken, tryThisData] = await Promise.all([
      brokenIds.length ? loadBrokenQrLinks(brokenIds) : [],
      loadTryThisData(dueIds, week),
    ]);
    const previousHumanByUser = new Map(
      previous.map((row) => [row.userId, row.clicks - row.automated]),
    );
    const hiddenByUser = new Map<string, number>();
    for (const row of [...olderVisits, ...olderArchived]) {
      hiddenByUser.set(row.userId, (hiddenByUser.get(row.userId) ?? 0) + (row.clicks ?? 0));
    }

    for (const row of due) {
      if (done()) break;
      if (!row.email) continue;
      const clicks = clicksByUser.get(row.id) ?? 0;
      const attention = buildAttention(
        broken.filter((item) => item.userId === row.id),
        plans.get(row.id) ?? "free",
      );
      // Its links recovered since the run started, and the week is below the threshold.
      if (clicks < WEEKLY_SUMMARY_MIN_CLICKS && !attention) {
        counts.skipped++;
        continue;
      }
      const userLinks = links.filter((item) => item.userId === row.id);
      const userReferrers = referrers.filter((item) => item.userId === row.id);
      const upgrade = weeklySummaryUpgrade(
        eventLines.get(row.id) ?? null,
        hiddenByUser.get(row.id) ?? 0,
      );
      const content = buildWeeklySummaryContent({
        week,
        clicks,
        humanClicks: clicks - (automatedByUser.get(row.id) ?? 0),
        previousHumanClicks: previousHumanByUser.get(row.id) ?? 0,
        links: userLinks,
        countries: countries.filter((item) => item.userId === row.id),
        referrers: userReferrers,
        upgrade,
        attention,
        tryThis: selectTryThis({
          plan: plans.get(row.id) ?? "free",
          upgrade,
          attention,
          recentTips: tryThisData.recentTips.get(row.id) ?? new Set(),
          clicks,
          links: userLinks,
          referrers: userReferrers,
          hasScheduledReport: tryThisData.withScheduledReport.has(row.id),
          hasBioPage: tryThisData.withBioPage.has(row.id),
          qrCodes: tryThisData.qrCodes.filter((item) => item.userId === row.id),
        }),
      });

      if (dryRun) {
        previews.push({ userId: row.id, content });
        continue;
      }

      const [claim] = await db
        .insert(weeklySummaryEmail)
        .ignore()
        .values({ userId: row.id, weekStart: week.key, clicks, tip: content.tryThis?.tip ?? null });
      if (claim.affectedRows !== 1) {
        counts.alreadySent++;
        continue;
      }

      const wait = lastSendAt + sendIntervalMs - Date.now();
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      lastSendAt = Date.now();

      if (await send({ userId: row.id, email: row.email, content })) {
        counts.sent++;
        consecutiveFailures = 0;
        await db
          .update(weeklySummaryEmail)
          .set({ sentAt: new Date() })
          .where(
            and(eq(weeklySummaryEmail.userId, row.id), eq(weeklySummaryEmail.weekStart, week.key)),
          );
      } else {
        counts.failed++;
        consecutiveFailures++;
        await db
          .delete(weeklySummaryEmail)
          .where(
            and(
              eq(weeklySummaryEmail.userId, row.id),
              eq(weeklySummaryEmail.weekStart, week.key),
              isNull(weeklySummaryEmail.sentAt),
            ),
          );
      }
    }
  }

  if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
    log.warn(
      { ...counts, week: week.key },
      "weekly summaries stopped after repeated send failures",
    );
  }
  log.info({ ...counts, week: week.key, dryRun }, "weekly summaries processed");
  return { week: week.key, ...counts, previews };
}
