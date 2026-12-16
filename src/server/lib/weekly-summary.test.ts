import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import {
  buildAttention,
  buildWeeklySummaryContent,
  eventUpgradeLine,
  isWeeklySummaryDue,
  selectTryThis,
  sendWeeklySummaries,
  summaryWeek,
  summaryWeekStarting,
  weeklySummaryUpgrade,
  type BrokenQrLinkRow,
  type TryThisInput,
  type WeeklySummaryCandidate,
} from "./weekly-summary";

import type { SendWeeklySummaryInput } from "./notifications/weekly-summary";

// Monday 23 Nov 2026, the first scheduled run.
const NOW = new Date("2026-11-23T09:00:00Z");
const WEEK = summaryWeek(NOW);

describe("summaryWeek", () => {
  test("is the Monday-Sunday week before the current one, in UTC", () => {
    expect(WEEK.key).toBe("2026-11-16");
    expect(WEEK.start.toISOString()).toBe("2026-11-16T00:00:00.000Z");
    expect(WEEK.end.toISOString()).toBe("2026-11-23T00:00:00.000Z");
    expect(WEEK.previousStart.toISOString()).toBe("2026-11-09T00:00:00.000Z");
    expect(WEEK.label).toBe("16-22 Nov");
  });

  test("any time during a week picks the same previous week", () => {
    expect(summaryWeek(new Date("2026-11-23T00:00:00Z")).key).toBe("2026-11-16");
    expect(summaryWeek(new Date("2026-11-29T23:59:59Z")).key).toBe("2026-11-16");
    expect(summaryWeek(new Date("2026-11-30T00:00:00Z")).key).toBe("2026-11-23");
  });

  test("names both months when the week spans two", () => {
    expect(summaryWeek(new Date("2026-12-07T09:00:00Z")).label).toBe("30 Nov-6 Dec");
  });

  test("an explicit week must start on a Monday", () => {
    expect(summaryWeekStarting("2026-11-16")?.end.toISOString()).toBe("2026-11-23T00:00:00.000Z");
    expect(summaryWeekStarting("2026-11-17")).toBeNull();
    expect(summaryWeekStarting("2026-13-01")).toBeNull();
    expect(summaryWeekStarting("16/11/2026")).toBeNull();
  });
});

const due: WeeklySummaryCandidate = {
  email: "ama@example.com",
  banned: false,
  restrictedAt: null,
  deletedAt: null,
  productEmailsEnabled: true,
  weeklySummaryEnabled: true,
  emailSuppressed: false,
  clicks: 5,
  hasBrokenQrLink: false,
};

describe("isWeeklySummaryDue", () => {
  test("an account with at least 5 clicks and both settings on is due", () => {
    expect(isWeeklySummaryDue(due)).toBe(true);
    expect(isWeeklySummaryDue({ ...due, banned: null, clicks: 1_000 })).toBe(true);
  });

  test("under 5 clicks is not due", () => {
    expect(isWeeklySummaryDue({ ...due, clicks: 4 })).toBe(false);
  });

  test("a broken QR-code link makes a quieter week due, opt-outs and suppressions still apply", () => {
    expect(isWeeklySummaryDue({ ...due, clicks: 0, hasBrokenQrLink: true })).toBe(true);
    expect(isWeeklySummaryDue({ ...due, clicks: 2, hasBrokenQrLink: true })).toBe(true);
    const broken = { ...due, clicks: 0, hasBrokenQrLink: true };
    expect(isWeeklySummaryDue({ ...broken, weeklySummaryEnabled: false })).toBe(false);
    expect(isWeeklySummaryDue({ ...broken, productEmailsEnabled: false })).toBe(false);
    expect(isWeeklySummaryDue({ ...broken, emailSuppressed: true })).toBe(false);
    expect(isWeeklySummaryDue({ ...broken, banned: true })).toBe(false);
  });

  test("either unsubscribe excludes the account", () => {
    expect(isWeeklySummaryDue({ ...due, weeklySummaryEnabled: false })).toBe(false);
    expect(isWeeklySummaryDue({ ...due, productEmailsEnabled: false })).toBe(false);
  });

  test("suppressed, banned, restricted, deleted and address-less accounts are not due", () => {
    expect(isWeeklySummaryDue({ ...due, emailSuppressed: true })).toBe(false);
    expect(isWeeklySummaryDue({ ...due, banned: true })).toBe(false);
    expect(isWeeklySummaryDue({ ...due, restrictedAt: NOW })).toBe(false);
    expect(isWeeklySummaryDue({ ...due, deletedAt: NOW })).toBe(false);
    expect(isWeeklySummaryDue({ ...due, email: null })).toBe(false);
  });
});

