import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";

import { env } from "@/env.mjs";

import { captureServerEvent } from "./posthog-server";

// test/setup.ts unsets the PostHog key; these tests configure a fake one and intercept fetch, so
// nothing leaves the process.
describe("captureServerEvent", () => {
  const original = {
    NEXT_PUBLIC_POSTHOG_KEY: env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: env.NEXT_PUBLIC_POSTHOG_HOST,
  };
  let fetchSpy: ReturnType<typeof spyOn<typeof globalThis, "fetch">>;

  beforeEach(() => {
    Object.assign(env, {
      NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
      NEXT_PUBLIC_POSTHOG_HOST: "https://posthog.invalid",
    });
    fetchSpy = spyOn(globalThis, "fetch").mockResolvedValue(new Response(null, { status: 200 }));
  });

  afterEach(() => {
    fetchSpy.mockRestore();
    Object.assign(env, original);
  });

  test("sends the event under the user's id", () => {
    captureServerEvent({ id: "user_1", email: "ada@example.com" }, "extension_limit_hit", {
      plan: "free",
      limit_key: "monthly_links",
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const init = fetchSpy.mock.calls[0]?.[1];
    expect(JSON.parse(String(init?.body))).toMatchObject({
      api_key: "phc_test",
      event: "extension_limit_hit",
      distinct_id: "user_1",
      properties: { plan: "free", limit_key: "monthly_links" },
    });
  });

  test("sends nothing for internal accounts", () => {
    captureServerEvent({ id: "user_qa", email: "ishortn-phqa-7@example.com" }, "checkout_started");
    captureServerEvent({ id: "user_bot", email: "bot@mail.ishortn.ink" }, "extension_connected");
    captureServerEvent(
      { id: "user_team", email: "team@example.com", isInternal: true },
      "order_completed",
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("sends nothing for addresses listed in INTERNAL_EMAILS", () => {
    const { INTERNAL_EMAILS } = env;
    Object.assign(env, { INTERNAL_EMAILS: "team@example.com" });
    try {
      captureServerEvent({ id: "user_team", email: "Team@Example.com" }, "checkout_started");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      Object.assign(env, { INTERNAL_EMAILS });
    }
  });

  test("sends real users' events without internal properties", () => {
    captureServerEvent(
      { id: "user_1", email: "ada@example.com", isInternal: false },
      "order_completed",
    );
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(body.properties).not.toHaveProperty("internal");
    expect(body.properties).not.toHaveProperty("$set");
  });

  test("sends nothing when the user has no email", () => {
    captureServerEvent({ id: "user_missing", email: null }, "checkout_failed");
    captureServerEvent({ id: "user_missing", email: undefined }, "checkout_started");
    captureServerEvent({ id: "user_missing", email: "" }, "order_completed");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("sends nothing when PostHog isn't configured", () => {
    Object.assign(env, { NEXT_PUBLIC_POSTHOG_KEY: undefined });
    captureServerEvent({ id: "user_1", email: "ada@example.com" }, "extension_link_created");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
