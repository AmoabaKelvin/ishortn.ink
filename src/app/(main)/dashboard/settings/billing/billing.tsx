"use client";

import { IconLoader2 } from "@tabler/icons-react";
import { format } from "date-fns";
import { Link } from "next-view-transitions";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { subscribedPlan, updatePaymentPath } from "@/lib/billing/entitlements";
import { PLAN_CAPS, scheduledPause, subscriptionInterval } from "@/lib/billing/plans";
import {
  planChangeDiscountTo,
  subscribedPriceDisplay,
  subscriptionDiscount,
} from "@/lib/billing/pricing";
import { SUPPORT_EMAIL } from "@/lib/constants/app";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

import { DowngradeFeedbackModal } from "../../pricing/_components/downgrade-feedback-modal";
import {
  CHECKOUT_CONFIRM_TIMEOUT_MS,
  CheckoutAcquisitionPrompt,
} from "./checkout-acquisition-prompt";
import { failedPaymentNotice } from "./failed-payment";
import { InvoicesDialog } from "./invoices-dialog";
import { PlanSwitcher } from "./plan-switcher";
import { ResumeSubscriptionButton } from "./resume-subscription-button";

import type { Promo } from "@/lib/billing/promo";
import type { RouterOutputs } from "@/trpc/shared";

type BillingProps = {
  subscriptions: RouterOutputs["subscriptions"]["get"];
  /** Running promo, only passed when the next upgrade is a new checkout that gets the code. */
  promo: Promo | null;
  latestCheckout: RouterOutputs["lemonsqueezy"]["latestCheckoutStart"];
  /** Landed here from a completed checkout (`?checkout=success`). */
  returnedFromCheckout: boolean;
};

type SubscriptionRow = NonNullable<RouterOutputs["subscriptions"]["get"]["subscriptions"]>;
type Tone = "success" | "warning" | "neutral";

const TONE_CLASSES = {
  success: { text: "text-emerald-600 dark:text-emerald-400", dot: "bg-emerald-500" },
  warning: { text: "text-amber-700 dark:text-amber-400", dot: "bg-amber-500" },
  neutral: { text: "text-neutral-500 dark:text-neutral-400", dot: "bg-neutral-400" },
} satisfies Record<Tone, { text: string; dot: string }>;

const formatDate = (date: Date | string) => format(new Date(date), "MMM d, yyyy");

type StatusDisplay = {
  label: string;
  tone: Tone;
  detail: string | null;
};

function getStatusDisplay(subscription: SubscriptionRow): StatusDisplay {
  const { status, renewsAt, endsAt, pausedUntil } = subscription;
  const pause = scheduledPause(subscription);

  if (pause) {
    return {
      label: "Pause scheduled",
      tone: "neutral",
      detail: pause.startsAt
        ? `Pauses ${formatDate(pause.startsAt)}, resumes ${formatDate(pause.resumesAt)}`
        : `Resumes ${formatDate(pause.resumesAt)}`,
    };
  }

  switch (status) {
    case "active":
      return {
        label: "Active",
        tone: "success",
        detail: renewsAt ? `Renews ${formatDate(renewsAt)}` : null,
      };
    case "on_trial":
      return {
        label: "Trial",
        tone: "neutral",
        detail: renewsAt ? `Trial ends ${formatDate(renewsAt)}` : null,
      };
    case "past_due":
      return {
        label: "Past due",
        tone: "warning",
        detail: null,
      };
    case "paused":
      return {
        label: "Paused",
        tone: "neutral",
        detail: pausedUntil ? `Billing restarts ${formatDate(pausedUntil)}` : null,
      };
    case "cancelled":
      return {
        label: "Cancelled",
        tone: "neutral",
        detail: endsAt ? `Access until ${formatDate(endsAt)}` : null,
      };
    default:
      return {
        label: status ? status.replace(/_/g, " ") : "Unknown",
        tone: "neutral",
        detail: null,
      };
  }
}

const proLinksLimit = PLAN_CAPS.pro.linksLimit?.toLocaleString() ?? "more";