describe("eventUpgradeLine", () => {
  const free = {
    plan: "free" as const,
    createdAt: new Date("2026-01-05T00:00:00Z"),
    monthlyEventCount: 0,
    lastEventCountReset: new Date("2026-11-01T00:00:05Z"),
    heldEventCount: 0,
    droppedEventCount: 0,
    eventTrackingPausedAt: null,
  };
  const paused = {
    ...free,
    monthlyEventCount: 1_000,
    droppedEventCount: 42,
    eventTrackingPausedAt: new Date("2026-11-12T10:00:00Z"),
  };

  test("shows this month's dropped visits for a paused Free account", () => {
    expect(eventUpgradeLine(paused, NOW)).toEqual({ reason: "paused", count: 42, held: 0 });
    // Nothing held or dropped: the usage line instead.
    expect(eventUpgradeLine({ ...paused, droppedEventCount: null }, NOW)).toEqual({
      reason: "cap",
      count: 1_000,
    });
  });

  test("counts held visits with the dropped ones and says how many are held", () => {
    const held = { ...paused, heldEventCount: 1_500, droppedEventCount: 0 };
    expect(eventUpgradeLine(held, NOW)).toEqual({ reason: "paused", count: 1_500, held: 1_500 });
    expect(eventUpgradeLine({ ...held, droppedEventCount: null }, NOW)).toEqual({
      reason: "paused",
      count: 1_500,
      held: 1_500,
    });
    expect(
      eventUpgradeLine({ ...held, heldEventCount: 10_000, droppedEventCount: 42 }, NOW),
    ).toEqual({ reason: "paused", count: 10_042, held: 10_000 });
  });

  test("shows usage from 60% of the Free cap", () => {
    expect(eventUpgradeLine({ ...free, monthlyEventCount: 600 }, NOW)).toEqual({
      reason: "cap",
      count: 600,
    });
    expect(eventUpgradeLine({ ...free, monthlyEventCount: 599 }, NOW)).toBeNull();
    expect(eventUpgradeLine({ ...free, monthlyEventCount: 1_200 }, NOW)).toEqual({
      reason: "cap",
      count: 1_000,
    });
  });

  test("a count or pause from an earlier month is stale", () => {
    const lastMonth = new Date("2026-10-30T00:00:00Z");
    expect(
      eventUpgradeLine({ ...free, monthlyEventCount: 900, lastEventCountReset: lastMonth }, NOW),
    ).toBeNull();
    expect(
      eventUpgradeLine(
        { ...paused, eventTrackingPausedAt: lastMonth, lastEventCountReset: lastMonth },
        NOW,
      ),
    ).toBeNull();
  });

  test("never for paid plans", () => {
    expect(eventUpgradeLine({ ...paused, plan: "pro" }, NOW)).toBeNull();
    expect(eventUpgradeLine({ ...free, plan: "pro", monthlyEventCount: 900 }, NOW)).toBeNull();
    expect(eventUpgradeLine({ ...free, plan: "ultra", monthlyEventCount: 900 }, NOW)).toBeNull();
  });
});

describe("weeklySummaryUpgrade", () => {
  test("the event-cap line wins, then hidden history, else no line", () => {
    const cap = { reason: "cap" as const, count: 700 };
    expect(weeklySummaryUpgrade(cap, 12)).toEqual(cap);
    expect(weeklySummaryUpgrade(null, 12)).toEqual({ reason: "history", count: 12 });
    expect(weeklySummaryUpgrade(null, 0)).toBeNull();
  });
});

describe("buildWeeklySummaryContent", () => {
  const links = [
    { domain: "ishortn.ink", alias: "a", name: null, clicks: 2 },
    { domain: "ishortn.ink", alias: "b", name: "Launch", clicks: 9 },
    { domain: "go.acme.com", alias: "c", name: null, clicks: 4 },
    { domain: "ishortn.ink", alias: "d", name: null, clicks: 4 },
  ];

  test("keeps the top 3 links by clicks, ties by short URL", () => {
    const content = buildWeeklySummaryContent({
      week: WEEK,
      clicks: 19,
      humanClicks: 17,
      previousHumanClicks: 7,
      links,
      countries: [],
      referrers: [],
      upgrade: null,
      attention: null,
      tryThis: null,
    });
    expect(content.topLinks).toEqual([
      { shortUrl: "ishortn.ink/b", name: "Launch", clicks: 9 },
      { shortUrl: "go.acme.com/c", name: null, clicks: 4 },
      { shortUrl: "ishortn.ink/d", name: null, clicks: 4 },
    ]);
    expect(content).toMatchObject({
      weekLabel: "16-22 Nov",
      clicks: 19,
      humanClicks: 17,
      previousHumanClicks: 7,
      topCountry: null,
      topSource: null,
      upgrade: null,
      attention: null,
    });
  });

  test("ignores unresolved countries", () => {
    const content = buildWeeklySummaryContent({
      week: WEEK,
      clicks: 10,
      humanClicks: 10,
      previousHumanClicks: 0,
      links,
      countries: [
        { country: "Unknown", clicks: 6 },
        { country: null, clicks: 1 },
        { country: "Ghana", clicks: 2 },
        { country: "Kenya", clicks: 1 },
      ],
      referrers: [],
      upgrade: { reason: "history", count: 3 },
      attention: null,
      tryThis: null,
    });
    expect(content.topCountry).toEqual({ name: "Ghana", clicks: 2 });
    expect(content.upgrade).toEqual({ reason: "history", count: 3 });
  });

  test("groups sources the way the analytics pages do", () => {
    const content = buildWeeklySummaryContent({
      week: WEEK,
      clicks: 10,
      humanClicks: 10,
      previousHumanClicks: 0,
      links,
      countries: [],
      referrers: [
        { referer: "instagram.com", clicks: 3 },
        { referer: null, clicks: 2 },
        { referer: "null", clicks: 1 },
        { referer: "direct", clicks: 2 },
        { referer: "https://www.instagram.com/p/123", clicks: 1 },
      ],
      upgrade: null,
      attention: null,
      tryThis: null,
    });
    // null, "null" and "direct" are one Direct row (5) and beat instagram.com (4).
    expect(content.topSource).toEqual({ name: "Direct", clicks: 5 });
  });
});

