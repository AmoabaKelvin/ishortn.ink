import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { createTRPCRouter, workspaceProcedure } from "./trpc";

// End to end through the real middleware chain; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("request stage timings (MySQL)", () => {
  const USER_ID = "stage_timings_test";
  const router = createTRPCRouter({
    stages: workspaceProcedure.query(({ ctx }) => ctx.stageTimings),
  });

  beforeAll(async () => {
    // Another test file replaces @/env.mjs with a partial object for the whole
    // run, dropping DATABASE_URL; the app's db client reads it on first use.
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
    await db.insert(schema.user).values({ id: USER_ID });
  });

  afterAll(async () => {
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  });

  test("the middleware adds user and workspace after the context's auth", async () => {
    const stages = await router
      .createCaller({
        db,
        headers: new Headers({ host: "localhost:3000" }),
        auth: { userId: USER_ID },
        stageTimings: [{ name: "auth", dur: 4 }],
      })
      .stages();

    expect(stages?.map((stage) => stage.name)).toEqual(["auth", "user", "workspace"]);
    expect(stages?.[0]?.dur).toBe(4);
    for (const stage of stages ?? []) expect(stage.dur).toBeGreaterThanOrEqual(0);
  });
});
