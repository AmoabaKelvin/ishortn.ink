import { afterAll, beforeAll, describe, expect, test } from "bun:test";

import { env } from "@/env.mjs";

import { GET } from "./route";

const SECRET = "checkout-reminder-route-test-secret";
const saved = { CRON_SECRET: env.CRON_SECRET, EMAIL_FROM_LIFECYCLE: env.EMAIL_FROM_LIFECYCLE };

const call = (secret = SECRET) =>
  GET(
    new Request("http://localhost/api/cron/checkout-reminder", {
      headers: { Authorization: `Bearer ${secret}` },
    }),
  );

beforeAll(() => {
  Object.assign(env, { CRON_SECRET: SECRET, EMAIL_FROM_LIFECYCLE: undefined });
});

afterAll(() => {
  Object.assign(env, saved);
});

describe("GET /api/cron/checkout-reminder", () => {
  test("rejects requests without the cron secret", async () => {
    expect((await call("wrong-secret-of-same-length-xxxxxxx")).status).toBe(401);
  });

  test("skips without sending when the lifecycle sender isn't configured", async () => {
    const response = await call();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      success: true,
      result: { skipped: "sender not configured" },
    });
  });
});