export default function Billing({
  subscriptions,
  promo,
  latestCheckout,
  returnedFromCheckout,
}: BillingProps) {
  const router = useRouter();
  const [loadingTarget, setLoadingTarget] = useState<"portal" | "payment" | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [invoicesOpen, setInvoicesOpen] = useState(false);
  // Read once: the acquisition prompt drops `?checkout` from the URL, and a refresh must not
  // re-enable the plan buttons while the new subscription is still on its way.
  const [fromCheckout] = useState(returnedFromCheckout);
  const [confirmTimedOut, setConfirmTimedOut] = useState(false);
  const [isRechecking, startRecheck] = useTransition();

  const subscription = subscriptions?.subscriptions;
  const subscriptionMode = subscriptions?.subscriptionMode ?? "checkout";
  // Back from checkout before the subscription webhook was stored: the card still reads Free, and
  // an upgrade from it would skip the confirm step, so plan changes wait for the stored row.
  const awaitingSubscription = fromCheckout && subscriptionMode === "checkout";

  useEffect(() => {
    if (!awaitingSubscription) return;
    const timer = setTimeout(() => setConfirmTimedOut(true), CHECKOUT_CONFIRM_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [awaitingSubscription]);
  // A paused subscription has Free access but still holds its plan until billing restarts.
  const isPaused = subscriptionMode === "resume" && subscription?.status === "paused";
  const currentPlan = isPaused ? subscribedPlan(subscription) : (subscriptions?.plan ?? "free");
  const currentInterval = subscriptionInterval(subscription);
  // A row that resolves to Free (expired, or never paid) has no live status worth showing.
  const isPaid = currentPlan !== "free";
  const statusDisplay = subscription && isPaid ? getStatusDisplay(subscription) : null;
  const failedPayment = failedPaymentNotice(subscription, isPaid);
  // Lemon Squeezy rows never link to its customer portal: the portal has its own cancel button,
  // which skips the in-app cancel flow. Paddle rows keep the portal while Paddle is off.
  const isPaddle = subscription?.billingProvider === "paddle";
  const discountSubscription =
    subscription && currentPlan !== "free"
      ? {
          plan: currentPlan,
          interval: currentInterval,
          provider: subscription.billingProvider,
          startedAt: subscription.createdAt,
          periodEndsAt: subscription.renewsAt ?? subscription.endsAt,
          discountEndedAt: subscription.promoDiscountEndedAt,
        }
      : null;
  const currentPrice =
    discountSubscription &&
    subscribedPriceDisplay(
      discountSubscription.plan,
      currentInterval,
      subscriptionDiscount(latestCheckout, discountSubscription),
    );
  // Only a live subscription changes in place and carries its promo over.
  const changeDiscounts =
    discountSubscription && subscriptionMode === "update"
      ? {
          monthly: planChangeDiscountTo(latestCheckout, discountSubscription, "monthly"),
          annual: planChangeDiscountTo(latestCheckout, discountSubscription, "annual"),
        }
      : null;

  const getSubscriptionDetails = api.lemonsqueezy.subscriptionDetails.useMutation({
    onSuccess: (urls) => {
      const url =
        loadingTarget === "payment"
          ? (urls.update_payment_method ?? urls.customer_portal)
          : (urls.customer_portal ?? urls.update_payment_method);
      if (url) {
        window.location.assign(url);
      } else {
        toast.error("Could not find subscription portal URL");
        setLoadingTarget(null);
      }
    },
    onError: (error) => {
      const target = loadingTarget ?? "portal";
      toast.error("Couldn't open the billing portal", {
        description: error.message,
        action: { label: "Retry", onClick: () => openPortal(target) },
      });
      setLoadingTarget(null);
    },
  });

  function openPortal(target: "portal" | "payment") {
    setLoadingTarget(target);
    getSubscriptionDetails.mutate();
  }

  return (
    <div className="space-y-5 rounded-xl border border-neutral-200 dark:border-border p-5">
      {/* Current plan summary */}
      <div>
        <div className="flex items-center gap-2">
          <p className="text-[14px] font-medium capitalize text-neutral-900 dark:text-foreground">
            {currentPlan} Plan
          </p>
          {statusDisplay && (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] font-medium",
                TONE_CLASSES[statusDisplay.tone].text,
              )}
            >
              <span
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full",
                  TONE_CLASSES[statusDisplay.tone].dot,
                )}
              />
              {statusDisplay.label}
            </span>
          )}
        </div>

        {awaitingSubscription && !confirmTimedOut ? (
          <output className="mt-1 flex items-center gap-1.5 text-[12px] text-neutral-500 dark:text-neutral-400">
            <IconLoader2 size={14} stroke={1.5} className="shrink-0 animate-spin" />
            Confirming your subscription…
          </output>
        ) : awaitingSubscription ? (
          <div
            aria-live="polite"
            className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-[12px] text-amber-700 dark:text-amber-400">
              Your payment went through, but your subscription isn&apos;t confirmed yet. Check again
              in a minute, or contact{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium underline">
                {SUPPORT_EMAIL}
              </a>{" "}
              if your plan doesn&apos;t update.
            </p>
            <button
              type="button"
              onClick={() => startRecheck(() => router.refresh())}
              disabled={isRechecking}
              className="inline-flex shrink-0 items-center text-[12px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 disabled:opacity-50"
            >
              {isRechecking && <IconLoader2 size={14} stroke={1.5} className="mr-1 animate-spin" />}
              Check again
            </button>
          </div>
        ) : statusDisplay && subscription ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
            {statusDisplay.detail && (
              <span className="text-neutral-400 dark:text-muted-foreground">
                {statusDisplay.detail}
              </span>
            )}
            {subscription.cardLastFour && (
              <>
                {statusDisplay.detail && (
                  <span className="text-neutral-300 dark:text-neutral-600">&middot;</span>
                )}
                <span className="capitalize text-neutral-500 dark:text-neutral-400">
                  {subscription.cardBrand} &bull;&bull;&bull;&bull; {subscription.cardLastFour}
                </span>
              </>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[12px] text-neutral-400 dark:text-muted-foreground">
            Upgrade for up to {proLinksLimit} links a month, custom domains, and advanced analytics.
          </p>
        )}

        {failedPayment && (
          <div className="mt-3 flex flex-col gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[12px] text-amber-700 dark:text-amber-400">
              {failedPayment.message}
            </p>
            {isPaddle ? (
              <button
                type="button"
                onClick={() => {
                  if (failedPayment.source) {
                    trackEvent(POSTHOG_EVENTS.PAYMENT_UPDATE_CLICKED, {
                      source: failedPayment.source,
                    });
                  }
                  openPortal("payment");
                }}
                disabled={loadingTarget !== null}
                className="inline-flex shrink-0 items-center text-[12px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 disabled:opacity-50"
              >
                {loadingTarget === "payment" && (
                  <IconLoader2 size={14} stroke={1.5} className="mr-1 animate-spin" />
                )}
                Update payment method
              </button>
            ) : (
              // The update-payment page sends `payment_update_clicked` with this source.
              <Link
                href={updatePaymentPath(failedPayment.source ?? "settings")}
                className="inline-flex shrink-0 items-center text-[12px] font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700"
              >
                Update payment method
              </Link>
            )}
          </div>
        )}

        {subscription && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {subscriptionMode === "resume" && (
              <ResumeSubscriptionButton className="h-8 text-[12px]" />
            )}
            {isPaddle ? (
              <Button
                onClick={() => openPortal("portal")}
                disabled={loadingTarget !== null}
                variant="outline"
                className="h-8 border-neutral-200 dark:border-border text-[12px]"
              >
                {loadingTarget === "portal" && (
                  <IconLoader2 size={14} stroke={1.5} className="mr-1.5 animate-spin" />
                )}
                Invoices &amp; payment method
              </Button>
            ) : (
              <>
                {isPaid && (
                  <Button
                    asChild
                    variant="outline"
                    className="h-8 border-neutral-200 dark:border-border text-[12px]"
                  >
                    <Link href={updatePaymentPath("settings")}>Update card</Link>
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => setInvoicesOpen(true)}
                  variant="outline"
                  className="h-8 border-neutral-200 dark:border-border text-[12px]"
                >
                  Invoices
                </Button>
              </>
            )}
            {subscriptionMode === "update" && isPaid && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="ml-1 text-[12px] font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-foreground"
              >
                Cancel plan
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline plan switcher */}
      <div className="border-t border-neutral-100 dark:border-border/50 pt-5">
        <PlanSwitcher
          currentPlan={currentPlan}
          currentInterval={currentInterval}
          subscriptionMode={subscriptionMode}
          renewsAt={subscription?.renewsAt ?? null}
          promo={promo}
          currentPrice={currentPrice}
          changeDiscounts={changeDiscounts}
          subscription={subscription ?? null}
          isPaused={isPaused}
          planMode={subscriptions.planMode}
          disabled={awaitingSubscription}
        />
      </div>

      {fromCheckout && (
        <CheckoutAcquisitionPrompt
          onPaidPlan={() => {
            // The billing card was rendered before the webhook landed; show the new plan.
            if (subscriptionMode === "checkout") router.refresh();
          }}
        />
      )}

      {subscription && !isPaddle && (
        <InvoicesDialog open={invoicesOpen} onOpenChange={setInvoicesOpen} />
      )}

      {subscriptionMode === "update" && isPaid && (
        <DowngradeFeedbackModal
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          targetPlan="free"
          currentPlanName={currentPlan === "ultra" ? "Ultra" : "Pro"}
          targetPlanName="Free"
          renewsAt={subscription?.renewsAt ?? null}
          subscription={subscription ?? null}
        />
      )}
    </div>
  );
}
