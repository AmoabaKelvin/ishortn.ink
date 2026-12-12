import { redirect } from "next/navigation";
import { z } from "zod";

import { subscribedPlan } from "@/lib/billing/entitlements";
import { subscriptionInterval } from "@/lib/billing/plans";
import { getActivePromo } from "@/lib/billing/promo";
import { isSelfHosted } from "@/lib/billing/self-hosted";
import { HIDDEN_CLICKS_SOURCES } from "@/lib/billing/upgrade";
import { api } from "@/trpc/server";

import { PricingCards } from "./_components/pricing-cards";

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Pricing" };

export const dynamic = "force-dynamic";

async function PricingPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // No billing on a self-hosted instance.
  if (isSelfHosted()) redirect("/dashboard");
  const { plan: planParam, source: sourceParam } = await props.searchParams;
  const source = z.string().optional().catch(undefined).parse(sourceParam);
  // Arrivals from a hidden-clicks prompt get the count in their reason line; null on paid plans.
  const [subscriptions, upgradeSignals] = await Promise.all([
    api.subscriptions.get.query(),
    source && HIDDEN_CLICKS_SOURCES.has(source)
      ? api.subscriptions.upgradeSignals.query().catch(() => null)
      : null,
  ]);
  const subscription = subscriptions.subscriptions ?? null;
  const currentInterval = subscriptionInterval(subscription);
  // A paused subscriber resumes on the plan they hold instead of starting a new checkout.
  const isPaused = subscriptions.subscriptionMode === "resume" && subscription?.status === "paused";
  // The discount code only rides on new checkouts; plan changes for subscribers are not discounted.
  // An unpaid subscriber is sent to restore their subscription at its own price instead.
  const promo =
    subscriptions.subscriptionMode === "checkout" && !subscriptions.unpaidRecoveryPlan
      ? getActivePromo()
      : null;

  return (
    <PricingCards
      // A checkout link followed from the sidebar while already here remounts the cards, so their
      // arrival-only ?plan= handling starts it.
      key={String(planParam ?? "")}
      currentPlan={isPaused ? subscribedPlan(subscription) : subscriptions.plan}
      currentInterval={currentInterval}
      subscriptionMode={subscriptions.subscriptionMode}
      renewsAt={subscription?.renewsAt ?? null}
      promo={promo}
      subscription={subscription}
      planMode={subscriptions.planMode}
      unpaidRecoveryPlan={subscriptions.unpaidRecoveryPlan}
      hiddenClicks={upgradeSignals?.hiddenClicks ?? 0}
    />
  );
}

export default PricingPage;
