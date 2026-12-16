import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { inArray } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import {
  isCheckoutReminderDue,
  sendCheckoutReminders,
  type CheckoutReminderCandidate,
} from "./checkout-reminder";

import type { SendCheckoutReminderInput } from "./notifications/checkout-reminder";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const NOW = new Date("2026-12-16T12:00:00Z");
const ago = (ms: number) => new Date(NOW.getTime() - ms);

const due: CheckoutReminderCandidate = {
  checkout: { createdAt: ago(3 * HOUR), source: "sidebar_free", isInternal: false },
  subscription: null,
  email: "buyer@example.com",
  isInternal: false,
  banned: false,
  restrictedAt: null,
  deletedAt: null,
  productEmailsEnabled: true,
  emailSuppressed: false,
  checkoutReminderSentAt: null,
};
const startedAgo = (ms: number): CheckoutReminderCandidate => ({
  ...due,
  checkout: { ...due.checkout, createdAt: ago(ms) },
});

describe("isCheckoutReminderDue", () => {
  test("a checkout 2 to 48 hours old with no payment is due", () => {
    expect(isCheckoutReminderDue(due, NOW)).toBe(true);
    expect(isCheckoutReminderDue(startedAgo(2 * HOUR + MINUTE), NOW)).toBe(true);
    expect(isCheckoutReminderDue(startedAgo(48 * HOUR), NOW)).toBe(true);
    expect(isCheckoutReminderDue({ ...due, banned: null }, NOW)).toBe(true);
    expect(
      isCheckoutReminderDue({ ...due, checkout: { ...due.checkout, source: null } }, NOW),
    ).toBe(true);
  });

  test("checkouts outside the window are not due", () => {
    expect(isCheckoutReminderDue(startedAgo(HOUR + 59 * MINUTE), NOW)).toBe(false);
    expect(isCheckoutReminderDue(startedAgo(48 * HOUR + MINUTE), NOW)).toBe(false);
    expect(isCheckoutReminderDue(startedAgo(-HOUR), NOW)).toBe(false);
  });

  test("a paid subscription created after the checkout means it was paid", () => {
    const paid = { plan: "pro", status: "cancelled", createdAt: ago(HOUR) };
    expect(isCheckoutReminderDue({ ...due, subscription: paid }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, subscription: { ...paid, plan: "ultra" } }, NOW)).toBe(
      false,
    );
  });

  test("a live paid subscription is not due, whenever it started", () => {
    for (const status of ["active", "on_trial", "past_due", "unpaid", "paused"]) {
      const subscription = { plan: "pro", status, createdAt: ago(30 * 24 * HOUR) };
      expect(isCheckoutReminderDue({ ...due, subscription }, NOW)).toBe(false);
    }
  });

  test("an ended or free subscription from before the checkout doesn't block it", () => {
    for (const subscription of [
      { plan: "pro", status: "expired", createdAt: ago(30 * 24 * HOUR) },
      { plan: "pro", status: "cancelled", createdAt: null },
      { plan: "free", status: "active", createdAt: ago(HOUR) },
    ]) {
      expect(isCheckoutReminderDue({ ...due, subscription }, NOW)).toBe(true);
    }
  });

  test("payment recovery checkouts are not due", () => {
    for (const source of ["unpaid_recovery", "past_due_recovery"]) {
      expect(isCheckoutReminderDue({ ...due, checkout: { ...due.checkout, source } }, NOW)).toBe(
        false,
      );
    }
  });

  test("internal accounts and checkouts are not due", () => {
    expect(isCheckoutReminderDue({ ...due, isInternal: true }, NOW)).toBe(false);
    expect(
      isCheckoutReminderDue({ ...due, checkout: { ...due.checkout, isInternal: true } }, NOW),
    ).toBe(false);
    expect(isCheckoutReminderDue({ ...due, email: "ishortn-qa-1@example.com" }, NOW)).toBe(false);
  });

  test("banned, restricted, deleted, opted-out, suppressed and address-less accounts are not due", () => {
    expect(isCheckoutReminderDue({ ...due, banned: true }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, restrictedAt: ago(HOUR) }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, deletedAt: ago(HOUR) }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, productEmailsEnabled: false }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, emailSuppressed: true }, NOW)).toBe(false);
    expect(isCheckoutReminderDue({ ...due, email: null }, NOW)).toBe(false);
  });

  test("an account that already had the reminder is never due again", () => {
    expect(isCheckoutReminderDue({ ...due, checkoutReminderSentAt: ago(HOUR) }, NOW)).toBe(false);
  });
});

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
// Sends go through a recorder, so no email leaves the test.
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("checkout reminder job (MySQL)", () => {
  const PREFIX = "chr_test_";
  const OPEN = `${PREFIX}open`;
  const PAID = `${PREFIX}paid`;
  const RECENT = `${PREFIX}recent`;
  const RECOVERY = `${PREFIX}recovery`;
  const INTERNAL = `${PREFIX}internal`;
  const TOO_OLD = `${PREFIX}too_old`;
  const USERS = [OPEN, PAID, RECENT, RECOVERY, INTERNAL, TOO_OLD];
  const emailOf = (id: string) => `${id}@checkout-reminder.test`;

  let sent: SendCheckoutReminderInput[] = [];
  const record = async (input: SendCheckoutReminderInput) => {
    sent.push(input);
    return true;
  };

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  async function cleanup() {
    await db.delete(schema.checkoutStart).where(inArray(schema.checkoutStart.userId, USERS));
    await db.delete(schema.subscription).where(inArray(schema.subscription.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    sent = [];
    await db.insert(schema.user).values(
      USERS.map((id) => ({
        id,
        email: emailOf(id),
        createdAt: ago(72 * HOUR),
        isInternal: id === INTERNAL,
      })),
    );
    const start = (userId: string, createdAt: Date, source = "sidebar_free") => ({
      userId,
      plan: "pro" as const,
      interval: "monthly" as const,
      source,
      isInternal: userId === INTERNAL,
      createdAt,
    });
    await db
      .insert(schema.checkoutStart)
      .values([
        { ...start(OPEN, ago(30 * HOUR)), plan: "ultra", interval: "annual" },
        start(OPEN, ago(26 * HOUR)),
        { ...start(OPEN, ago(5 * HOUR)), plan: "ultra", interval: "annual" },
        start(PAID, ago(5 * HOUR)),
        start(RECENT, ago(5 * HOUR)),
        start(RECENT, ago(30 * MINUTE)),
        start(RECOVERY, ago(5 * HOUR), "unpaid_recovery"),
        start(INTERNAL, ago(5 * HOUR)),
        start(TOO_OLD, ago(50 * HOUR)),
      ]);
    await db
      .insert(schema.subscription)
      .values({ userId: PAID, plan: "pro", status: "active", createdAt: ago(4 * HOUR) });
  });

  afterAll(cleanup);

  test("only the due account is emailed, about its latest checkout, once across runs", async () => {
    const first = await sendCheckoutReminders({ now: NOW, send: record });
    const second = await sendCheckoutReminders({
      now: new Date(NOW.getTime() + HOUR),
      send: record,
    });

    expect(sent.map((item) => item.userId)).toEqual([OPEN]);
    expect(sent[0]?.props).toMatchObject({ plan: "ultra", interval: "annual" });
    expect(sent[0]?.props.checkoutUrl).toEndWith(
      "/dashboard/pricing?plan=ultra&interval=annual&source=checkout_reminder",
    );
    expect(first).toMatchObject({ sent: 1, failed: 0 });
    expect(second).toMatchObject({ sent: 0, failed: 0 });

    const [reminded] = await db
      .select({ at: schema.user.checkoutReminderSentAt })
      .from(schema.user)
      .where(inArray(schema.user.id, [OPEN]));
    expect(reminded?.at).not.toBeNull();
  });

  test("an account waits until its newest checkout is 2 hours old", async () => {
    await sendCheckoutReminders({ now: new Date(NOW.getTime() + 2 * HOUR), send: record });

    expect(sent.map((item) => item.userId).sort()).toEqual([OPEN, RECENT].sort());
  });

  test("a rejected send is retried on the next run", async () => {
    const reject = async (input: SendCheckoutReminderInput) => {
      sent.push(input);
      return false;
    };

    expect(await sendCheckoutReminders({ now: NOW, send: reject })).toMatchObject({
      sent: 0,
      failed: 1,
    });
    expect(await sendCheckoutReminders({ now: NOW, send: record })).toMatchObject({
      sent: 1,
      failed: 0,
    });
    expect(await sendCheckoutReminders({ now: NOW, send: record })).toMatchObject({ sent: 0 });
    expect(sent.map((item) => item.userId)).toEqual([OPEN, OPEN]);
  });

  test("a run stops at the send cap", async () => {
    expect(
      await sendCheckoutReminders({
        now: new Date(NOW.getTime() + 2 * HOUR),
        send: record,
        maxSends: 1,
      }),
    ).toMatchObject({ sent: 1 });
    expect(sent).toHaveLength(1);
  });
});
