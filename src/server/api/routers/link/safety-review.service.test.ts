import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { linkRouter } from "./link.procedure";
import { requestSafetyReview, SAFETY_REVIEWS_PER_DAY } from "./safety-review.service";

import type { TRPCContext, WorkspaceTRPCContext } from "../../trpc";

// Against a real MySQL; set TEST_DATABASE_URL to run it (CONTRIBUTING.md, "Database tests").
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const USER_ID = "safety_review_test";
const URL = "https://research.example.org/fellowship/apply?ref=mail";

describe.skipIf(!testDatabaseUrl)("requestSafetyReview (MySQL)", () => {
  // SAFETY: requestSafetyReview reads only db, auth.userId and the workspace's plan and type.
  const ctx = {
    db,
    auth: { userId: USER_ID },
    workspace: { type: "personal", plan: "free" },
  } as WorkspaceTRPCContext;

  async function clear() {
    await db.delete(schema.linkSafetyReview).where(eq(schema.linkSafetyReview.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  }

  beforeEach(async () => {
    await clear();
    await db
      .insert(schema.user)
      .values({ id: USER_ID, createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000) });
  });
  afterAll(clear);

  test("stores a pending review and posts the host, outcome, age and plan once", async () => {
    const notices: unknown[] = [];
    await requestSafetyReview(ctx, { url: URL, outcome: "blocked-pre-llm" }, async (notice) => {
      notices.push(notice);
      return true;
    });

    const rows = await db.query.linkSafetyReview.findMany({
      where: eq(schema.linkSafetyReview.userId, USER_ID),
    });
    expect(rows).toMatchObject([
      { url: URL, outcome: "blocked-pre-llm", status: "pending", resolvedAt: null },
    ]);
    expect(notices).toEqual([
      {
        reviewId: rows[0]!.id,
        host: "research.example.org",
        outcome: "blocked-pre-llm",
        accountAge: "3 hours",
        plan: "free",
      },
    ]);
  });

  test(`allows ${SAFETY_REVIEWS_PER_DAY} requests a day`, async () => {
    const notify = async () => true;
    for (let i = 0; i < SAFETY_REVIEWS_PER_DAY; i++) {
      await requestSafetyReview(ctx, { url: URL, outcome: "blocked-llm" }, notify);
    }

    await expect(
      requestSafetyReview(ctx, { url: URL, outcome: "blocked-llm" }, notify),
    ).rejects.toMatchObject({ code: "TOO_MANY_REQUESTS" });
    const rows = await db.query.linkSafetyReview.findMany({
      where: eq(schema.linkSafetyReview.userId, USER_ID),
    });
    expect(rows).toHaveLength(SAFETY_REVIEWS_PER_DAY);
  });
});

describe("link.requestSafetyReview", () => {
  test("rejects anonymous calls", async () => {
    // SAFETY: the auth middleware reads only auth.userId before rejecting.
    const auth = { userId: null } as TRPCContext["auth"];
    const caller = linkRouter.createCaller({ db, auth, headers: new Headers() });

    await expect(
      caller.requestSafetyReview({ url: URL, outcome: "blocked-pre-llm" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
