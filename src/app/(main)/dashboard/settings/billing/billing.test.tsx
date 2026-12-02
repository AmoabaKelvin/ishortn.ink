import { describe, expect, test } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { TRPCReactProvider } from "@/trpc/react";

import Billing from "./billing";

import type { Subscription } from "@/server/db/schema";
import type { RouterOutputs } from "@/trpc/shared";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

const noop = () => {};
const router: AppRouterInstance = {
  back: noop,
  forward: noop,
  refresh: noop,
  push: noop,
  replace: noop,
  prefetch: noop,
};

const DAY = 24 * 60 * 60 * 1000;

function row(overrides: Partial<Subscription> = {}): Subscription {
  return {
    id: 1,
    userId: "user_billing_test",
    orderId: 1,
    subscriptionId: 943001,
    customerId: 1,
    renewsAt: new Date(Date.now() + 20 * DAY),
    createdAt: new Date(Date.now() - 40 * DAY),
    endsAt: null,
    status: "active",
    plan: "pro",
    billingInterval: "monthly",
    variantId: 1811616,
    productId: 0,
    providerUpdatedAt: null,
    pausedUntil: null,
    promoDiscountEndedAt: null,
    cardBrand: "visa",
    cardLastFour: "4242",
    billingProvider: "lemonsqueezy",
    providerSubscriptionId: null,
    providerCustomerId: null,
    providerPriceId: null,
    ...overrides,
  };
}

// Static render: effects and queries never run, so only the markup for the row is checked.
function render(subscription: Subscription) {
  // SAFETY: Billing reads only these fields of subscriptions.get.
  const subscriptions = {
    subscriptions: subscription,
    plan: "pro",
    planMode: "pro",
    subscriptionMode: "update",
  } as RouterOutputs["subscriptions"]["get"];
  return renderToStaticMarkup(
    <AppRouterContext.Provider value={router}>
      <TRPCReactProvider>
        <Billing
          subscriptions={subscriptions}
          promo={null}
          latestCheckout={null}
          returnedFromCheckout={false}
        />
      </TRPCReactProvider>
    </AppRouterContext.Provider>,
  );
}

const hrefs = (html: string) =>
  [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));

describe("Billing actions", () => {
  test("a Lemon Squeezy row gets Update card, Invoices and Cancel plan, never the portal", () => {
    const html = render(row());

    expect(html).toContain(">Update card</a>");
    expect(html).toContain(">Invoices</button>");
    expect(html).toContain(">Cancel plan</button>");
    expect(html).not.toContain("Invoices &amp; payment method");
    expect(hrefs(html)).toEqual(["/dashboard/settings/billing/update-payment?source=settings"]);
  });

  test("a past-due Lemon Squeezy row updates the card in-app too", () => {
    const html = render(row({ status: "past_due" }));

    expect(html).toContain("Your last payment failed.");
    expect(hrefs(html)).toEqual([
      "/dashboard/settings/billing/update-payment?source=settings",
      "/dashboard/settings/billing/update-payment?source=settings",
    ]);
  });

  test("a Paddle row keeps the portal button", () => {
    const html = render(
      row({
        billingProvider: "paddle",
        subscriptionId: 0,
        providerSubscriptionId: "sub_01test",
        providerCustomerId: "ctm_01test",
      }),
    );

    expect(html).toContain("Invoices &amp; payment method");
    expect(html).not.toContain(">Update card</a>");
  });
});
