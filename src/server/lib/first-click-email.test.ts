import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import {
  FIRST_CLICK_EMAIL_CLICKS_FROM,
  FIRST_CLICK_MIN_DELAY_MS,
  isFirstClickEmailDue,
  sendFirstClickEmails,
  type FirstClickEmailCandidate,
} from "./first-click-email";

import type { SendFirstClickEmailInput } from "./notifications/first-click";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const NOW = new Date(FIRST_CLICK_EMAIL_CLICKS_FROM.getTime() + 20 * DAY);
const ago = (ms: number) => new Date(NOW.getTime() - ms);

const due: FirstClickEmailCandidate = {
  createdAt: ago(3 * DAY),
  email: "new@example.com",
  plan: "free",
  isInternal: false,
  banned: false,
  restrictedAt: null,
  deletedAt: null,
  productEmailsEnabled: true,
  emailSuppressed: false,
  firstClickEmailSentAt: null,
  firstClickAt: ago(HOUR),
};

describe("isFirstClickEmailDue", () => {
  test("a new Free account with a human click is due", () => {
    expect(isFirstClickEmailDue(due, NOW)).toBe(true);
    expect(isFirstClickEmailDue({ ...due, createdAt: ago(30 * DAY) }, NOW)).toBe(true);
    expect(isFirstClickEmailDue({ ...due, banned: null }, NOW)).toBe(true);
  });

  test("an account that was already emailed is never due again", () => {
    expect(isFirstClickEmailDue({ ...due, firstClickEmailSentAt: ago(DAY) }, NOW)).toBe(false);
  });

  test("paid accounts are not due", () => {
    expect(isFirstClickEmailDue({ ...due, plan: "pro" }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, plan: "ultra" }, NOW)).toBe(false);
  });

  test("accounts older than 30 days are not due", () => {
    expect(isFirstClickEmailDue({ ...due, createdAt: ago(30 * DAY + 1) }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, createdAt: null }, NOW)).toBe(false);
  });

  test("accounts without a human click, or whose first came before launch, are not due", () => {
    expect(isFirstClickEmailDue({ ...due, firstClickAt: null }, NOW)).toBe(false);
    expect(
      isFirstClickEmailDue(
        { ...due, firstClickAt: new Date(FIRST_CLICK_EMAIL_CLICKS_FROM.getTime() - 1) },
        NOW,
      ),
    ).toBe(false);
    expect(isFirstClickEmailDue({ ...due, firstClickAt: FIRST_CLICK_EMAIL_CLICKS_FROM }, NOW)).toBe(
      true,
    );
  });

  test("unsubscribed, suppressed, banned, restricted, deleted and address-less accounts are not due", () => {
    expect(isFirstClickEmailDue({ ...due, productEmailsEnabled: false }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, emailSuppressed: true }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, banned: true }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, restrictedAt: ago(DAY) }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, deletedAt: ago(DAY) }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, email: null }, NOW)).toBe(false);
  });

  test("internal and QA accounts are not due", () => {
    expect(isFirstClickEmailDue({ ...due, isInternal: true }, NOW)).toBe(false);
    expect(isFirstClickEmailDue({ ...due, email: "ishortn-qa-1@example.com" }, NOW)).toBe(false);
  });
});

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
// Sends go through a recorder, so no email leaves the test.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("first click email job (MySQL)", () => {
  const PREFIX = "fce_test_";
  const NEW = `${PREFIX}new`;
  const SENT = `${PREFIX}sent`;
  const PAID = `${PREFIX}paid`;
  const OLD = `${PREFIX}old`;
  const BOTS = `${PREFIX}bots`;
  const OPTED_OUT = `${PREFIX}opted_out`;
  const BANNED = `${PREFIX}banned`;
  const RESTRICTED = `${PREFIX}restricted`;
  const INTERNAL = `${PREFIX}internal`;
  const BOUNCED = `${PREFIX}bounced`;
  const BACKLOG = `${PREFIX}backlog`;
  const NO_CLICKS = `${PREFIX}no_clicks`;
  const EARLY_ONLY = `${PREFIX}early_only`;
  const USERS = [
    NEW,
    SENT,
    PAID,
    OLD,
    BOTS,
    OPTED_OUT,
    BANNED,
    RESTRICTED,
    INTERNAL,
    BOUNCED,
    BACKLOG,
    NO_CLICKS,
    EARLY_ONLY,
  ];
  const emailOf = (id: string) => `${id}@first-click-email.test`;

  let sent: SendFirstClickEmailInput[] = [];
  const record = async (input: SendFirstClickEmailInput) => {
    sent.push(input);
    return true;
  };

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(inArray(schema.link.userId, USERS));
    if (links.length) {
      await db.delete(schema.linkVisit).where(
        inArray(
          schema.linkVisit.linkId,
          links.map((item) => item.id),
        ),
      );
    }
    await db.delete(schema.emailSuppression).where(inArray(schema.emailSuppression.userId, USERS));
    await db.delete(schema.subscription).where(inArray(schema.subscription.userId, USERS));
    await db.delete(schema.link).where(inArray(schema.link.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    sent = [];
    const row = (id: string, createdAt = ago(3 * DAY)) => ({ id, email: emailOf(id), createdAt });
    await db
      .insert(schema.user)
      .values([
        row(NEW),
        { ...row(SENT), firstClickEmailSentAt: ago(DAY) },
        row(PAID),
        row(OLD, ago(31 * DAY)),
        row(BOTS),
        { ...row(OPTED_OUT), productEmailsEnabled: false },
        { ...row(BANNED), banned: true },
        { ...row(RESTRICTED), restrictedAt: ago(DAY) },
        { ...row(INTERNAL), isInternal: true },
        row(BOUNCED),
        row(BACKLOG),
        row(NO_CLICKS),
        row(EARLY_ONLY),
      ]);
    await db.insert(schema.subscription).values({
      userId: PAID,
      plan: "pro",
      status: "active",
      createdAt: ago(2 * DAY),
      renewsAt: new Date(NOW.getTime() + 20 * DAY),
    });
    await db.insert(schema.emailSuppression).values({
      email: emailOf(BOUNCED),
      type: "bounced",
      userId: BOUNCED,
      lastEventAt: ago(2 * HOUR),
    });
    const linkCreatedAt = ago(4 * HOUR);
    const afterCreation = (ms: number) => new Date(linkCreatedAt.getTime() + ms);
    await db.insert(schema.link).values(
      USERS.map((userId) => ({
        url: "https://example.com",
        alias: `${userId}`.replace(PREFIX, "fce-"),
        userId,
        teamId: null,
        // BACKLOG's link predates its pre-launch click.
        createdAt:
          userId === BACKLOG
            ? new Date(FIRST_CLICK_EMAIL_CLICKS_FROM.getTime() - 2 * DAY)
            : linkCreatedAt,
      })),
    );
    const links = await db
      .select({ id: schema.link.id, userId: schema.link.userId })
      .from(schema.link)
      .where(inArray(schema.link.userId, USERS));
    const linkOf = (userId: string) => links.find((item) => item.userId === userId)!.id;

    const human = { browser: "Chrome", os: "Android", automated: false };
    const visit = (userId: string, createdAt: Date, extra = {}) => ({
      linkId: linkOf(userId),
      device: "Mobile",
      city: "Accra",
      country: "Ghana",
      createdAt,
      ...human,
      ...extra,
    });
    await db.insert(schema.linkVisit).values([
      // NEW: the owner's test click inside the window, a mail scanner, then the human click the
      // email describes, then another.
      visit(NEW, afterCreation(5 * MINUTE), { city: "Tema", device: "Tablet" }),
      visit(NEW, afterCreation(30 * MINUTE), {
        automated: true,
        city: "Ashburn",
        country: "United States",
      }),
      visit(NEW, afterCreation(31 * MINUTE), { city: "Kumasi", device: "Desktop" }),
      visit(NEW, ago(HOUR)),
      // EARLY_ONLY: human visits, but all within the window after the link was created.
      visit(EARLY_ONLY, afterCreation(0)),
      visit(EARLY_ONLY, afterCreation(FIRST_CLICK_MIN_DELAY_MS - MINUTE)),
      ...[SENT, PAID, OLD, OPTED_OUT, BANNED, RESTRICTED, INTERNAL, BOUNCED].map((userId) =>
        visit(userId, ago(HOUR)),
      ),
      // BOTS: only automated visits, flagged at ingest or by the legacy fallback.
      visit(BOTS, ago(HOUR), { automated: true }),
      visit(BOTS, ago(HOUR), { automated: null, browser: "Unknown", os: "Unknown" }),
      // BACKLOG: had a human click before the email shipped.
      visit(BACKLOG, new Date(FIRST_CLICK_EMAIL_CLICKS_FROM.getTime() - DAY)),
      visit(BACKLOG, ago(HOUR)),
    ]);
  });

  afterAll(cleanup);

  test("only the qualifying account is emailed, about its first human click after the window, once", async () => {
    const first = await sendFirstClickEmails({ now: NOW, send: record });
    const second = await sendFirstClickEmails({
      now: new Date(NOW.getTime() + HOUR),
      send: record,
    });

    expect(sent.map((item) => item.userId)).toEqual([NEW]);
    expect(sent[0]).toMatchObject({
      email: emailOf(NEW),
      shortUrl: "ishortn.ink/fce-new",
      city: "Kumasi",
      country: "Ghana",
      device: "Desktop",
    });
    expect(first).toMatchObject({ sent: 1, failed: 0 });
    expect(second).toMatchObject({ sent: 0, failed: 0 });

    const [row] = await db
      .select({ at: schema.user.firstClickEmailSentAt })
      .from(schema.user)
      .where(inArray(schema.user.id, [NEW]));
    expect(row?.at).not.toBeNull();
  });

  test("a rejected send is retried on the next run", async () => {
    const reject = async (input: SendFirstClickEmailInput) => {
      sent.push(input);
      return false;
    };

    expect(await sendFirstClickEmails({ now: NOW, send: reject })).toMatchObject({
      sent: 0,
      failed: 1,
    });
    expect(await sendFirstClickEmails({ now: NOW, send: record })).toMatchObject({
      sent: 1,
      failed: 0,
    });
    expect(await sendFirstClickEmails({ now: NOW, send: record })).toMatchObject({ sent: 0 });
    expect(sent.map((item) => item.userId)).toEqual([NEW, NEW]);
  });
});
