import { afterAll, beforeAll, beforeEach, describe, expect, spyOn, test } from "bun:test";

import { lemonSqueezySetup } from "@lemonsqueezy/lemonsqueezy.js";
import { eq } from "drizzle-orm";

import { env } from "@/env.mjs";
import { paidPlan } from "@/lib/billing/entitlements";
import { pauseResumesAt, scheduledPause } from "@/lib/billing/plans";
import { db } from "@/server/db";
import * as schema from "@/server/db/schema";

import { stubCloudflareContext } from "../../../../../test/cloudflare-context";
import { lemonsqueezyRouter } from "./lemonsqueezy.procedure";

import type { TRPCContext } from "../../trpc";
import type { Mock } from "bun:test";

// The cancel flow against a real MySQL, with Lemon Squeezy answered by a stubbed fetch. Set
// TEST_DATABASE_URL to run it; see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const USER_ID = "ls_cancel_flow_test";
const SUBSCRIPTION_ID = 943001;
const PRO_MONTHLY_VARIANT = 1811616;
const PRO_ANNUAL_VARIANT = 1809620;
const DAY = 24 * 60 * 60 * 1000;

type CheckoutBody = {
  data: {
    attributes: {
      checkout_data: {
        custom: Record<string, string>;
        discount_code?: string;
        name?: string;
        billing_address?: { country?: string };
      };
      checkout_options?: { button_color?: string };
      product_options?: { description?: string };
    };
  };
};

type CaptureBody = {
  event: string;
  distinct_id: string;
  properties: Record<string, string | number | boolean>;
};

type PatchBody = {
  data: {
    attributes: { pause?: { mode: string; resumes_at: string } | null; cancelled?: boolean };
  };
};

