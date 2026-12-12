import { afterEach, describe, expect, test } from "bun:test";

import { env } from "@/env.mjs";
import { isOwnerOnPaidPlan } from "@/server/lib/user-plan";

import {
  accountGraceNotice,
  effectivePlan,
  graceUsagePlan,
  NO_GRACE,
  paidPlan,
  teamAccess,
} from "./entitlements";
import { getPlanCaps, resolvePlan } from "./plans";
import { isSelfHosted } from "./self-hosted";

import type { Subscription } from "@/server/db/schema";
import type { DbClient } from "@/server/lib/user-plan";

const NOW = new Date("2026-12-12T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

const initial = env.SELF_HOSTED;
function setSelfHosted(value: "true" | "false" | undefined) {
  Object.assign(env, { SELF_HOSTED: value });
}

afterEach(() => setSelfHosted(initial));

function sub(overrides: Partial<Subscription>): Subscription {
  return {
    id: 1,
    userId: "user_1",
    orderId: 10,
    subscriptionId: 100,
    customerId: 1000,
    renewsAt: null,
    createdAt: new Date(NOW.getTime() - 10 * DAY),
    endsAt: null,
    status: "expired",
    plan: "pro",
    billingInterval: "monthly",
    variantId: 1811616,
    productId: 0,
    providerUpdatedAt: null,
    pausedUntil: null,
    cardBrand: null,
    cardLastFour: null,
    billingProvider: "lemonsqueezy",
    providerSubscriptionId: null,
    providerCustomerId: null,
    providerPriceId: null,
    ...overrides,
  };
}

// Fails the test if the paid-plan check reaches the database.
const noDb = new Proxy(
  {},
  {
    get() {
      throw new Error("isOwnerOnPaidPlan queried the database");
    },
  },
);
// SAFETY: the self-hosted short-circuit returns before touching the client; any access throws.
const unusedDb = noDb as DbClient;

describe("SELF_HOSTED unset", () => {
  test("is off", () => {
    setSelfHosted(undefined);
    expect(isSelfHosted()).toBe(false);
  });

  test("an account without a subscription is Free", () => {
    setSelfHosted(undefined);
    expect(resolvePlan(null, NOW.getTime())).toBe("free");
    expect(paidPlan(null, NOW)).toBe("free");
    expect(effectivePlan(null, NO_GRACE, NOW)).toBe("free");
    expect(getPlanCaps(effectivePlan(null, NO_GRACE, NOW)).linksLimit).toBe(30);
  });

  test("an expired subscription is Free and a team owner on Free is read-only after grace", () => {
    setSelfHosted(undefined);
    expect(resolvePlan(sub({ status: "expired" }), NOW.getTime())).toBe("free");
    expect(effectivePlan(sub({ status: "expired" }), NO_GRACE, NOW)).toBe("free");
    expect(teamAccess("free", new Date(NOW.getTime() - DAY), NOW).readOnly).toBe(true);
  });

  test("an active subscription keeps its plan", () => {
    setSelfHosted(undefined);
    expect(resolvePlan(sub({ status: "active" }), NOW.getTime())).toBe("pro");
    expect(paidPlan(sub({ status: "active" }), NOW)).toBe("pro");
  });

  test("SELF_HOSTED=false is off", () => {
    setSelfHosted("false");
    expect(isSelfHosted()).toBe(false);
    expect(effectivePlan(null, NO_GRACE, NOW)).toBe("free");
  });
});

describe("SELF_HOSTED=true", () => {
  test("is on", () => {
    setSelfHosted("true");
    expect(isSelfHosted()).toBe(true);
  });

  test("an account without a subscription has Ultra entitlements", () => {
    setSelfHosted("true");
    expect(resolvePlan(null, NOW.getTime())).toBe("ultra");
    expect(paidPlan(null, NOW)).toBe("ultra");
    expect(effectivePlan(null, NO_GRACE, NOW)).toBe("ultra");
    expect(graceUsagePlan(null, NO_GRACE, NOW)).toBe("ultra");
    expect(getPlanCaps(effectivePlan(null, NO_GRACE, NOW))).toEqual({});
  });

  test.each(["expired", "cancelled", "past_due", "unpaid", "paused"])(
    "a %s subscription still has Ultra",
    (status) => {
      setSelfHosted("true");
      const row = sub({ status, endsAt: new Date(NOW.getTime() - DAY) });
      expect(resolvePlan(row, NOW.getTime())).toBe("ultra");
      expect(effectivePlan(row, NO_GRACE, NOW)).toBe("ultra");
    },
  );

  test("a recorded grace period shows no notice and teams stay writable", () => {
    setSelfHosted("true");
    const grace = {
      planGracePlan: "pro" as const,
      planGraceEndsAt: new Date(NOW.getTime() + DAY),
      planGraceReason: "lapsed" as const,
    };
    expect(accountGraceNotice(grace, null, NOW)).toBeNull();
    const ownerPlan = effectivePlan(null, NO_GRACE, NOW);
    expect(teamAccess(ownerPlan, new Date(NOW.getTime() - DAY), NOW).readOnly).toBe(false);
  });

  test("the redirect path's paid-plan check skips the database", async () => {
    setSelfHosted("true");
    expect(await isOwnerOnPaidPlan("user_1", null, unusedDb)).toBe(true);
  });
});
