import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "@/server/db/schema";

import {
  askAcquisitionAfterFirstLink,
  dismissAcquisition,
  getAcquisitionPrompt,
  submitAcquisition,
} from "./audience-feedback.service";
import { ACQUISITION_PROMPT_FREE_SINCE } from "./utils";

import type { ProtectedTRPCContext } from "../../trpc";

// Exercises the service against a real MySQL. Set TEST_DATABASE_URL to run it;
// see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("audience feedback acquisition service (MySQL)", () => {
  const pool = mysql.createPool({ uri: testDatabaseUrl ?? "", connectionLimit: 5 });
  const db = drizzle(pool, { schema, mode: "default" });

  const PAID = "acq_test_paid";
  const FREE = "acq_test_free";
  const OLD_FREE = "acq_test_old_free";
  const USERS = [PAID, FREE, OLD_FREE];
  const DAY_MS = 24 * 60 * 60 * 1000;

  function ctxFor(userId: string) {
    // SAFETY: the acquisition services only read ctx.db and ctx.auth.userId.
    return { db, auth: { userId } } as ProtectedTRPCContext;
  }

  async function feedbackRow(userId: string) {
    return db.query.audienceFeedback.findFirst({
      where: eq(schema.audienceFeedback.userId, userId),
    });
  }

  async function cleanup() {
    await db.delete(schema.audienceFeedback).where(inArray(schema.audienceFeedback.userId, USERS));
    await db.delete(schema.link).where(inArray(schema.link.userId, USERS));
    await db.delete(schema.subscription).where(inArray(schema.subscription.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    await db.insert(schema.user).values([
      { id: PAID, name: "Paid", email: "paid@acq.test" },
      {
        id: FREE,
        name: "Free",
        email: "free@acq.test",
        createdAt: new Date(ACQUISITION_PROMPT_FREE_SINCE.getTime() + DAY_MS),
      },
      {
        id: OLD_FREE,
        name: "Old free",
        email: "old-free@acq.test",
        createdAt: new Date(ACQUISITION_PROMPT_FREE_SINCE.getTime() - DAY_MS),
      },
    ]);
    await db.insert(schema.subscription).values({
      userId: PAID,
      subscriptionId: 1,
      status: "active",
      plan: "pro",
    });
  });

  async function createLink(userId: string) {
    await db
      .insert(schema.link)
      .values({ userId, url: "https://example.com", alias: `${userId}_1` });
  }

  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  test("stores the answer without touching full-survey answers", async () => {
    const surveyAnswers = {
      role: "marketer",
      monthlyVolume: "11_50",
      priorTool: "bitly",
      switchReason: "Price",
      magicFeature: "analytics",
      improvementWish: "Zapier",
    };
    const dismissedAt = new Date("2026-11-01T00:00:00Z");
    await db.insert(schema.audienceFeedback).values({
      userId: PAID,
      ...surveyAnswers,
      useCase: "client_links",
      planSnapshot: "free",
      dismissedAt,
      dismissCount: 2,
    });

    const now = new Date("2026-11-22T12:00:00Z");
    await submitAcquisition(
      ctxFor(PAID),
      { acquisitionChannel: "community", acquisitionDetail: "Indie Hackers post" },
      now,
    );

    const row = await feedbackRow(PAID);
    expect(row).toMatchObject({
      ...surveyAnswers,
      // No use case given, so the earlier one stays.
      useCase: "client_links",
      acquisitionChannel: "community",
      acquisitionDetail: "Indie Hackers post",
      planSnapshot: "pro",
      acquisitionAnsweredAt: now,
      submittedAt: null,
      dismissedAt,
      dismissCount: 2,
    });

    expect((await getAcquisitionPrompt(ctxFor(PAID))).showOnDashboard).toBe(false);
  });

  test("creates the row for a paid account with no earlier feedback", async () => {
    await submitAcquisition(ctxFor(PAID), {
      acquisitionChannel: "search",
      useCase: "qr_codes",
    });

    const row = await feedbackRow(PAID);
    expect(row).toMatchObject({
      acquisitionChannel: "search",
      acquisitionDetail: null,
      useCase: "qr_codes",
      planSnapshot: "pro",
      submittedAt: null,
      dismissCount: 0,
    });
    expect(row?.acquisitionAnsweredAt).toBeInstanceOf(Date);
  });

  test("asks a new free account on the dashboard only once it has a link", async () => {
    expect(await getAcquisitionPrompt(ctxFor(FREE))).toEqual({
      plan: "free",
      showOnDashboard: false,
      showAfterCheckout: false,
    });

    await createLink(FREE);
    expect(await getAcquisitionPrompt(ctxFor(FREE))).toEqual({
      plan: "free",
      showOnDashboard: true,
      showAfterCheckout: false,
    });

    await submitAcquisition(ctxFor(FREE), { acquisitionChannel: "ad" });
    expect(await feedbackRow(FREE)).toMatchObject({
      acquisitionChannel: "ad",
      planSnapshot: "free",
    });
    expect((await getAcquisitionPrompt(ctxFor(FREE))).showOnDashboard).toBe(false);
  });

  test("doesn't ask free accounts created before the cutoff", async () => {
    await createLink(OLD_FREE);
    expect((await getAcquisitionPrompt(ctxFor(OLD_FREE))).showOnDashboard).toBe(false);
  });

  test.each([PAID, FREE])("one dismissal ends the dashboard card (%s)", async (userId) => {
    if (userId === FREE) await createLink(FREE);
    expect((await getAcquisitionPrompt(ctxFor(userId))).showOnDashboard).toBe(true);

    await dismissAcquisition(ctxFor(userId), new Date(Date.now() - 60 * DAY_MS));
    const row = await feedbackRow(userId);
    expect(row?.acquisitionDismissCount).toBe(1);
    expect(row?.acquisitionDismissedAt).toBeInstanceOf(Date);
    // The full survey's own dismissal state is separate.
    expect(row?.dismissCount).toBe(0);
    expect(row?.dismissedAt).toBeNull();
    expect((await getAcquisitionPrompt(ctxFor(userId))).showOnDashboard).toBe(false);
  });

  test("asks after the first link until answered", async () => {
    expect(await askAcquisitionAfterFirstLink(ctxFor(FREE))).toBe(true);
    // Accounts from before the dashboard cutoff are still asked on their first link.
    expect(await askAcquisitionAfterFirstLink(ctxFor(OLD_FREE))).toBe(true);

    await submitAcquisition(ctxFor(FREE), { acquisitionChannel: "friend_or_colleague" });
    expect(await feedbackRow(FREE)).toMatchObject({
      acquisitionChannel: "friend_or_colleague",
      acquisitionDetail: null,
      planSnapshot: "free",
    });
    expect(await askAcquisitionAfterFirstLink(ctxFor(FREE))).toBe(false);
    await createLink(FREE);
    expect((await getAcquisitionPrompt(ctxFor(FREE))).showOnDashboard).toBe(false);
  });

  test("closing the link-ready dialog without an answer leaves the dashboard card", async () => {
    expect(await askAcquisitionAfterFirstLink(ctxFor(FREE))).toBe(true);
    await createLink(FREE);
    // Closing the dialog writes nothing, so the question stays unanswered.
    expect(await feedbackRow(FREE)).toBeUndefined();
    expect((await getAcquisitionPrompt(ctxFor(FREE))).showOnDashboard).toBe(true);
  });

  test("a dismissal after the first link ends every free prompt", async () => {
    await dismissAcquisition(ctxFor(FREE));
    expect(await feedbackRow(FREE)).toMatchObject({
      acquisitionChannel: null,
      acquisitionDismissCount: 1,
    });
    expect(await askAcquisitionAfterFirstLink(ctxFor(FREE))).toBe(false);
    await createLink(FREE);
    expect((await getAcquisitionPrompt(ctxFor(FREE))).showOnDashboard).toBe(false);
  });
});
