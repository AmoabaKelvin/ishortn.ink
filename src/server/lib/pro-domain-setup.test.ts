import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import {
  isProDomainSetupDue,
  sendProDomainSetupEmails,
  type ProDomainSetupCandidate,
} from "./pro-domain-setup";

const DAY = 24 * 60 * 60 * 1000;
const NOW = new Date("2026-12-07T09:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * DAY);

const due: ProDomainSetupCandidate = {
  email: "paying@example.com",
  plan: "pro",
  subscriptionStatus: "active",
  subscriptionCreatedAt: daysAgo(4),
  banned: false,
  restrictedAt: null,
  deletedAt: null,
  productEmailsEnabled: true,
  domainSetupNudgeSentAt: null,
  hasDomain: false,
  emailSuppressed: false,
};

describe("isProDomainSetupDue", () => {
  test("an active Pro or Ultra subscription 3+ days old with no domain is due", () => {
    expect(isProDomainSetupDue(due, NOW)).toBe(true);
    expect(isProDomainSetupDue({ ...due, subscriptionCreatedAt: daysAgo(3) }, NOW)).toBe(true);
    expect(isProDomainSetupDue({ ...due, subscriptionCreatedAt: daysAgo(400) }, NOW)).toBe(true);
    expect(isProDomainSetupDue({ ...due, plan: "ultra" }, NOW)).toBe(true);
    expect(isProDomainSetupDue({ ...due, subscriptionStatus: "on_trial" }, NOW)).toBe(true);
    expect(isProDomainSetupDue({ ...due, banned: null }, NOW)).toBe(true);
  });

  test("subscriptions younger than 3 days are not due", () => {
    expect(isProDomainSetupDue({ ...due, subscriptionCreatedAt: daysAgo(2) }, NOW)).toBe(false);
    expect(
      isProDomainSetupDue(
        { ...due, subscriptionCreatedAt: new Date(daysAgo(3).getTime() + 1) },
        NOW,
      ),
    ).toBe(false);
    expect(isProDomainSetupDue({ ...due, subscriptionCreatedAt: null }, NOW)).toBe(false);
  });

  test("free accounts and cancelled, expired, unpaid or past-due subscriptions are not due", () => {
    expect(isProDomainSetupDue({ ...due, plan: "free" }, NOW)).toBe(false);
    for (const status of ["cancelled", "expired", "unpaid", "past_due", "paused", null]) {
      expect(isProDomainSetupDue({ ...due, subscriptionStatus: status }, NOW)).toBe(false);
    }
  });

  test("accounts with a domain are not due", () => {
    expect(isProDomainSetupDue({ ...due, hasDomain: true }, NOW)).toBe(false);
  });

  test("an account that already got the email is never due again", () => {
    expect(isProDomainSetupDue({ ...due, domainSetupNudgeSentAt: daysAgo(30) }, NOW)).toBe(false);
  });

  test("banned, restricted, deleted, opted-out, suppressed and address-less accounts are not due", () => {
    expect(isProDomainSetupDue({ ...due, banned: true }, NOW)).toBe(false);
    expect(isProDomainSetupDue({ ...due, restrictedAt: daysAgo(1) }, NOW)).toBe(false);
    expect(isProDomainSetupDue({ ...due, deletedAt: daysAgo(1) }, NOW)).toBe(false);
    expect(isProDomainSetupDue({ ...due, productEmailsEnabled: false }, NOW)).toBe(false);
    expect(isProDomainSetupDue({ ...due, emailSuppressed: true }, NOW)).toBe(false);
    expect(isProDomainSetupDue({ ...due, email: null }, NOW)).toBe(false);
  });
});

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
// Sends go through a recorder, so no email leaves the test.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("pro domain setup job (MySQL)", () => {
  const PREFIX = "pds_test_";
  const PRO = `${PREFIX}pro`;
  const ULTRA = `${PREFIX}ultra`;
  const PERSONAL_DOMAIN = `${PREFIX}personal_domain`;
  const TEAM_DOMAIN = `${PREFIX}team_domain`;
  const ALREADY_SENT = `${PREFIX}already_sent`;
  const FREE = `${PREFIX}free`;
  const CANCELLED = `${PREFIX}cancelled`;
  const EXPIRED = `${PREFIX}expired`;
  const TOO_NEW = `${PREFIX}too_new`;
  const OPTED_OUT = `${PREFIX}opted_out`;
  const USERS = [
    PRO,
    ULTRA,
    PERSONAL_DOMAIN,
    TEAM_DOMAIN,
    ALREADY_SENT,
    FREE,
    CANCELLED,
    EXPIRED,
    TOO_NEW,
    OPTED_OUT,
  ];
  const TEAM_SLUG = `${PREFIX}team`;
  const emailOf = (id: string) => `${id}@pro-domain-setup.test`;

  let sent: Array<{ userId: string; plan: string }> = [];
  const record = async ({ userId, plan }: { userId: string; plan: string }) => {
    sent.push({ userId, plan });
    return true;
  };

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    await db.delete(schema.customDomain).where(inArray(schema.customDomain.userId, USERS));
    await db.delete(schema.team).where(inArray(schema.team.slug, [TEAM_SLUG]));
    await db.delete(schema.subscription).where(inArray(schema.subscription.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    sent = [];
    await db.insert(schema.user).values([
      ...USERS.filter((id) => id !== ALREADY_SENT && id !== OPTED_OUT).map((id) => ({
        id,
        email: emailOf(id),
      })),
      { id: ALREADY_SENT, email: emailOf(ALREADY_SENT), domainSetupNudgeSentAt: daysAgo(10) },
      { id: OPTED_OUT, email: emailOf(OPTED_OUT), productEmailsEnabled: false },
    ]);
    const sub = (
      userId: string,
      plan: "free" | "pro" | "ultra" = "pro",
      status = "active",
      createdAt = daysAgo(5),
    ) => ({ userId, plan, status, createdAt });
    await db
      .insert(schema.subscription)
      .values([
        sub(PRO),
        sub(ULTRA, "ultra"),
        sub(PERSONAL_DOMAIN),
        sub(TEAM_DOMAIN, "ultra"),
        sub(ALREADY_SENT),
        sub(FREE, "free"),
        sub(CANCELLED, "pro", "cancelled"),
        sub(EXPIRED, "pro", "expired"),
        sub(TOO_NEW, "pro", "active", daysAgo(1)),
        sub(OPTED_OUT),
      ]);
    const [created] = await db
      .insert(schema.team)
      .values({ name: "Team", slug: TEAM_SLUG, ownerId: TEAM_DOMAIN });
    await db.insert(schema.customDomain).values([
      { domain: "go.personal.test", userId: PERSONAL_DOMAIN, teamId: null },
      { domain: "go.team.test", userId: TEAM_DOMAIN, teamId: created.insertId },
    ]);
  });

  afterAll(cleanup);

  test("only paying accounts without a domain are emailed, once across consecutive runs", async () => {
    const first = await sendProDomainSetupEmails({ now: NOW, send: record });
    const second = await sendProDomainSetupEmails({
      now: new Date(NOW.getTime() + DAY),
      send: record,
    });

    expect(sent.map(({ userId }) => userId).sort()).toEqual([PRO, ULTRA].sort());
    expect(sent.find(({ userId }) => userId === ULTRA)?.plan).toBe("ultra");
    expect(first).toMatchObject({ sent: 2, failed: 0 });
    expect(second).toMatchObject({ sent: 0, failed: 0 });
  });

  test("a rejected send is retried on the next run", async () => {
    const reject = async () => false;

    expect(await sendProDomainSetupEmails({ now: NOW, send: reject })).toMatchObject({
      sent: 0,
      failed: 2,
    });
    expect(await sendProDomainSetupEmails({ now: NOW, send: record })).toMatchObject({ sent: 2 });
    expect(await sendProDomainSetupEmails({ now: NOW, send: record })).toMatchObject({ sent: 0 });
  });

  test("a run stops at the send cap and the next run picks up the rest", async () => {
    expect(await sendProDomainSetupEmails({ now: NOW, send: record, maxSends: 1 })).toMatchObject({
      sent: 1,
    });
    expect(await sendProDomainSetupEmails({ now: NOW, send: record, maxSends: 1 })).toMatchObject({
      sent: 1,
    });
    expect(await sendProDomainSetupEmails({ now: NOW, send: record, maxSends: 1 })).toMatchObject({
      sent: 0,
    });
    expect(sent.map(({ userId }) => userId).sort()).toEqual([PRO, ULTRA].sort());
  });
});
