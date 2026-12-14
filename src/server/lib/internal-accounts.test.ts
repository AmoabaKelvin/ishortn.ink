import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { eq, inArray, like } from "drizzle-orm";

import { env } from "@/env.mjs";
import { isInternalEmail } from "@/lib/analytics/internal-accounts";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { internalEmailCondition, syncInternalAccounts } from "./internal-accounts";

// Set TEST_DATABASE_URL to run; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("syncInternalAccounts (MySQL)", () => {
  const PREFIX = "int_sync_";
  const accounts = [
    { id: `${PREFIX}phqa`, email: "Ishortn-PHQA-1428@example.com", internal: true },
    { id: `${PREFIX}smoke`, email: "ishortn-smoke-1428@example.com", internal: true },
    { id: `${PREFIX}qa`, email: "ishortn-qa-1428@example.com", internal: true },
    { id: `${PREFIX}domain`, email: "qa1428@EUploading.com", internal: true },
    { id: `${PREFIX}team`, email: "kelvin@ishortn.ink", internal: true },
    { id: `${PREFIX}real`, email: "ada1428@example.com", internal: false },
    { id: `${PREFIX}lookalike`, email: "ada.ishortn-qa-1428@noteuploading.com", internal: false },
    // Internal only through INTERNAL_EMAILS (set below).
    { id: `${PREFIX}env_a`, email: "a1433@example.com", internal: true },
    { id: `${PREFIX}env_b`, email: "B1433@example.com", internal: true },
  ];
  const originalInternalEmails = env.INTERNAL_EMAILS;
  const ids = accounts.map((account) => account.id);

  const cleanup = async () => {
    await db.delete(schema.checkoutStart).where(inArray(schema.checkoutStart.userId, ids));
    await db.delete(schema.user).where(like(schema.user.id, `${PREFIX}%`));
  };

  beforeEach(async () => {
    Object.assign(env, { INTERNAL_EMAILS: "a1433@example.com, b1433@Example.com" });
    await cleanup();
    await db.insert(schema.user).values(accounts.map(({ id, email }) => ({ id, email })));
    await db
      .insert(schema.checkoutStart)
      .values(
        ids.map((userId) => ({ userId, plan: "pro" as const, interval: "monthly" as const })),
      );
  });
  afterAll(async () => {
    Object.assign(env, { INTERNAL_EMAILS: originalInternalEmails });
    await cleanup();
  });

  async function expectConditionMatchesIsInternalEmail() {
    const matched = await db
      .select({ email: schema.user.email })
      .from(schema.user)
      .where(internalEmailCondition());
    const matchedOwn = matched.flatMap(({ email }) =>
      accounts.some((account) => account.email === email) ? [email] : [],
    );
    expect(matchedOwn.sort()).toEqual(
      accounts
        .filter(({ email }) => isInternalEmail(email))
        .map(({ email }) => email)
        .sort(),
    );
    return matchedOwn;
  }

  test("flags existing matching accounts and their checkout starts, and nobody else", async () => {
    await syncInternalAccounts();

    const users = await db
      .select({ id: schema.user.id, isInternal: schema.user.isInternal })
      .from(schema.user)
      .where(inArray(schema.user.id, ids));
    const checkouts = await db
      .select({ userId: schema.checkoutStart.userId, isInternal: schema.checkoutStart.isInternal })
      .from(schema.checkoutStart)
      .where(inArray(schema.checkoutStart.userId, ids));

    const expected = Object.fromEntries(accounts.map(({ id, internal }) => [id, internal]));
    expect(Object.fromEntries(users.map((row) => [row.id, row.isInternal]))).toEqual(expected);
    expect(Object.fromEntries(checkouts.map((row) => [row.userId, row.isInternal]))).toEqual(
      expected,
    );
  });

  test("the SQL condition agrees with isInternalEmail", async () => {
    await expectConditionMatchesIsInternalEmail();
  });

  test("with INTERNAL_EMAILS unset, its addresses stay external in SQL and isInternalEmail", async () => {
    Object.assign(env, { INTERNAL_EMAILS: undefined });
    const matched = await expectConditionMatchesIsInternalEmail();
    expect(matched).not.toContain("a1433@example.com");
    expect(matched).not.toContain("B1433@example.com");

    await syncInternalAccounts();
    const users = await db
      .select({ id: schema.user.id, isInternal: schema.user.isInternal })
      .from(schema.user)
      .where(inArray(schema.user.id, [`${PREFIX}env_a`, `${PREFIX}env_b`]));
    expect(users.map((row) => row.isInternal)).toEqual([false, false]);
  });

  test("keeps a flag set by hand and copies it to the account's checkouts", async () => {
    const id = `${PREFIX}real`;
    await db.update(schema.user).set({ isInternal: true }).where(eq(schema.user.id, id));

    await syncInternalAccounts();
    await syncInternalAccounts();

    const [account] = await db
      .select({ isInternal: schema.user.isInternal })
      .from(schema.user)
      .where(eq(schema.user.id, id));
    const [checkout] = await db
      .select({ isInternal: schema.checkoutStart.isInternal })
      .from(schema.checkoutStart)
      .where(eq(schema.checkoutStart.userId, id));
    expect(account?.isInternal).toBe(true);
    expect(checkout?.isInternal).toBe(true);
  });
});