describe("buildAttention", () => {
  const row = (linkId: number, day: number, extra: Partial<BrokenQrLinkRow> = {}) => ({
    linkId,
    domain: "ishortn.ink",
    alias: `menu-${linkId}`,
    name: null,
    isQrCode: false,
    lastStatus: 404,
    lastError: null,
    brokenSince: new Date(Date.UTC(2026, 10, day)),
    total: 5,
    ...extra,
  });

  test("lists the 3 longest-broken links with their status and counts the rest", () => {
    const attention = buildAttention(
      [
        row(4, 14),
        row(2, 10, { name: "Table menu", isQrCode: true }),
        row(3, 12, { lastStatus: null, lastError: "dns_failure", name: "Untitled Link" }),
        row(1, 11),
      ],
      "pro",
    );
    expect(attention).toEqual({
      links: [
        {
          linkId: 2,
          alias: "menu-2",
          shortUrl: "ishortn.ink/menu-2",
          name: "Table menu",
          problem: "404 Not Found",
          brokenSince: new Date("2026-11-10T00:00:00Z"),
          qrCodeOnly: true,
        },
        {
          linkId: 1,
          alias: "menu-1",
          shortUrl: "ishortn.ink/menu-1",
          name: null,
          problem: "404 Not Found",
          brokenSince: new Date("2026-11-11T00:00:00Z"),
          qrCodeOnly: false,
        },
        {
          linkId: 3,
          alias: "menu-3",
          shortUrl: "ishortn.ink/menu-3",
          name: null,
          problem: "DNS lookup failed",
          brokenSince: new Date("2026-11-12T00:00:00Z"),
          qrCodeOnly: false,
        },
      ],
      moreCount: 2,
      showProAlerts: false,
    });
  });

  test("Free accounts get the Pro alerts line", () => {
    expect(buildAttention([row(1, 10, { total: 1 })], "free")).toMatchObject({
      moreCount: 0,
      showProAlerts: true,
    });
    expect(buildAttention([row(1, 10, { total: 1 })], "ultra")?.showProAlerts).toBe(false);
  });

  test("no broken links, no block", () => {
    expect(buildAttention([], "free")).toBeNull();
    expect(buildAttention([row(1, 10, { brokenSince: null })], "free")).toBeNull();
  });
});