describe.skipIf(!testDatabaseUrl)("lemonsqueezy cancel flow (MySQL)", () => {
  let restoreContext: () => void;
  let fetchSpy: Mock<typeof fetch>;
  let requests: { method: string; url: string; body: PatchBody | null }[];
  let updatedAt = Date.now();

  // Answers every provider call with the subscription in `status`, echoing the requested pause.
  function provider(status: string) {
    fetchSpy.mockImplementation(async (input, init) => {
      // SAFETY: the Lemon Squeezy client always passes a string URL and a string JSON body.
      const body = init?.body ? (JSON.parse(init.body as string) as PatchBody) : null;
      requests.push({ method: init?.method ?? "GET", url: String(input), body });
      const pause = body?.data.attributes.pause ?? null;
      updatedAt += 1000;
      return Response.json({
        data: {
          id: String(SUBSCRIPTION_ID),
          attributes: {
            status,
            pause,
            variant_id: PRO_MONTHLY_VARIANT,
            product_id: 0,
            renews_at: new Date(Date.now() + 20 * DAY).toISOString(),
            ends_at: status === "cancelled" ? new Date(Date.now() + 20 * DAY).toISOString() : null,
            updated_at: new Date(updatedAt).toISOString(),
          },
        },
      });
    });
  }

  function caller(headers = new Headers()) {
    // SAFETY: the procedures under test read only ctx.auth.userId from auth.
    const auth = { userId: USER_ID } as TRPCContext["auth"];
    return lemonsqueezyRouter.createCaller({ db, auth, headers });
  }

  async function seed(subscription: Partial<typeof schema.subscription.$inferInsert> = {}) {
    await db.insert(schema.subscription).values({
      userId: USER_ID,
      subscriptionId: SUBSCRIPTION_ID,
      customerId: 1,
      status: "active",
      plan: "pro",
      variantId: PRO_MONTHLY_VARIANT,
      renewsAt: new Date(Date.now() + 20 * DAY),
      ...subscription,
    });
  }

  const stored = () =>
    db.query.subscription.findFirst({ where: eq(schema.subscription.userId, USER_ID) });
  const cancellations = () =>
    db.query.subscriptionCancellation.findMany({
      where: eq(schema.subscriptionCancellation.userId, USER_ID),
    });

  async function cleanup() {
    await db
      .delete(schema.subscriptionCancellation)
      .where(eq(schema.subscriptionCancellation.userId, USER_ID));
    await db.delete(schema.checkoutStart).where(eq(schema.checkoutStart.userId, USER_ID));
    await db.delete(schema.subscription).where(eq(schema.subscription.userId, USER_ID));
    const links = await db
      .select({ id: schema.link.id })
      .from(schema.link)
      .where(eq(schema.link.userId, USER_ID));
    for (const { id } of links) {
      await db.delete(schema.linkVisit).where(eq(schema.linkVisit.linkId, id));
    }
    await db.delete(schema.link).where(eq(schema.link.userId, USER_ID));
    await db.delete(schema.user).where(eq(schema.user.id, USER_ID));
  }

  beforeAll(() => {
    if (!env.DATABASE_URL) Object.assign(env, { DATABASE_URL: testDatabaseUrl });
    Object.assign(env, {
      LEMONSQUEEZY_API_KEY: "test-key",
      LEMONSQUEEZY_STORE_ID: "1",
      LEMONSQUEEZY_WEBHOOK_SECRET: "test-secret",
      DISCORD_WEBHOOK_URL: undefined,
      // Captures go to the stubbed fetch, never to a real PostHog project.
      NEXT_PUBLIC_POSTHOG_HOST: "https://posthog.test",
      NEXT_PUBLIC_POSTHOG_KEY: "phc_test",
    });
    // Also set directly: another test file replaces configureLemonSqueezy with a no-op for the run.
    lemonSqueezySetup({ apiKey: "test-key" });
    restoreContext = stubCloudflareContext();
    fetchSpy = spyOn(globalThis, "fetch");
  });

  beforeEach(async () => {
    requests = [];
    fetchSpy.mockReset();
    await cleanup();
    await db.insert(schema.user).values({ id: USER_ID, email: `${USER_ID}@example.com` });
  });

  afterAll(async () => {
    fetchSpy.mockRestore();
    restoreContext();
    Object.assign(env, { NEXT_PUBLIC_POSTHOG_HOST: undefined, NEXT_PUBLIC_POSTHOG_KEY: undefined });
    await cleanup();
  });

  test.each([1, 2, 3])(
    "a %p month pause keeps the paid period and starts at renewal",
    async (months) => {
      const renewsAt = new Date(Math.floor((Date.now() + 20 * DAY) / 1000) * 1000);
      await seed({ renewsAt });
      provider("paused");

      const result = await caller().pauseSubscription({
        months,
        reason: "temporary_pause",
        feedback: "Back soon",
      });

      // Lemon Squeezy pauses at once, so nothing is sent until just before renewal.
      expect(requests).toHaveLength(0);
      const row = await stored();
      expect(row?.status).toBe("active");
      expect(paidPlan(row)).toBe("pro");
      expect(row?.pausedUntil).toBeNull();
      expect(row?.pauseScheduledUntil).toEqual(pauseResumesAt(months, renewsAt));
      expect(scheduledPause(row)).toEqual({
        startsAt: renewsAt,
        resumesAt: pauseResumesAt(months, renewsAt),
      });
      expect(result.message).toContain("Your subscription pauses on");

      const records = await cancellations();
      expect(records).toHaveLength(1);
      expect(records[0]).toMatchObject({
        subscriptionId: SUBSCRIPTION_ID,
        fromPlan: "pro",
        toPlan: "free",
        billingInterval: "monthly",
        variantId: PRO_MONTHLY_VARIANT,
        reason: "temporary_pause",
        feedback: "Back soon",
        offerShown: "pause",
        outcome: "paused",
        pauseMonths: months,
      });
    },
  );

  test("a pause asked for inside the last hour before renewal is sent at once from renewal", async () => {
    const renewsAt = new Date(Math.floor((Date.now() + 30 * 60 * 1000) / 1000) * 1000);
    await seed({ renewsAt });
    provider("paused");

    await caller().pauseSubscription({ months: 2, reason: "other" });

    const patch = requests.find((request) => request.method === "PATCH");
    expect(patch?.url).toContain(`/v1/subscriptions/${SUBSCRIPTION_ID}`);
    expect(patch?.body?.data.attributes.pause).toEqual({
      mode: "void",
      resumes_at: pauseResumesAt(2, renewsAt).toISOString(),
    });
    const row = await stored();
    expect(row?.status).toBe("paused");
    expect(row?.pausedUntil).toEqual(pauseResumesAt(2, renewsAt));
    expect(row?.pauseScheduledUntil).toBeNull();
  });

  test("a scheduled pause can't be requested twice and is resumed without a provider call", async () => {
    await seed({ pauseScheduledUntil: new Date(Date.now() + 50 * DAY) });
    provider("active");

    expect(caller().pauseSubscription({ months: 1, reason: "other" })).rejects.toThrow(
      "Your subscription is already set to pause.",
    );
    expect(caller().downgradeWithFeedback({ targetPlan: "free", reason: "other" })).rejects.toThrow(
      "Your subscription is set to pause. Resume it before changing plans.",
    );

    await caller().resumeSubscription();
    expect(requests).toHaveLength(0);
    const row = await stored();
    expect(row?.status).toBe("active");
    expect(row?.pauseScheduledUntil).toBeNull();
  });

  test.each([
    ["past_due", {}],
    ["on_trial", {}],
    ["cancelled", { endsAt: new Date(Date.now() + 5 * DAY) }],
    ["paused", {}],
    ["active", { variantId: PRO_ANNUAL_VARIANT }],
  ] as const)("a %s subscription can't be paused", async (status, overrides) => {
    await seed({ status, ...overrides });
    provider("paused");

    expect(caller().pauseSubscription({ months: 1, reason: "other" })).rejects.toThrow(
      "Only an active monthly subscription can be paused.",
    );
    expect(requests).toHaveLength(0);
    expect(await cancellations()).toHaveLength(0);
  });

  test("subscriptionInvoices lists only the caller's subscription invoices", async () => {
    await seed();
    fetchSpy.mockImplementation(async (input) => {
      requests.push({ method: "GET", url: String(input), body: null });
      const invoice = (id: string, subscriptionId: number) => ({
        type: "subscription-invoices",
        id,
        attributes: {
          subscription_id: subscriptionId,
          status: "paid",
          status_formatted: "Paid",
          refunded: false,
          total_formatted: "$5.00",
          urls: { invoice_url: `https://app.lemonsqueezy.com/invoices/${id}` },
          created_at: "2026-11-01T10:00:00.000000Z",
        },
      });
      return Response.json({
        meta: { page: { currentPage: 2, lastPage: 3 } },
        data: [invoice("501", SUBSCRIPTION_ID), invoice("502", SUBSCRIPTION_ID + 1)],
      });
    });

    const page = await caller().subscriptionInvoices({ cursor: 2 });

    const url = new URL(requests[0]?.url ?? "");
    expect(url.pathname).toBe("/v1/subscription-invoices");
    expect(url.searchParams.get("filter[subscription_id]")).toBe(String(SUBSCRIPTION_ID));
    expect(url.searchParams.get("page[number]")).toBe("2");
    expect(url.searchParams.get("page[size]")).toBe("24");
    expect(page).toEqual({
      invoices: [
        {
          id: "501",
          createdAt: "2026-11-01T10:00:00.000000Z",
          total: "$5.00",
          status: "paid",
          statusLabel: "Paid",
          refunded: false,
          invoiceUrl: "https://app.lemonsqueezy.com/invoices/501",
        },
      ],
      nextCursor: 3,
    });
  });

  test("subscriptionInvoices is empty without a subscription and fails on a provider error", async () => {
    expect(await caller().subscriptionInvoices({})).toEqual({ invoices: [], nextCursor: null });
    expect(requests).toHaveLength(0);

    await seed();
    fetchSpy.mockImplementation(async () => Response.json({ errors: [] }, { status: 500 }));
    await expect(caller().subscriptionInvoices({})).rejects.toThrow(
      "Our payment provider is unavailable right now.",
    );
  });

  test("a month count outside 1-3 is rejected", async () => {
    await seed();
    expect(caller().pauseSubscription({ months: 4, reason: "other" })).rejects.toThrow();
  });

  test("cancelling records the reason with the pause offer shown", async () => {
    await seed();
    provider("cancelled");

    const result = await caller().downgradeWithFeedback({
      targetPlan: "free",
      reason: "too_expensive",
      additionalFeedback: "Costs too much",
    });
    expect(result.status).toBe("cancelled");
    expect(requests.find((request) => request.method === "DELETE")).toBeDefined();

    const records = await cancellations();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      fromPlan: "pro",
      toPlan: "free",
      reason: "too_expensive",
      feedback: "Costs too much",
      offerShown: "pause",
      outcome: "cancelled",
      pauseMonths: null,
    });
  });

  test("cancelling an annual subscription records that no pause was offered", async () => {
    await seed({ variantId: PRO_ANNUAL_VARIANT, billingInterval: "annual" });
    provider("cancelled");

    await caller().downgradeWithFeedback({ targetPlan: "free", reason: "other" });

    const records = await cancellations();
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      billingInterval: "annual",
      offerShown: "none",
      outcome: "cancelled",
      feedback: null,
    });
  });

  test("resuming a paused subscription unpauses it", async () => {
    await seed({ status: "paused", pausedUntil: new Date(Date.now() + 30 * DAY) });
    provider("active");

    await caller().resumeSubscription();

    const patch = requests.find((request) => request.method === "PATCH");
    expect(patch?.body?.data.attributes).toEqual({ pause: null });
    const row = await stored();
    expect(row?.status).toBe("active");
    expect(row?.pausedUntil).toBeNull();
  });

  test("resuming a cancelled subscription uncancels it", async () => {
    await seed({ status: "cancelled", endsAt: new Date(Date.now() + 5 * DAY) });
    provider("active");

    await caller().resumeSubscription();

    const patch = requests.find((request) => request.method === "PATCH");
    expect(patch?.body?.data.attributes).toEqual({ cancelled: false });
  });

  test("a paused subscriber can't start a second subscription", async () => {
    await seed({ status: "paused" });
    provider("active");

    expect(caller().createCheckoutOrUpdate({ plan: "pro" })).rejects.toThrow(
      "Your subscription is paused. Resume it before changing plans.",
    );
    expect(requests).toHaveLength(0);
  });

  test("an unpaid subscriber is sent to the card update instead of a second checkout", async () => {
    await seed({ status: "unpaid" });
    provider("unpaid");

    const result = await caller().createCheckoutOrUpdate({
      plan: "ultra",
      displayedPlanMode: "free",
    });
    expect(result).toEqual({
      status: "redirect",
      url: "/dashboard/settings/billing/update-payment?source=pricing_unpaid",
    });
    expect(requests).toHaveLength(0);

    // Recorded in the background, so wait for the row.
    let starts: (typeof schema.checkoutStart.$inferSelect)[] = [];
    for (let attempt = 0; attempt < 20 && starts.length === 0; attempt++) {
      starts = await db.query.checkoutStart.findMany({
        where: eq(schema.checkoutStart.userId, USER_ID),
      });
      if (starts.length === 0) await Bun.sleep(25);
    }
    expect(starts).toMatchObject([
      { plan: "pro", interval: "monthly", source: "unpaid_recovery", provider: "lemonsqueezy" },
    ]);
  });

  test("an unpaid subscriber can still ask for a new subscription", async () => {
    await seed({ status: "unpaid" });
    const posted: string[] = [];
    fetchSpy.mockImplementation(async (input) => {
      posted.push(String(input));
      return Response.json({ data: { id: "1", attributes: { url: "https://pay.test/c/2" } } });
    });

    const result = await caller().createCheckoutOrUpdate({ plan: "pro", newSubscription: true });
    expect(result).toEqual({ status: "redirect", url: "https://pay.test/c/2" });
    expect(posted.some((url) => url.includes("/v1/checkouts"))).toBe(true);
  });

  test("a hidden-clicks checkout names the count and prefills the name and country", async () => {
    await db.update(schema.user).set({ name: "Ada Lovelace" }).where(eq(schema.user.id, USER_ID));
    const [inserted] = await db
      .insert(schema.link)
      .values({ userId: USER_ID, alias: `${USER_ID}_link`, url: "https://example.com" })
      .$returningId();
    const old = new Date(Date.now() - 30 * DAY);
    await db.insert(schema.linkVisit).values([
      { linkId: inserted!.id, createdAt: old },
      { linkId: inserted!.id, createdAt: old },
      { linkId: inserted!.id, createdAt: new Date() },
    ]);
    const posted: { url: string; body: string }[] = [];
    fetchSpy.mockImplementation(async (input, init) => {
      // SAFETY: both the Lemon Squeezy client and the PostHog capture send string JSON bodies.
      posted.push({ url: String(input), body: init?.body as string });
      return Response.json({ data: { id: "1", attributes: { url: "https://pay.test/c/1" } } });
    });

    await caller(new Headers({ "cf-ipcountry": "GB" })).createCheckoutOrUpdate({
      plan: "pro",
      source: "sidebar_hidden_clicks",
    });

    const checkout = posted.find((request) => request.url.includes("/v1/checkouts"));
    // SAFETY: the checkout request body is the JSON:API document the client builds.
    const attributes = (JSON.parse(checkout?.body ?? "null") as CheckoutBody).data.attributes;
    expect(attributes.product_options?.description).toContain(
      "Your 2 clicks older than 7 days show as soon as you upgrade.",
    );
    expect(attributes.checkout_options?.button_color).toBe("#2563eb");
    expect(attributes.checkout_data).toMatchObject({
      name: "Ada Lovelace",
      billing_address: { country: "GB" },
    });
  });

  test("a new checkout carries its attribution into custom data and checkout_started", async () => {
    const posted: { url: string; body: string }[] = [];
    fetchSpy.mockImplementation(async (input, init) => {
      // SAFETY: both the Lemon Squeezy client and the PostHog capture send string JSON bodies.
      posted.push({ url: String(input), body: init?.body as string });
      return Response.json({ data: { id: "1", attributes: { url: "https://pay.test/c/1" } } });
    });

    const result = await caller().createCheckoutOrUpdate({
      plan: "pro",
      interval: "annual",
      source: "browser-extension",
      utm: { utm_source: "browser-extension", utm_campaign: "popup" },
    });
    expect(result).toEqual({ status: "redirect", url: "https://pay.test/c/1" });

    const checkout = posted.find((request) => request.url.includes("/v1/checkouts"));
    // SAFETY: the checkout request body is the JSON:API document the client builds.
    const checkoutData = (JSON.parse(checkout?.body ?? "null") as CheckoutBody).data.attributes
      .checkout_data;
    expect(checkoutData.custom).toMatchObject({
      user_id: USER_ID,
      source: "browser-extension",
      utm_source: "browser-extension",
      utm_campaign: "popup",
    });
    // The code rides along only while a promo runs; custom data mirrors whatever was sent.
    expect(checkoutData.custom.discount_code).toBe(checkoutData.discount_code);

    const captureRequest = posted.find((request) => request.url.startsWith("https://posthog.test"));
    // SAFETY: captureServerEvent sends this JSON shape.
    const capture = JSON.parse(captureRequest?.body ?? "null") as CaptureBody;
    expect(capture).toMatchObject({
      event: "checkout_started",
      distinct_id: USER_ID,
      properties: {
        plan: "pro",
        interval: "annual",
        source: "browser-extension",
        utm_source: "browser-extension",
        utm_campaign: "popup",
      },
    });
    expect(capture.properties.discount_code).toBe(checkoutData.discount_code);
  });
  /** Waits for the request a background task sends, or gives up after half a second. */
  async function waitFor<T>(find: () => T | undefined) {
    for (let attempt = 0; attempt < 20; attempt++) {
      const found = find();
      if (found !== undefined) return found;
      await Bun.sleep(25);
    }
    return undefined;
  }

  test("a direct-checkout arrival on a Free account just reset for the month opens the checkout", async () => {
    // The 11 Dec arrival: an account from a previous month whose link counter the dashboard had
    // just reset, opening Pro monthly from the locked analytics range.
    await db
      .update(schema.user)
      .set({ createdAt: new Date(Date.now() - 25 * DAY), lastLinkCountReset: new Date() })
      .where(eq(schema.user.id, USER_ID));
    fetchSpy.mockImplementation(async () =>
      Response.json({ data: { id: "1", attributes: { url: "https://pay.test/c/1" } } }),
    );

    const result = await caller().createCheckoutOrUpdate({
      plan: "pro",
      interval: "monthly",
      displayedPlanMode: "free",
      source: "analytics_range",
      utm: {},
    });
    expect(result).toEqual({ status: "redirect", url: "https://pay.test/c/1" });

    let starts: (typeof schema.checkoutStart.$inferSelect)[] = [];
    for (let attempt = 0; attempt < 20 && starts.length === 0; attempt++) {
      starts = await db.query.checkoutStart.findMany({
        where: eq(schema.checkoutStart.userId, USER_ID),
      });
      if (starts.length === 0) await Bun.sleep(25);
    }
    expect(starts).toMatchObject([
      { plan: "pro", interval: "monthly", source: "analytics_range", provider: "lemonsqueezy" },
    ]);
  });

  test("a failed checkout records checkout_failed with where it was opened from", async () => {
    const posted: { url: string; body: string }[] = [];
    fetchSpy.mockImplementation(async (input, init) => {
      // SAFETY: both the Lemon Squeezy client and the PostHog capture send string JSON bodies.
      posted.push({ url: String(input), body: init?.body as string });
      if (String(input).startsWith("https://posthog.test")) return new Response(null);
      return Response.json({ errors: [{ status: "500", title: "Server Error" }] }, { status: 500 });
    });

    expect(
      caller().createCheckoutOrUpdate({
        plan: "pro",
        interval: "monthly",
        source: "analytics_range",
      }),
    ).rejects.toThrow("Our payment provider is unavailable right now.");

    const captureRequest = await waitFor(() =>
      posted.find((request) => request.url.startsWith("https://posthog.test")),
    );
    // SAFETY: captureServerEvent sends this JSON shape.
    const capture = JSON.parse(captureRequest?.body ?? "null") as CaptureBody;
    expect(capture).toMatchObject({
      event: "checkout_failed",
      distinct_id: USER_ID,
      properties: {
        plan: "pro",
        interval: "monthly",
        source: "analytics_range",
        error_class: "INTERNAL_SERVER_ERROR",
      },
    });
    expect(
      await db.query.checkoutStart.findMany({ where: eq(schema.checkoutStart.userId, USER_ID) }),
    ).toHaveLength(0);
  });
});
