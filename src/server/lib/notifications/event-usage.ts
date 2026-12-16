import {
  canDirectCheckout,
  promoBannerState,
} from "@/app/(main)/dashboard/_components/promo-banner-state";
import { eventsUpgradeTarget } from "@/app/(main)/dashboard/_components/tracking-paused";
import EventUsageAlertEmail, { eventUsageSubject } from "@/emails/event-usage-alert";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EMAIL_FROM_SYSTEM, sendEmail } from "./send-email";
import { productNotificationOptions } from "./unsubscribe";

import type { Plan, SubscriptionMode } from "@/lib/billing/plans";
import type { Promo } from "@/lib/billing/promo";

export type SendEventUsageEmailInput = {
  userId: string;
  email: string;
  threshold: number;
  limit: number;
  currentCount: number;
  plan: Plan;
  /** Whether upgrading starts a new checkout, the only path a promo discount applies to. */
  subscriptionMode: SubscriptionMode;
  /** Restricted accounts go through the pricing page, as in the dashboard (canDirectCheckout). */
  restricted: boolean;
  /** When the monthly counter resets (first event of next month). */
  resetsAt: Date;
};

/**
 * Whether the month's count reaches `limit` before `resetsAt` at its pace since the month began.
 * The month is the one ending at `resetsAt` (see nextEventCountReset).
 */
export function onPaceToReachLimit(
  currentCount: number,
  limit: number,
  resetsAt: Date,
  now = new Date(),
): boolean {
  const start = new Date(resetsAt.getFullYear(), resetsAt.getMonth() - 1, 1).getTime();
  const elapsed = now.getTime() - start;
  if (elapsed <= 0 || currentCount <= 0) return false;
  return (currentCount / elapsed) * (resetsAt.getTime() - start) >= limit;
}

/** The running promo when this account's upgrade is a new Free-plan checkout, else null. */
export function eventUsagePromo(
  plan: Plan,
  subscriptionMode: SubscriptionMode,
  now = new Date(),
): Promo | null {
  return promoBannerState({
    subscription: { plan, isTeamWorkspace: false, subscriptionMode },
    otherBannerShown: false,
    now,
  });
}

/** Whether the account's upgrade is a new checkout, so its emails may open the checkout directly. */
export function eventUsageDirectCheckout(
  plan: Plan,
  subscriptionMode: SubscriptionMode,
  restricted: boolean,
): boolean {
  return canDirectCheckout({
    subscription: { plan, isTeamWorkspace: false, subscriptionMode },
    isRestricted: restricted,
  });
}

/**
 * The plan that raises the cap and a tracked link for it, one per alert level, so upgrades can be
 * attributed to each email. At 90% and 100% a new checkout opens the Pro monthly checkout
 * directly; the 80% email and everyone else get the pricing page with the plan preselected.
 * Null for Ultra, which has no cap.
 */
export function eventUsageUpgrade(plan: Plan, threshold: number, directCheckout = false) {
  const target = eventsUpgradeTarget(plan);
  if (!target) return null;
  if (directCheckout && target.plan === "pro" && threshold >= 90) {
    const links = EMAIL_LINKS.eventUsage.proCheckout;
    const link = threshold >= 100 ? links[100] : links[90];
    return { plan: target.plan, label: target.label, url: emailLinkUrl(link), checkout: true };
  }
  const links = EMAIL_LINKS.eventUsage[target.plan];
  const link = threshold >= 100 ? links[100] : threshold >= 90 ? links[90] : links[80];
  return { plan: target.plan, label: target.label, url: emailLinkUrl(link), checkout: false };
}

export async function sendEventUsageEmail({
  userId,
  email,
  threshold,
  limit,
  currentCount,
  plan,
  subscriptionMode,
  restricted,
  resetsAt,
}: SendEventUsageEmailInput) {
  const promo = eventUsagePromo(plan, subscriptionMode);
  const upgrade = eventUsageUpgrade(
    plan,
    threshold,
    eventUsageDirectCheckout(plan, subscriptionMode, restricted),
  );
  if (!upgrade) return;
  const { notificationSettingsUrl, headers } = productNotificationOptions(userId);
  const resetDate = resetsAt.toLocaleDateString("en-US", { month: "long", day: "numeric" });

  await sendEmail({
    template: "event-usage-alert",
    from: EMAIL_FROM_SYSTEM,
    recipientId: userId,
    to: email,
    essential: false,
    subject: eventUsageSubject({ threshold, resetDate, limit, plan }),
    react: EventUsageAlertEmail({
      threshold,
      limit,
      currentCount,
      plan,
      resetDate,
      onPaceToReachLimit: onPaceToReachLimit(currentCount, limit, resetsAt),
      upgrade,
      promo,
      notificationSettingsUrl,
    }),
    headers,
    context: { threshold, plan, promo: promo?.code ?? null, checkout: upgrade.checkout },
  });
}