describe("selectTryThis", () => {
  const weekLink = (linkId: number, clicks: number, name: string | null = null) => ({
    linkId,
    domain: "ishortn.ink",
    alias: `l${linkId}`,
    name,
    clicks,
  });
  const qrCode = (qrCodeId: number, visits: number, isQrCode = true) => ({
    qrCodeId,
    title: `Menu ${qrCodeId}`,
    domain: "ishortn.ink",
    alias: `q${qrCodeId}`,
    isQrCode,
    visits,
  });
  const base: TryThisInput = {
    plan: "pro",
    upgrade: null,
    attention: null,
    recentTips: new Set(),
    clicks: 20,
    links: [weekLink(1, 4), weekLink(2, 12, "Launch post"), weekLink(3, 4)],
    referrers: [{ referer: "direct", clicks: 20 }],
    hasScheduledReport: false,
    hasBioPage: false,
    qrCodes: [],
  };
  const select = (overrides: Partial<TryThisInput>) => selectTryThis({ ...base, ...overrides });
  const attention = { links: [], moreCount: 0, showProAlerts: false };

  test("a paid account with 3 clicked links and no schedule gets the report, for its top link", () => {
    expect(select({})).toEqual({
      tip: "scheduled_report",
      linkId: 2,
      activeLinks: 3,
      linkName: "Launch post",
    });
    expect(select({ plan: "ultra" })?.tip).toBe("scheduled_report");
  });

  test("the report names the short URL when the top link has no name", () => {
    expect(
      select({ links: [weekLink(1, 9, "Untitled Link"), weekLink(2, 1), weekLink(3, 1)] }),
    ).toMatchObject({ linkId: 1, linkName: "ishortn.ink/l1" });
    expect(select({ links: [weekLink(1, 9, "  "), weekLink(2, 1), weekLink(3, 1)] })).toMatchObject(
      { linkName: "ishortn.ink/l1" },
    );
  });

  test("the report needs 3 clicked links, a paid plan and no schedule", () => {
    expect(select({ links: base.links.slice(0, 2) })).toBeNull();
    expect(select({ plan: "free" })).toBeNull();
    expect(select({ hasScheduledReport: true })).toBeNull();
  });

  test("Linktree clicks suggest the import from 5, with the Free block limit on Free", () => {
    const referrers = (linktree: number) => [
      { referer: "lltrco.com", clicks: linktree - 1 },
      { referer: "https://linktr.ee/ama", clicks: 1 },
      { referer: "direct", clicks: 20 - linktree },
    ];
    expect(select({ plan: "free", referrers: referrers(4) })).toBeNull();
    expect(select({ plan: "free", referrers: referrers(5) })).toEqual({
      tip: "bio_page_linktree",
      clicks: 5,
      freePlan: true,
    });
    // A paid account with a schedule falls through to the bio rule.
    expect(select({ hasScheduledReport: true, referrers: referrers(6) })).toEqual({
      tip: "bio_page_linktree",
      clicks: 6,
      freePlan: false,
    });
    expect(select({ plan: "free", referrers: referrers(5), hasBioPage: true })).toBeNull();
  });

  test("social clicks suggest a bio page from 10 clicks and half the week", () => {
    const social = (instagram: number, total: number) =>
      select({
        plan: "free",
        clicks: total,
        referrers: [
          { referer: "instagram", clicks: instagram },
          { referer: "direct", clicks: total - instagram },
        ],
      });
    expect(social(9, 18)).toBeNull();
    expect(social(10, 20)).toEqual({ tip: "bio_page_social", percent: 50, source: "Instagram" });
    // 49% vs 50%.
    expect(social(49, 100)).toBeNull();
    expect(social(50, 100)).toMatchObject({ percent: 50 });
    expect(social(12, 20)).toMatchObject({ percent: 60, source: "Instagram" });
    // Floored, so a mostly social week never reads 100%.
    expect(social(199, 200)).toMatchObject({ percent: 99 });
  });

  test("the social source is named only when it has half the social clicks", () => {
    const mixed = (instagram: number, tiktok: number) =>
      select({
        plan: "free",
        clicks: 20,
        referrers: [
          { referer: "instagram.com", clicks: instagram },
          { referer: "tiktok", clicks: tiktok },
          { referer: "x.com", clicks: 20 - instagram - tiktok },
        ],
      });
    expect(mixed(10, 5)).toMatchObject({ source: "Instagram" });
    expect(mixed(9, 6)).toMatchObject({ source: "social apps" });
  });

  test("a scanned QR code suggests the print PDF, the most visited and then the newest", () => {
    const qrCodes = [qrCode(3, 5), qrCode(9, 5, false), qrCode(4, 2)];
    expect(select({ plan: "free", qrCodes })).toEqual({
      tip: "qr_pdf",
      qrCodeId: 9,
      qrCodeName: "Menu 9",
      visits: 5,
      scans: false,
    });
    expect(select({ plan: "free", qrCodes: [{ ...qrCode(3, 1), title: "" }] })).toEqual({
      tip: "qr_pdf",
      qrCodeId: 3,
      qrCodeName: "ishortn.ink/q3",
      visits: 1,
      scans: true,
    });
    expect(select({ plan: "free", qrCodes, attention })).toBeNull();
  });

  test("rules apply in order: report, bio page, QR PDF", () => {
    const all = {
      referrers: [{ referer: "linktr.ee", clicks: 20 }],
      qrCodes: [qrCode(1, 3)],
    };
    expect(select(all)?.tip).toBe("scheduled_report");
    expect(select({ ...all, hasScheduledReport: true })?.tip).toBe("bio_page_linktree");
    expect(select({ ...all, hasScheduledReport: true, hasBioPage: true })?.tip).toBe("qr_pdf");
  });

  test("a tip shown in the last two weeks falls through to the next rule", () => {
    const all = {
      referrers: [{ referer: "instagram", clicks: 20 }],
      qrCodes: [qrCode(1, 3)],
    };
    expect(select({ ...all, recentTips: new Set(["scheduled_report"]) })?.tip).toBe(
      "bio_page_social",
    );
    expect(
      select({ ...all, recentTips: new Set(["scheduled_report", "bio_page_social"]) })?.tip,
    ).toBe("qr_pdf");
    expect(
      select({ ...all, recentTips: new Set(["scheduled_report", "bio_page_social", "qr_pdf"]) }),
    ).toBeNull();
  });

  test("a paused Free account gets no line", () => {
    expect(
      select({
        plan: "free",
        upgrade: { reason: "paused", count: 40 },
        referrers: [{ referer: "instagram", clicks: 20 }],
        qrCodes: [qrCode(1, 3)],
      }),
    ).toBeNull();
    expect(
      select({ plan: "free", upgrade: { reason: "cap", count: 700 }, qrCodes: [qrCode(1, 3)] })
        ?.tip,
    ).toBe("qr_pdf");
  });
});

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
// Sends go through a recorder, so no email leaves the test.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("weekly summary job (MySQL)", () => {
  const PREFIX = "wks_test_";
  const ACTIVE = `${PREFIX}active`;
  const FEW = `${PREFIX}few`;
  const WEEKLY_OFF = `${PREFIX}weekly_off`;
  const PRODUCT_OFF = `${PREFIX}product_off`;
  const BOUNCED = `${PREFIX}bounced`;
  const TEAM_ONLY = `${PREFIX}team_only`;
  const PRO = `${PREFIX}pro`;
  const QR_FREE = `${PREFIX}qr_free`;
  const QR_PAID = `${PREFIX}qr_paid`;
  const QR_OFF = `${PREFIX}qr_off`;
  const USERS = [
    ACTIVE,
    FEW,
    WEEKLY_OFF,
    PRODUCT_OFF,
    BOUNCED,
    TEAM_ONLY,
    PRO,
    QR_FREE,
    QR_PAID,
    QR_OFF,
  ];
  const emailOf = (id: string) => `${id}@weekly-summary.test`;

  const inWeek = new Date("2026-11-18T12:00:00Z");
  const previousWeek = new Date("2026-11-11T12:00:00Z");

  let sent: SendWeeklySummaryInput[] = [];
  const record = async (input: SendWeeklySummaryInput) => {
    sent.push(input);
    return true;
  };
  const run = (options: Parameters<typeof sendWeeklySummaries>[0] = {}) =>
    sendWeeklySummaries({ now: NOW, send: record, sendIntervalMs: 0, ...options });

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, USERS));
    if (links.length) {
      const ids = links.map((row) => row.id);
      await db.delete(schema.linkVisit).where(inArray(schema.linkVisit.linkId, ids));
      await db.delete(schema.linkHealth).where(inArray(schema.linkHealth.linkId, ids));
    }
    await db.delete(schema.qrcode).where(inArray(schema.qrcode.userId, USERS));
    await db.delete(schema.link).where(inArray(schema.link.userId, USERS));
    await db
      .delete(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, USERS));
    await db.delete(schema.emailSuppression).where(inArray(schema.emailSuppression.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  async function addLink(userId: string, alias: string, teamId: number | null = null) {
    const [result] = await db.insert(schema.link).values({
      url: "https://example.com",
      alias: `${PREFIX}${alias}`,
      name: alias === "a1" ? "Launch post" : null,
      userId,
      teamId,
    });
    return result.insertId;
  }

  /** Marks the link's destination down since `brokenSince`, as the link-health job does. */
  async function breakLink(linkId: number, brokenSince: Date) {
    await db.insert(schema.linkHealth).values({
      linkId,
      lastCheckedAt: NOW,
      lastStatus: 404,
      consecutiveFailures: 2,
      brokenSince,
      alertedAt: NOW,
    });
  }

  async function addQrCode(userId: string, linkId: number) {
    await db.insert(schema.qrcode).values({
      userId,
      linkId,
      contentType: "link",
      content: "https://example.com",
      patternStyle: "square",
      cornerStyle: "square",
      color: "#000000",
    });
  }

  /** Accounts below the click threshold with broken links, on a QR code or not. */
  async function addBrokenQrLinks() {
    // Below the click threshold, with a broken link that a QR code encodes.
    const qf1 = await addLink(QR_FREE, "qf1");
    await addVisits(qf1, 2, inWeek);
    await addQrCode(QR_FREE, qf1);
    await breakLink(qf1, new Date("2026-11-12T06:00:00Z"));
    // No clicks; the QR code's own link is broken.
    const qp1 = await addLink(QR_PAID, "qp1");
    await db
      .update(schema.link)
      .set({ isQrCode: true })
      .where(inArray(schema.link.id, [qp1]));
    await addQrCode(QR_PAID, qp1);
    await breakLink(qp1, new Date("2026-11-20T06:00:00Z"));
    // Opted out of the summary: the broken QR link doesn't override that.
    const qo1 = await addLink(QR_OFF, "qo1");
    await addQrCode(QR_OFF, qo1);
    await breakLink(qo1, new Date("2026-11-12T06:00:00Z"));
    // A broken link without a QR code doesn't lower the threshold.
    const fewLinks = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, [FEW]));
    await breakLink(fewLinks[0]!.id, new Date("2026-11-12T06:00:00Z"));
  }

  async function addVisits(
    linkId: number,
    total: number,
    createdAt: Date,
    visit: { country?: string; referer?: string } = {},
  ) {
    await db
      .insert(schema.linkVisit)
      .values(Array.from({ length: total }, () => ({ linkId, createdAt, ...visit })));
  }

  beforeEach(async () => {
    await cleanup();
    sent = [];
    await db.insert(schema.user).values(
      USERS.map((id) => ({
        id,
        email: emailOf(id),
        name: "Ama Mensah",
        productEmailsEnabled: id !== PRODUCT_OFF,
        weeklySummaryEnabled: id !== WEEKLY_OFF && id !== QR_OFF,
        heldEventCount: id === ACTIVE ? 30 : 0,
        droppedEventCount: id === ACTIVE ? 42 : 0,
        eventTrackingPausedAt: id === ACTIVE ? new Date("2026-11-12T10:00:00Z") : null,
        // An active lapse grace keeps the paid plan, without a subscription row.
        planGracePlan: id === QR_PAID ? ("pro" as const) : null,
        planGraceEndsAt: id === QR_PAID ? new Date("2026-12-31") : null,
      })),
    );

    const a1 = await addLink(ACTIVE, "a1");
    const a2 = await addLink(ACTIVE, "a2");
    await addVisits(a1, 5, inWeek, { country: "Ghana", referer: "instagram.com" });
    await addVisits(a2, 3, inWeek, { country: "Kenya", referer: "direct" });
    // Edges: the first instant of the week counts, the first instant of this week doesn't.
    await addVisits(a2, 1, WEEK.start, { country: "Kenya", referer: "direct" });
    await addVisits(a2, 4, WEEK.end, { country: "Kenya", referer: "direct" });
    await addVisits(a1, 3, previousWeek);

    await addVisits(await addLink(FEW, "f1"), 4, inWeek);
    await addVisits(await addLink(WEEKLY_OFF, "w1"), 6, inWeek);
    await addVisits(await addLink(PRODUCT_OFF, "p1"), 6, inWeek);
    await addVisits(await addLink(BOUNCED, "b1"), 6, inWeek);
    await addVisits(await addLink(TEAM_ONLY, "t1", 999_999), 9, inWeek);
    await addVisits(await addLink(PRO, "r1"), 5, inWeek, { country: "Unknown" });

    await db.insert(schema.emailSuppression).values({
      email: emailOf(BOUNCED),
      type: "bounced",
      userId: BOUNCED,
      lastEventAt: NOW,
    });
  });

  afterAll(cleanup);

  test("emails only accounts with 5+ personal clicks that haven't opted out", async () => {
    const result = await run();

    expect(sent.map((item) => item.userId).sort()).toEqual([ACTIVE, PRO].sort());
    expect(result).toMatchObject({ week: "2026-11-16", sent: 2, failed: 0 });
  });

  test("a broken QR link sends the summary below the click threshold, unless opted out", async () => {
    await addBrokenQrLinks();
    const result = await run();

    expect(sent.map((item) => item.userId).sort()).toEqual([ACTIVE, PRO, QR_FREE, QR_PAID].sort());
    expect(result).toMatchObject({ sent: 4, failed: 0 });
  });

  test("lists broken QR links with the Pro line for Free accounts only", async () => {
    await addBrokenQrLinks();
    await run();
    const content = (id: string) => sent.find((item) => item.userId === id)?.content;

    expect(content(QR_FREE)).toMatchObject({ clicks: 2 });
    expect(content(QR_FREE)?.attention).toEqual({
      links: [
        {
          linkId: expect.any(Number),
          alias: `${PREFIX}qf1`,
          shortUrl: `ishortn.ink/${PREFIX}qf1`,
          name: null,
          problem: "404 Not Found",
          brokenSince: new Date("2026-11-12T06:00:00Z"),
          qrCodeOnly: false,
        },
      ],
      moreCount: 0,
      showProAlerts: true,
    });
    expect(content(QR_PAID)).toMatchObject({
      clicks: 0,
      attention: { links: [{ qrCodeOnly: true }], moreCount: 0, showProAlerts: false },
    });
    expect(content(ACTIVE)?.attention).toBeNull();
    expect(content(PRO)?.attention).toBeNull();
  });

  test("shows the first 3 broken QR links and counts the rest", async () => {
    await addBrokenQrLinks();
    for (const [index, day] of [13, 14, 15, 11].entries()) {
      const id = await addLink(QR_FREE, `qfx${index}`);
      await addQrCode(QR_FREE, id);
      await breakLink(id, new Date(Date.UTC(2026, 10, day)));
    }
    const preview = await run({ dryRun: true });
    const attention = preview.previews.find((item) => item.userId === QR_FREE)?.content.attention;

    expect(attention?.links.map((item) => item.alias)).toEqual([
      `${PREFIX}qfx3`,
      `${PREFIX}qf1`,
      `${PREFIX}qfx0`,
    ]);
    expect(attention?.moreCount).toBe(2);
  });

  test("an archived or recovered link no longer makes a quiet week due", async () => {
    await addBrokenQrLinks();
    await db
      .update(schema.link)
      .set({ archived: true })
      .where(inArray(schema.link.userId, [QR_FREE]));
    expect((await run({ dryRun: true })).previews.map((item) => item.userId)).not.toContain(
      QR_FREE,
    );

    const ids = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, [QR_PAID]));
    await db.delete(schema.linkHealth).where(
      inArray(
        schema.linkHealth.linkId,
        ids.map((row) => row.id),
      ),
    );
    const preview = await run({ dryRun: true });
    expect(preview.previews.map((item) => item.userId).sort()).toEqual([ACTIVE, PRO].sort());
  });

  test("builds the content from the week's clicks", async () => {
    await run();
    const active = sent.find((item) => item.userId === ACTIVE);

    expect(active?.email).toBe(emailOf(ACTIVE));
    expect(active?.content).toEqual({
      weekLabel: "16-22 Nov",
      clicks: 9,
      humanClicks: 9,
      previousHumanClicks: 3,
      topLinks: [
        { shortUrl: `ishortn.ink/${PREFIX}a1`, name: "Launch post", clicks: 5 },
        { shortUrl: `ishortn.ink/${PREFIX}a2`, name: null, clicks: 4 },
      ],
      topCountry: { name: "Ghana", clicks: 5 },
      topSource: { name: "Instagram", clicks: 5 },
      upgrade: { reason: "paused", count: 72, held: 30 },
      attention: null,
      tryThis: null,
    });
    expect(sent.find((item) => item.userId === PRO)?.content.topCountry).toBeNull();
  });

  test("a Free account without a cap line gets its hidden older clicks, else no line", async () => {
    const upgradeOf = async () =>
      (await run({ dryRun: true })).previews.find((item) => item.userId === PRO)?.content.upgrade;
    expect(await upgradeOf()).toBeNull();

    const [{ id: proLink }] = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, [PRO]));
    // Before the Free window (17 Nov for a 23 Nov run): raw visits plus an archived day.
    await addVisits(proLink, 2, previousWeek);
    await db
      .insert(schema.linkVisitDailySummary)
      .values({ linkId: proLink, date: "2026-09-01", clicks: 10, uniqueClicks: 4 });
    try {
      expect(await upgradeOf()).toEqual({ reason: "history", count: 12 });

      await db
        .update(schema.user)
        .set({ monthlyEventCount: 700, lastEventCountReset: new Date("2026-11-01T00:00:00Z") })
        .where(inArray(schema.user.id, [PRO]));
      expect(await upgradeOf()).toEqual({ reason: "cap", count: 700 });
    } finally {
      await db
        .delete(schema.linkVisitDailySummary)
        .where(inArray(schema.linkVisitDailySummary.linkId, [proLink]));
    }
  });

  test("leads with human clicks; recipients and the logged clicks stay on all clicks", async () => {
    const [{ id: a1 }] = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(eq(schema.link.alias, `${PREFIX}a1`));
    const [{ id: f1 }] = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(eq(schema.link.alias, `${PREFIX}f1`));
    await db.insert(schema.linkVisit).values([
      { linkId: a1, createdAt: inWeek, automated: true },
      { linkId: a1, createdAt: inWeek, automated: true },
      // Recorded before classification: the parsed fields decide.
      { linkId: a1, createdAt: previousWeek, browser: "Unknown", os: "Unknown" },
      { linkId: a1, createdAt: previousWeek, browser: "Chrome", os: "Windows" },
      // FEW reaches the 5-click threshold only with an automated click.
      { linkId: f1, createdAt: inWeek, automated: true },
    ]);
    await run();
    const content = (id: string) => sent.find((item) => item.userId === id)?.content;

    expect(sent.map((item) => item.userId).sort()).toEqual([ACTIVE, FEW, PRO].sort());
    expect(content(ACTIVE)).toMatchObject({ clicks: 11, humanClicks: 9, previousHumanClicks: 4 });
    expect(content(FEW)).toMatchObject({ clicks: 5, humanClicks: 4 });
    const rows = await db
      .select({
        userId: schema.weeklySummaryEmail.userId,
        clicks: schema.weeklySummaryEmail.clicks,
      })
      .from(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, [ACTIVE, FEW]));
    expect(rows.sort((a, b) => a.userId.localeCompare(b.userId))).toEqual(
      [
        { userId: ACTIVE, clicks: 11 },
        { userId: FEW, clicks: 5 },
      ].sort((a, b) => a.userId.localeCompare(b.userId)),
    );
  });

  test("a dry run lists the recipients without claiming or sending", async () => {
    const preview = await run({ dryRun: true });

    expect(sent).toEqual([]);
    expect(preview.previews.map((item) => item.userId).sort()).toEqual([ACTIVE, PRO].sort());
    expect(
      await db
        .select()
        .from(schema.weeklySummaryEmail)
        .where(inArray(schema.weeklySummaryEmail.userId, USERS)),
    ).toEqual([]);
  });

  test("re-running the same week sends nothing new and logs each send", async () => {
    await run();
    const second = await run({ now: new Date(NOW.getTime() + 60 * 60 * 1000) });

    expect(sent).toHaveLength(2);
    expect(second).toMatchObject({ sent: 0, alreadySent: 2 });

    const rows = await db
      .select()
      .from(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, USERS));
    expect(rows.map((row) => [row.userId, row.weekStart, row.clicks]).sort()).toEqual(
      [
        [ACTIVE, "2026-11-16", 9],
        [PRO, "2026-11-16", 5],
      ].sort(),
    );
    expect(rows.every((row) => row.sentAt !== null)).toBe(true);
  });

  test("a rejected send is retried on the next run", async () => {
    const reject = async (input: SendWeeklySummaryInput) => {
      sent.push(input);
      return false;
    };

    expect(await run({ send: reject })).toMatchObject({ sent: 0, failed: 2 });
    expect(await run()).toMatchObject({ sent: 2, failed: 0 });
    expect(await run()).toMatchObject({ sent: 0 });
    expect(sent).toHaveLength(4);
  });

  test("a run stops at the send cap and the next run picks up the rest", async () => {
    expect(await run({ maxSends: 1 })).toMatchObject({ sent: 1 });
    expect(await run({ maxSends: 1 })).toMatchObject({ sent: 1, alreadySent: 1 });
    expect(await run({ maxSends: 1 })).toMatchObject({ sent: 0, alreadySent: 2 });
    expect(sent.map((item) => item.userId).sort()).toEqual([ACTIVE, PRO].sort());
  });
});

