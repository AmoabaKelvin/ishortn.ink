import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { ACTIVE_PROMO } from "@/lib/billing/promo";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import {
  isPausedReminderDue,
  sendEventsPausedReminders,
  type PausedReminderCandidate,
} from "./events-paused-reminder";

import type { SendEventsPausedReminderInput } from "./notifications/events-paused-reminder";

const HOUR = 60 * 60 * 1000;
const NOW = new Date("2026-12-09T12:00:00Z");
const PAUSED_AT = new Date("2026-12-05T08:00:00Z");

const due: PausedReminderCandidate = {
  email: "paused@example.com",
  plan: "free",
  subscriptionMode: "checkout",
  banned: false,
  restrictedAt: null,
  deletedAt: null,
  productEmailsEnabled: true,
  emailSuppressed: false,
  heldEventCount: 0,
  droppedEventCount: 2_694,
  eventTrackingPausedAt: PAUSED_AT,
  pausedReminderSentAt: null,
  promoNoticeSentFor: null,
  lastWeeklySummaryAt: null,
};

describe("isPausedReminderDue", () => {
  test("a Free account paused 72+ hours ago with 100+ dropped clicks is due", () => {
    expect(isPausedReminderDue(due, null, NOW)).toBe(true);
    expect(isPausedReminderDue({ ...due, banned: null }, null, NOW)).toBe(true);
    expect(isPausedReminderDue({ ...due, droppedEventCount: 100 }, null, NOW)).toBe(true);
    const exactly72h = new Date(NOW.getTime() - 72 * HOUR);
    expect(isPausedReminderDue({ ...due, eventTrackingPausedAt: exactly72h }, null, NOW)).toBe(
      true,
    );
  });

  test("a pause under 72 hours old, from an earlier month, or under 100 dropped is not due", () => {
    const recent = new Date(NOW.getTime() - 71 * HOUR);
    const november = new Date("2026-11-30T23:59:59Z");
    expect(isPausedReminderDue({ ...due, eventTrackingPausedAt: recent }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, eventTrackingPausedAt: november }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, eventTrackingPausedAt: null }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, droppedEventCount: 99 }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, droppedEventCount: null }, null, NOW)).toBe(false);
  });

  test("held and dropped clicks count together towards the 100", () => {
    const held = { ...due, droppedEventCount: 0 };
    expect(isPausedReminderDue({ ...held, heldEventCount: 2_694 }, null, NOW)).toBe(true);
    expect(isPausedReminderDue({ ...held, heldEventCount: 100 }, null, NOW)).toBe(true);
    expect(isPausedReminderDue({ ...held, heldEventCount: 99 }, null, NOW)).toBe(false);
    expect(
      isPausedReminderDue({ ...due, heldEventCount: 60, droppedEventCount: 40 }, null, NOW),
    ).toBe(true);
    expect(
      isPausedReminderDue({ ...due, heldEventCount: 60, droppedEventCount: 39 }, null, NOW),
    ).toBe(false);
    expect(
      isPausedReminderDue({ ...due, heldEventCount: 99, droppedEventCount: null }, null, NOW),
    ).toBe(false);
  });

  test("one reminder per month", () => {
    const thisMonth = new Date("2026-12-08T10:00:00Z");
    const lastMonth = new Date("2026-11-12T10:00:00Z");
    expect(isPausedReminderDue({ ...due, pausedReminderSentAt: thisMonth }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, pausedReminderSentAt: lastMonth }, null, NOW)).toBe(true);
  });

  test("paid accounts and upgrades that aren't a new checkout are not due", () => {
    expect(isPausedReminderDue({ ...due, plan: "pro" }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, subscriptionMode: "resume" }, null, NOW)).toBe(false);
  });

  test("banned, restricted, deleted, opted-out, suppressed and address-less accounts are not due", () => {
    const at = new Date("2026-12-06T00:00:00Z");
    expect(isPausedReminderDue({ ...due, banned: true }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, restrictedAt: at }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, deletedAt: at }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, productEmailsEnabled: false }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, emailSuppressed: true }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, email: null }, null, NOW)).toBe(false);
  });

  test("not within 24 hours of a weekly summary", () => {
    const summary = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * HOUR);
    expect(isPausedReminderDue({ ...due, lastWeeklySummaryAt: summary(3) }, null, NOW)).toBe(false);
    expect(isPausedReminderDue({ ...due, lastWeeklySummaryAt: summary(25) }, null, NOW)).toBe(true);
  });

  test("not while the account has the running promo's paused notice", () => {
    const sent = { ...due, promoNoticeSentFor: ACTIVE_PROMO.code };
    expect(isPausedReminderDue(sent, ACTIVE_PROMO, NOW)).toBe(false);
    expect(isPausedReminderDue(sent, null, NOW)).toBe(true);
  });
});

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
// Sends go through a recorder, so no email leaves the test.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("events paused reminder job (MySQL)", () => {
  const PREFIX = "epr_test_";
  const PAUSED = `${PREFIX}paused`;
  const RECENT = `${PREFIX}recent`;
  const FEW_DROPPED = `${PREFIX}few_dropped`;
  const PRO = `${PREFIX}pro`;
  const LAST_MONTH = `${PREFIX}last_month`;
  const BANNED = `${PREFIX}banned`;
  const RESTRICTED = `${PREFIX}restricted`;
  const DELETED = `${PREFIX}deleted`;
  const OPTED_OUT = `${PREFIX}opted_out`;
  const BOUNCED = `${PREFIX}bounced`;
  const SUMMARISED = `${PREFIX}summarised`;
  const REMINDED = `${PREFIX}reminded`;
  const HELD = `${PREFIX}held`;
  const HELD_DROPPED = `${PREFIX}held_dropped`;
  const FEW_HELD = `${PREFIX}few_held`;
  const USERS = [
    PAUSED,
    RECENT,
    FEW_DROPPED,
    PRO,
    LAST_MONTH,
    BANNED,
    RESTRICTED,
    DELETED,
    OPTED_OUT,
    BOUNCED,
    SUMMARISED,
    REMINDED,
    HELD,
    HELD_DROPPED,
    FEW_HELD,
  ];
  const emailOf = (id: string) => `${id}@events-paused-reminder.test`;

  let sent: SendEventsPausedReminderInput[] = [];
  const record = async (input: SendEventsPausedReminderInput) => {
    sent.push(input);
    return true;
  };

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    await db.delete(schema.emailSuppression).where(inArray(schema.emailSuppression.userId, USERS));
    await db.delete(schema.subscription).where(inArray(schema.subscription.userId, USERS));
    await db
      .delete(schema.weeklySummaryEmail)
      .where(inArray(schema.weeklySummaryEmail.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    sent = [];
    const row = (id: string, droppedEventCount = 2_694) => ({
      id,
      email: emailOf(id),
      monthlyEventCount: 1000,
      droppedEventCount,
      eventTrackingPausedAt: PAUSED_AT,
    });
    await db
      .insert(schema.user)
      .values([
        row(PAUSED),
        { ...row(RECENT), eventTrackingPausedAt: new Date(NOW.getTime() - 10 * HOUR) },
        row(FEW_DROPPED, 99),
        row(PRO),
        { ...row(LAST_MONTH), eventTrackingPausedAt: new Date("2026-11-20T08:00:00Z") },
        { ...row(BANNED), banned: true },
        { ...row(RESTRICTED), restrictedAt: PAUSED_AT },
        { ...row(DELETED), deletedAt: PAUSED_AT },
        { ...row(OPTED_OUT), productEmailsEnabled: false },
        row(BOUNCED),
        row(SUMMARISED),
        { ...row(REMINDED), pausedReminderSentAt: new Date("2026-12-08T10:00:00Z") },
        { ...row(HELD, 0), heldEventCount: 2_000 },
        { ...row(HELD_DROPPED, 40), heldEventCount: 60 },
        { ...row(FEW_HELD, 39), heldEventCount: 60 },
      ]);
    await db.insert(schema.subscription).values({
      userId: PRO,
      subscriptionId: 43,
      status: "active",
      plan: "pro",
    });
    await db.insert(schema.emailSuppression).values({
      email: emailOf(BOUNCED),
      type: "bounced",
      userId: BOUNCED,
      lastEventAt: PAUSED_AT,
    });
    await db.insert(schema.weeklySummaryEmail).values({
      userId: SUMMARISED,
      weekStart: "2026-11-30",
      clicks: 1200,
      createdAt: new Date(NOW.getTime() - 2 * HOUR),
    });
  });

  afterAll(cleanup);

  test("only due accounts are emailed, once a month across runs", async () => {
    const first = await sendEventsPausedReminders({ now: NOW, send: record });
    const second = await sendEventsPausedReminders({
      now: new Date(NOW.getTime() + 2 * 24 * HOUR),
      send: record,
    });

    // The summarised account becomes due once its summary is a day old.
    expect(sent.map((s) => s.userId)).toEqual([HELD, HELD_DROPPED, PAUSED, SUMMARISED]);
    expect(first).toMatchObject({ sent: 3, failed: 0 });
    expect(second).toMatchObject({ sent: 1, failed: 0 });

    const paused = sent.find((s) => s.userId === PAUSED);
    expect(paused).toMatchObject({
      held: 0,
      dropped: 2_694,
      promo: null,
    });
    expect(sent.find((s) => s.userId === HELD)).toMatchObject({ held: 2_000, dropped: 0 });
    expect(sent.find((s) => s.userId === HELD_DROPPED)).toMatchObject({ held: 60, dropped: 40 });
    expect(paused?.pausedAt.toISOString()).toBe(PAUSED_AT.toISOString());
    expect(paused?.resetsAt.getMonth()).toBe(0);
  });

  test("a rejected send is retried on the next run", async () => {
    const reject = async (input: SendEventsPausedReminderInput) => {
      sent.push(input);
      return false;
    };

    expect(await sendEventsPausedReminders({ now: NOW, send: reject })).toMatchObject({
      sent: 0,
      failed: 3,
    });
    expect(await sendEventsPausedReminders({ now: NOW, send: record })).toMatchObject({
      sent: 3,
      failed: 0,
    });
    expect(await sendEventsPausedReminders({ now: NOW, send: record })).toMatchObject({ sent: 0 });
  });

  test("a new month's pause gets a new reminder", async () => {
    await sendEventsPausedReminders({ now: NOW, send: record });
    await db
      .update(schema.user)
      .set({ eventTrackingPausedAt: new Date("2027-01-03T08:00:00Z") })
      .where(inArray(schema.user.id, [PAUSED]));
    await sendEventsPausedReminders({ now: new Date("2027-01-07T12:00:00Z"), send: record });

    expect(sent.filter((s) => s.userId === PAUSED)).toHaveLength(2);
  });
});
