import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { pruneHeldVisits } from "./analytics-cleanup.service";

// Runs against a disposable MySQL with the schema pushed; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("pruneHeldVisits (MySQL)", () => {
  const OWNER = "analytics_cleanup_held_test";
  const DAY_MS = 24 * 60 * 60 * 1000;

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
  });

  const cleanup = () => db.delete(schema.heldVisit).where(eq(schema.heldVisit.ownerId, OWNER));
  afterAll(cleanup);

  test("deletes held visits older than the Free retention window", async () => {
    await cleanup();
    const now = Date.now();
    const hold = (daysAgo: number) => ({
      kind: "link" as const,
      linkId: 1,
      ownerId: OWNER,
      visitId: crypto.randomUUID(),
      ipHash: "0".repeat(64),
      createdAt: new Date(now - daysAgo * DAY_MS),
    });
    const recent = hold(29);
    await db.insert(schema.heldVisit).values([hold(31), hold(45), recent]);

    expect(await pruneHeldVisits(new Date(now - 30 * DAY_MS))).toBeGreaterThanOrEqual(2);

    const rows = await db
      .select({ visitId: schema.heldVisit.visitId })
      .from(schema.heldVisit)
      .where(eq(schema.heldVisit.ownerId, OWNER));
    expect(rows).toEqual([{ visitId: recent.visitId }]);
  });
});
