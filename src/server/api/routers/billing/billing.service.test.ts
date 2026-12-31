import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "@/server/db/schema";

import {
  answerCheckoutFollowUp,
  getCheckoutFollowUp,
  saveCheckoutFollowUpDetail,
} from "./billing.service";

import type { ProtectedTRPCContext } from "../../trpc";

// Exercises the service against a real MySQL. Set TEST_DATABASE_URL to run it;
// see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("checkout follow-up service (MySQL)", () => {
  const pool = mysql.createPool({ uri: testDatabaseUrl ?? "", connectionLimit: 5 });
  const db = drizzle(pool, { schema, mode: "default" });

  const USER = "checkout_follow_up_test";
  const OTHER = "checkout_follow_up_other";
  const MINUTE = 60 * 1000;

  // SAFETY: the follow-up services only read ctx.db and ctx.auth.userId.
  const ctx = (userId: string) => ({ db, auth: { userId } }) as ProtectedTRPCContext;

  async function cleanup() {
    for (const userId of [USER, OTHER]) {
      await db.delete(schema.checkoutFeedback).where(eq(schema.checkoutFeedback.userId, userId));
      await db.delete(schema.checkoutStart).where(eq(schema.checkoutStart.userId, userId));
    }
  }

  async function startCheckout(minutesAgo: number) {
    const [result] = await db.insert(schema.checkoutStart).values({
      userId: USER,
      plan: "pro",
      interval: "monthly",
      source: "link_create",
      createdAt: new Date(Date.now() - minutesAgo * MINUTE),
    });
    return result.insertId;
  }

  beforeEach(cleanup);
  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  test("asks about the latest start once, then again for a newer one", async () => {
    await startCheckout(30);
    const latest = await startCheckout(5);

    const first = await getCheckoutFollowUp(ctx(USER), { checkoutSucceeded: false });
    expect(first.followUp?.checkoutStartId).toBe(latest);

    await answerCheckoutFollowUp(ctx(USER), { checkoutStartId: latest, reason: "other" });
    // A second tap keeps the first answer.
    await answerCheckoutFollowUp(ctx(USER), { checkoutStartId: latest, reason: "dismissed" });
    await saveCheckoutFollowUpDetail(ctx(USER), {
      checkoutStartId: latest,
      detail: "Needed an invoice first",
    });

    const rows = await db
      .select()
      .from(schema.checkoutFeedback)
      .where(eq(schema.checkoutFeedback.userId, USER));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      checkoutStartId: latest,
      reason: "other",
      detail: "Needed an invoice first",
    });

    const answered = await getCheckoutFollowUp(ctx(USER), { checkoutSucceeded: false });
    expect(answered.followUp).toBeNull();

    const newer = await startCheckout(1);
    const again = await getCheckoutFollowUp(ctx(USER), { checkoutSucceeded: false });
    expect(again.followUp?.checkoutStartId).toBe(newer);
  });

  test("refuses another account's checkout start", async () => {
    const id = await startCheckout(5);
    await expect(
      answerCheckoutFollowUp(ctx(OTHER), { checkoutStartId: id, reason: "price" }),
    ).rejects.toThrow("Checkout not found");
  });
});
