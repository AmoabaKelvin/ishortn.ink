"use client";

import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { PLAN_NAMES } from "@/lib/billing/entitlements";
import { CHECKOUT_FAILED_MESSAGE, STALE_BILLING_MESSAGE } from "@/lib/billing/plan-change-copy";
import { scheduledPause } from "@/lib/billing/plans";
import {
  planPriceDisplay,
  planPriceShort,
  resolveBillingInterval,
  subscribedPriceDisplay,
} from "@/lib/billing/pricing";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

import {
  CheckoutHandoffPanel,
  useCheckoutHandoff,
} from "../../pricing/_components/checkout-handoff";
import { DowngradeFeedbackModal } from "../../pricing/_components/downgrade-feedback-modal";
import { PlanChangeConfirmDialog } from "../../pricing/_components/plan-change-confirm-dialog";

import type { BillingInterval, Plan, SubscriptionMode } from "@/lib/billing/plans";
import type { PlanPriceDisplay, SubscriptionDiscount } from "@/lib/billing/pricing";
import type { Promo } from "@/lib/billing/promo";
import type { ComponentProps } from "react";

const PLANS: { id: Plan; name: string }[] = [
  { id: "free", name: "Free" },
  { id: "pro", name: "Pro" },
  { id: "ultra", name: "Ultra" },
];

const planOrder = { free: 0, pro: 1, ultra: 2 } satisfies Record<Plan, number>;

type PlanSwitcherProps = {
  currentPlan: Plan;
  currentInterval: BillingInterval;
  subscriptionMode: SubscriptionMode;
  renewsAt: Date | null;
  /** Running promo, only passed when the next upgrade is a new checkout that gets the code. */
  promo: Promo | null;
  /** What the subscriber is billed for their current plan and interval, discount included. */
  currentPrice: PlanPriceDisplay | null;
  /** The first-year promo a change to each interval keeps (planChangeDiscountTo), if any. */
  changeDiscounts: Record<BillingInterval, SubscriptionDiscount | null> | null;
  subscription: ComponentProps<typeof DowngradeFeedbackModal>["subscription"];
  /** Set while the subscription is paused; it has to be resumed before changing plans. */
  isPaused: boolean;
  /** `planMode` from subscriptions.get, sent with every change so a stale screen is refused. */
  planMode: Plan;
  /** Blocks every plan change, e.g. while a just-finished checkout is still being stored. */
  disabled: boolean;
};