describe.skipIf(!testDatabaseUrl)("weekly summary Try this (MySQL)", () => {
  const PREFIX = "wkt_test_";
  const T_PRO = `${PREFIX}pro`;
  const T_FREE = `${PREFIX}free`;
  const T_IG = `${PREFIX}ig`;
  const T_LT_FREE = `${PREFIX}lt_free`;
  const T_LT_PRO = `${PREFIX}lt_pro`;
  const T_BIO = `${PREFIX}bio`;
  const T_QR = `${PREFIX}qr`;
  const T_PAUSED = `${PREFIX}paused`;
  const USERS = [T_PRO, T_FREE, T_IG, T_LT_FREE, T_LT_PRO, T_BIO, T_QR, T_PAUSED];
  const PAID = new Set([T_PRO, T_LT_PRO]);
  const inWeek = new Date("2026-11-18T12:00:00Z");

  let sent: SendWeeklySummaryInput[] = [];
  const record = async (input: SendWeeklySummaryInput) => {
    sent.push(input);
    return true;
  };
  const run = (options: Parameters<typeof sendWeeklySummaries>[0] = {}) =>
    sendWeeklySummaries({ now: NOW, send: record, sendIntervalMs: 0, ...options });
  const tryThisOf = async (userId: string) =>
    (await run({ dryRun: true })).previews.find((item) => item.userId === userId)?.content.tryThis;

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, USERS));
    if (links.length) {
      const ids = links.map((row) => row.id);
      await db.delete(schema.linkVisit).where(inArray(schema.linkVisit.linkId, ids));
      await db.delete(schema.linkHealth).where(inArray(schema.linkHealth.linkId, ids));
    }
    await db.delete(schema.qrcode).where(inArray(schema.qrcode.userId, USERS));
    await db.delete(schema.link).where(inArray(schema.link.userId, USERS));
    await db.delete(schema.bioPage).where(inArray(schema.bioPage.userId, USERS));
    await db.delete(schema.scheduledReport).where(inArray(schema.scheduledReport.userId, USERS));
    await db
      .delete(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  async function addLink(userId: string, alias: string, extra: { isQrCode?: boolean } = {}) {
    const [result] = await db.insert(schema.link).values({
      url: "https://example.com",
      alias: `${PREFIX}${alias}`,
      name: alias.endsWith("top") ? "Top link" : null,
      userId,
      ...extra,
    });
    return result.insertId;
  }

  async function addVisits(linkId: number, total: number, referer = "direct") {
    await db
      .insert(schema.linkVisit)
      .values(Array.from({ length: total }, () => ({ linkId, createdAt: inWeek, referer })));
  }

  async function addQrCode(userId: string, linkId: number, title: string) {
    const [result] = await db.insert(schema.qrcode).values({
      userId,
      linkId,
      title,
      contentType: "link",
      content: "https://example.com",
      patternStyle: "square",
      cornerStyle: "square",
      color: "#000000",
    });
    return result.insertId;
  }

  /** Three links with clicks; `referer` on all of them. */
  async function addThreeLinks(userId: string, referer = "direct") {
    await addVisits(await addLink(userId, `${userId.slice(PREFIX.length)}_top`), 6, referer);
    await addVisits(await addLink(userId, `${userId.slice(PREFIX.length)}_b`), 3, referer);
    await addVisits(await addLink(userId, `${userId.slice(PREFIX.length)}_c`), 3, referer);
  }

  let qrHiddenId = 0;

  beforeEach(async () => {
    await cleanup();
    sent = [];
    await db.insert(schema.user).values(
      USERS.map((id) => ({
        id,
        email: `${id}@weekly-summary.test`,
        name: "Ama Mensah",
        planGracePlan: PAID.has(id) ? ("pro" as const) : null,
        planGraceEndsAt: PAID.has(id) ? new Date("2026-12-31") : null,
        droppedEventCount: id === T_PAUSED ? 40 : 0,
        eventTrackingPausedAt: id === T_PAUSED ? new Date("2026-11-12T10:00:00Z") : null,
      })),
    );

    await addThreeLinks(T_PRO, "instagram");
    await addThreeLinks(T_FREE);

    const ig = await addLink(T_IG, "ig1");
    await addVisits(ig, 12, "instagram");
    await addVisits(ig, 8);

    const ltFree = await addLink(T_LT_FREE, "ltf1");
    await addVisits(ltFree, 6, "lltrco.com");
    const ltPro = await addLink(T_LT_PRO, "ltp1");
    await addVisits(ltPro, 6, "lltrco.com");

    const bio = await addLink(T_BIO, "bio1");
    await addVisits(bio, 20, "instagram");
    await db.insert(schema.bioPage).values({ userId: T_BIO, slug: `${PREFIX}bio` });

    // A shared link with 6 visits and a QR code's own link with 8: the latter is the target.
    const shared = await addLink(T_QR, "qrs");
    await addVisits(shared, 6);
    await addQrCode(T_QR, shared, "Flyer");
    const hidden = await addLink(T_QR, "qrh", { isQrCode: true });
    await addVisits(hidden, 8);
    qrHiddenId = await addQrCode(T_QR, hidden, "Table menu");

    const paused = await addLink(T_PAUSED, "p1");
    await addVisits(paused, 20, "instagram");
  });

  afterAll(cleanup);

  test("a Pro account with 3 clicked links and no schedule gets the report; the tip is recorded", async () => {
    await run();
    const content = sent.find((item) => item.userId === T_PRO)?.content;
    expect(content?.tryThis).toMatchObject({
      tip: "scheduled_report",
      activeLinks: 3,
      linkName: "Top link",
    });

    const rows = await db
      .select({ userId: schema.weeklySummaryEmail.userId, tip: schema.weeklySummaryEmail.tip })
      .from(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, USERS));
    expect(Object.fromEntries(rows.map((row) => [row.userId, row.tip]))).toEqual({
      [T_PRO]: "scheduled_report",
      [T_FREE]: null,
      [T_IG]: "bio_page_social",
      [T_LT_FREE]: "bio_page_linktree",
      [T_LT_PRO]: "bio_page_linktree",
      [T_BIO]: null,
      [T_QR]: "qr_pdf",
      [T_PAUSED]: null,
    });
  });

  test("a Free account with the same links doesn't get the report", async () => {
    expect(await tryThisOf(T_FREE)).toBeNull();
  });

  test("12 of 20 clicks from Instagram suggests a bio page, unless the account has one", async () => {
    expect(await tryThisOf(T_IG)).toEqual({
      tip: "bio_page_social",
      percent: 60,
      source: "Instagram",
    });
    expect(await tryThisOf(T_BIO)).toBeNull();
  });

  test("Linktree clicks suggest the import, with the Free plan flagged", async () => {
    const preview = await run({ dryRun: true });
    const tryThis = (id: string) => preview.previews.find((item) => item.userId === id)?.content;
    expect(tryThis(T_LT_FREE)?.tryThis).toEqual({
      tip: "bio_page_linktree",
      clicks: 6,
      freePlan: true,
    });
    expect(tryThis(T_LT_PRO)?.tryThis).toEqual({
      tip: "bio_page_linktree",
      clicks: 6,
      freePlan: false,
    });
  });

  test("a scanned QR code suggests the PDF for the most-scanned code, not when one is broken", async () => {
    expect(await tryThisOf(T_QR)).toEqual({
      tip: "qr_pdf",
      qrCodeId: qrHiddenId,
      qrCodeName: "Table menu",
      visits: 8,
      scans: true,
    });

    const broken = await addLink(T_QR, "qrx");
    await addQrCode(T_QR, broken, "Poster");
    await db.insert(schema.linkHealth).values({
      linkId: broken,
      lastCheckedAt: NOW,
      lastStatus: 404,
      consecutiveFailures: 2,
      brokenSince: new Date("2026-11-12T06:00:00Z"),
      alertedAt: NOW,
    });
    const preview = await run({ dryRun: true });
    const content = preview.previews.find((item) => item.userId === T_QR)?.content;
    expect(content?.attention).not.toBeNull();
    expect(content?.tryThis).toBeNull();
  });

  test("a paused Free account gets no line", async () => {
    expect(await tryThisOf(T_PAUSED)).toBeNull();
  });

  test("a tip from either of the 2 previous weeks is skipped and the next rule applies", async () => {
    const shown = (weekStart: string) =>
      db
        .insert(schema.weeklySummaryEmail)
        .values({ userId: T_PRO, weekStart, clicks: 9, tip: "scheduled_report", sentAt: NOW });

    // Three weeks back doesn't count.
    await shown("2026-10-26");
    expect((await tryThisOf(T_PRO))?.tip).toBe("scheduled_report");

    await shown("2026-11-02");
    expect(await tryThisOf(T_PRO)).toEqual({
      tip: "bio_page_social",
      percent: 100,
      source: "Instagram",
    });

    await db
      .delete(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, [T_PRO]));
    await shown("2026-11-09");
    expect((await tryThisOf(T_PRO))?.tip).toBe("bio_page_social");
  });

  test("a schedule already set up falls through to the next rule", async () => {
    await db.insert(schema.scheduledReport).values({
      userId: T_PRO,
      targetType: "link",
      targetId: 1,
      frequency: "weekly",
      recipients: ["client@example.com"],
    });
    expect((await tryThisOf(T_PRO))?.tip).toBe("bio_page_social");
  });

  test("a dry run returns the tip without recording it", async () => {
    const preview = await run({ dryRun: true });
    expect(
      Object.fromEntries(preview.previews.map((item) => [item.userId, item.content.tryThis?.tip])),
    ).toMatchObject({ [T_PRO]: "scheduled_report", [T_IG]: "bio_page_social", [T_QR]: "qr_pdf" });
    expect(sent).toEqual([]);
    expect(
      await db
        .select()
        .from(schema.weeklySummaryEmail)
        .where(inArray(schema.weeklySummaryEmail.userId, USERS)),
    ).toEqual([]);
  });
});
