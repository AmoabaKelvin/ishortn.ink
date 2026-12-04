import { afterAll, describe, expect, test } from "bun:test";

import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import { db } from "@/server/db";
import { linkCreationFailure } from "@/server/db/schema";
import { UrlSafetyError } from "@/server/lib/phishing/safety-error";

import { classifyLinkCreationError, recordLinkCreationFailures } from "./failures";

describe("classifyLinkCreationError", () => {
  test("treats 4xx TRPCErrors as client-side", () => {
    expect(
      classifyLinkCreationError("validation", new TRPCError({ code: "CONFLICT", message: "x" })),
    ).toEqual({
      step: "validation",
      code: "CONFLICT",
      serverError: false,
      host: null,
      outcome: null,
    });
  });

  test("treats 5xx TRPCErrors as server-side", () => {
    expect(
      classifyLinkCreationError("db", new TRPCError({ code: "INTERNAL_SERVER_ERROR" })),
    ).toEqual({
      step: "db",
      code: "INTERNAL_SERVER_ERROR",
      serverError: true,
      host: null,
      outcome: null,
    });
  });

  test("uses the driver code from a wrapped database error", () => {
    const cause = Object.assign(new Error("Lock wait timeout"), { code: "ER_LOCK_WAIT_TIMEOUT" });
    expect(classifyLinkCreationError("db", new Error("Failed query", { cause }))).toEqual({
      step: "db",
      code: "ER_LOCK_WAIT_TIMEOUT",
      serverError: true,
      host: null,
      outcome: null,
    });
  });

  test("maps aborted fetches to TIMEOUT", () => {
    const error = new DOMException("The operation timed out.", "TimeoutError");
    expect(classifyLinkCreationError("safety", error)).toEqual({
      step: "safety",
      code: "TIMEOUT",
      serverError: true,
      host: null,
      outcome: null,
    });
  });

  test("falls back to INTERNAL_SERVER_ERROR without leaking the message", () => {
    expect(classifyLinkCreationError("db", new Error("https://secret.example failed"))).toEqual({
      step: "db",
      code: "INTERNAL_SERVER_ERROR",
      serverError: true,
      host: null,
      outcome: null,
    });
  });
});

describe("safety rejections", () => {
  const refused = new UrlSafetyError(
    "blocked-lookalike-host",
    "https://paypa1-login.example.com/verify?token=secret",
    "This URL looks suspicious",
  );

  test("keep the hostname and outcome, never the path or query", () => {
    expect(classifyLinkCreationError("safety", refused)).toEqual({
      step: "safety",
      code: "BAD_REQUEST",
      serverError: false,
      host: "paypa1-login.example.com",
      outcome: "blocked-lookalike-host",
    });
  });
});

// Against a real MySQL; set TEST_DATABASE_URL to run it (CONTRIBUTING.md, "Database tests").
describe.skipIf(!process.env.TEST_DATABASE_URL)("recordLinkCreationFailures (MySQL)", () => {
  const userId = "failures_test";
  const clear = () => db.delete(linkCreationFailure).where(eq(linkCreationFailure.userId, userId));
  afterAll(clear);

  test("stores the account on every row and the host only for safety rejections", async () => {
    await clear();
    const refused = new UrlSafetyError(
      "blocked-pre-llm",
      "https://login.example.net/verify?token=secret",
      "This URL looks suspicious",
    );
    await recordLinkCreationFailures(db, "dashboard", userId, [
      classifyLinkCreationError("safety", refused),
      classifyLinkCreationError("db", new Error("Failed query")),
    ]);

    const rows = await db
      .select({
        userId: linkCreationFailure.userId,
        step: linkCreationFailure.step,
        host: linkCreationFailure.host,
        outcome: linkCreationFailure.outcome,
      })
      .from(linkCreationFailure)
      .where(eq(linkCreationFailure.userId, userId))
      .orderBy(linkCreationFailure.id);
    expect(rows).toEqual([
      { userId, step: "safety", host: "login.example.net", outcome: "blocked-pre-llm" },
      { userId, step: "db", host: null, outcome: null },
    ]);
  });
});