export function PlanSwitcher({
  currentPlan,
  currentInterval,
  subscriptionMode,
  renewsAt,
  promo,
  currentPrice,
  changeDiscounts,
  subscription,
  isPaused,
  planMode,
  disabled,
}: PlanSwitcherProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();
  const [interval, setIntervalState] = useState<BillingInterval>(() =>
    resolveBillingInterval(null, currentPlan, currentInterval),
  );
  const [priceFade, setPriceFade] = useState(false);
  const [loadingPlan, setLoadingPlan] = useState<Plan | null>(null);
  const [downgradeOpen, setDowngradeOpen] = useState(false);
  const [targetDowngrade, setTargetDowngrade] = useState<Exclude<Plan, "ultra"> | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingChange, setPendingChange] = useState<{
    plan: Exclude<Plan, "free">;
    kind: "switch" | "upgrade";
  } | null>(null);

  const checkout = useCheckoutHandoff();

  const createCheckoutOrUpdate = api.lemonsqueezy.createCheckoutOrUpdate.useMutation({
    onSuccess: (data, variables) => {
      const tracking = {
        plan: variables.plan,
        interval: variables.interval,
        source: variables.source,
      };
      if (data.status === "redirect" && data.url) {
        checkout.redirect(data.url, tracking);
        return;
      }
      if (data.status === "redirect") {
        setLoadingPlan(null);
        checkout.fail(CHECKOUT_FAILED_MESSAGE, { ...tracking, reason: "no_url" });
        return;
      }
      if (data.status === "updated") {
        trackEvent(POSTHOG_EVENTS.SUBSCRIPTION_UPGRADED, {
          from_plan: currentPlan,
          to_plan: loadingPlan,
        });
        toast.success(data.message);
        window.location.reload();
        return;
      }
      setLoadingPlan(null);
    },
    onError: (error, variables) => {
      setLoadingPlan(null);
      if (error.message === STALE_BILLING_MESSAGE) {
        checkout.reset();
        // The subscription changed under this screen (e.g. the checkout webhook landed): reload
        // the billing state and ask for confirmation instead of charging it straight away.
        toast(error.message);
        setPendingChange({
          plan: variables.plan,
          kind: variables.plan === currentPlan ? "switch" : "upgrade",
        });
        setConfirmOpen(true);
        startRefresh(() => router.refresh());
        return;
      }
      if (subscriptionMode === "checkout") {
        // Without `data` the request never got a response from the API (offline, blocked, timed out).
        checkout.fail(error.data ? error.message : CHECKOUT_FAILED_MESSAGE, {
          plan: variables.plan,
          interval: variables.interval,
          source: variables.source,
          reason: "request_error",
          error_code: error.data?.code,
        });
        return;
      }
      toast.error(error.message);
    },
  });

  // Back from the hosted checkout can restore this page from the bfcache with the spinner still on.
  useEffect(() => {
    const resetOnRestore = (event: PageTransitionEvent) => {
      if (event.persisted) setLoadingPlan(null);
    };
    window.addEventListener("pageshow", resetOnRestore);
    return () => window.removeEventListener("pageshow", resetOnRestore);
  }, []);

  const runUpgrade = (plan: Exclude<Plan, "free">) => {
    const label = `${PLAN_NAMES[plan]} · ${planPriceShort(plan, interval, promo)}`;
    if (subscriptionMode === "checkout" && !checkout.begin(label)) return;
    setLoadingPlan(plan);
    createCheckoutOrUpdate.mutate({
      plan,
      interval,
      displayedPlanMode: planMode,
      source: "settings_billing",
    });
  };

  const requestUpgrade = (plan: Plan, kind: "switch" | "upgrade") => {
    if (plan === "free") return;
    // Free → paid goes through the Lemon Squeezy hosted checkout (its own
    // confirmation). In-place changes for an existing paid subscriber charge
    // the card immediately, so confirm those first.
    if (subscriptionMode === "checkout") {
      runUpgrade(plan);
      return;
    }
    setPendingChange({ plan, kind });
    setConfirmOpen(true);
  };

  const handleDowngrade = (plan: Plan) => {
    if (plan === "ultra") return;
    setTargetDowngrade(plan);
    setDowngradeOpen(true);
  };

  const canChangeInPlace = subscriptionMode === "update";
  const isResumable = subscriptionMode === "resume";
  const pause = scheduledPause(subscription);
  const currentPlanName = PLANS.find((p) => p.id === currentPlan)?.name ?? currentPlan;

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-neutral-900 dark:text-foreground">Change plan</p>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            2 months free
          </span>
          <div className="inline-flex items-center gap-0.5 rounded-full border border-neutral-200 dark:border-border p-0.5">
            {(["monthly", "annual"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={interval === value}
                onClick={() => {
                  setIntervalState(value);
                  setPriceFade(true);
                }}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  interval === value
                    ? "bg-neutral-900 text-white dark:bg-muted dark:text-foreground"
                    : "text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-foreground",
                )}
              >
                {value === "monthly" ? "Monthly" : "Annual"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {isResumable && (
        <p className="mt-2 text-[12px] text-neutral-500 dark:text-neutral-400">
          {pause
            ? // The status line above already shows the pause dates.
              "Resume it now to change plans."
            : `Your subscription is ${isPaused ? "paused" : "cancelled"}. Resume it to change plans.`}
        </p>
      )}

      {checkout.handoff && (
        <CheckoutHandoffPanel
          handoff={checkout.handoff}
          slow={checkout.slow}
          onRetry={() => {
            const variables = createCheckoutOrUpdate.variables;
            if (!variables) return;
            checkout.retry();
            createCheckoutOrUpdate.mutate(variables);
          }}
          onCancel={checkout.reset}
          className="mt-3 rounded-lg py-10"
        />
      )}

      <div
        className={cn(
          "mt-3 divide-y divide-neutral-100 dark:divide-border/50 overflow-hidden rounded-lg border border-neutral-200 dark:border-border",
          checkout.handoff && "hidden",
        )}
      >
        {PLANS.map((plan) => {
          const isCurrentTier = plan.id === currentPlan;
          const matchesCurrent =
            isCurrentTier && (plan.id === "free" || interval === currentInterval);
          // Switching and downgrading change a live subscription in place; a
          // cancelled one has to be resumed first.
          const canSwitchInterval =
            canChangeInPlace && isCurrentTier && plan.id !== "free" && interval !== currentInterval;
          const isUpgrade = !isResumable && planOrder[plan.id] > planOrder[currentPlan];
          const isDowngrade = canChangeInPlace && planOrder[plan.id] < planOrder[currentPlan];

          const changeDiscount = changeDiscounts?.[interval] ?? null;
          const price =
            matchesCurrent && currentPrice
              ? currentPrice
              : plan.id !== "free" && changeDiscount
                ? subscribedPriceDisplay(plan.id, interval, changeDiscount)
                : planPriceDisplay(plan.id, interval, promo);

          return (
            <div
              key={plan.id}
              className={cn(
                "flex items-center justify-between gap-3 px-4 py-3",
                isCurrentTier && "bg-neutral-50/70 dark:bg-muted/20",
              )}
            >
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-neutral-900 dark:text-foreground">
                  {plan.name}
                </p>
                <p
                  key={price.note}
                  className={cn(
                    "text-[12px] tabular-nums text-neutral-400 dark:text-muted-foreground",
                    priceFade &&
                      "motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150 motion-safe:ease-out",
                  )}
                >
                  {plan.id === "free" ? (
                    "Free forever"
                  ) : (
                    <>
                      {price.compareAt && (
                        <del className="mr-1">
                          <span className="sr-only">Regular price </span>${price.compareAt}
                        </del>
                      )}
                      ${price.perMonth}/mo &middot; {price.note}
                    </>
                  )}
                </p>
              </div>

              {matchesCurrent ? (
                <span className="shrink-0 rounded-full border border-neutral-200 dark:border-border px-2.5 py-1 text-[11px] font-medium text-neutral-400 dark:text-muted-foreground">
                  Current
                </span>
              ) : canSwitchInterval ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 shrink-0 text-[12px]"
                  onClick={() => requestUpgrade(plan.id, "switch")}
                  disabled={disabled || loadingPlan !== null}
                >
                  {loadingPlan === plan.id && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  Switch to {interval === "annual" ? "annual" : "monthly"}
                </Button>
              ) : isUpgrade ? (
                <Button
                  size="sm"
                  className="h-8 shrink-0 bg-blue-600 text-[12px] text-white hover:bg-blue-700"
                  onClick={() => requestUpgrade(plan.id, "upgrade")}
                  disabled={disabled || loadingPlan !== null}
                >
                  {loadingPlan === plan.id && (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  )}
                  Upgrade
                </Button>
              ) : isDowngrade ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 shrink-0 text-[12px]"
                  onClick={() => handleDowngrade(plan.id)}
                  disabled={disabled || loadingPlan !== null}
                >
                  {plan.id === "free" ? "Cancel plan" : "Downgrade"}
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>

      {targetDowngrade && (
        <DowngradeFeedbackModal
          open={downgradeOpen}
          onOpenChange={setDowngradeOpen}
          targetPlan={targetDowngrade}
          currentPlanName={currentPlanName}
          renewsAt={renewsAt}
          subscription={subscription}
          targetPlanName={PLANS.find((p) => p.id === targetDowngrade)?.name ?? targetDowngrade}
        />
      )}

      {pendingChange && (
        <PlanChangeConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          kind={pendingChange.kind}
          targetPlan={pendingChange.plan}
          interval={interval}
          isLoading={createCheckoutOrUpdate.isLoading || isRefreshing}
          onConfirm={() => runUpgrade(pendingChange.plan)}
        />
      )}
    </div>
  );
}
