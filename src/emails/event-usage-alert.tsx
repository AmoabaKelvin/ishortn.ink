import { Text } from "@react-email/components";

import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS, type Plan } from "@/lib/billing/plans";
import { planPriceDisplay, planPriceShort } from "@/lib/billing/pricing";
import { promoOfferLine, type Promo } from "@/lib/billing/promo";
import { UPGRADE_PROMPT_INTERVAL, type UpgradePlan } from "@/lib/billing/upgrade";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EmailButton, EmailLayout, text } from "./_components/layout";

type EventUsageAlertEmailProps = {
  threshold: number;
  limit: number;
  currentCount: number;
  plan: Plan;
  resetDate: string;
  /** The month's count reaches the limit before the reset at its current pace. */
  onPaceToReachLimit: boolean;
  /**
   * The next plan up; its tracked-click allowance is read from PLAN_CAPS. `checkout` means the
   * link opens its monthly checkout, so the email quotes that price.
   */
  upgrade: { plan: UpgradePlan; label: string; url: string; checkout: boolean };
  /** Running offer, only passed when the upgrade would be a new checkout. */
  promo?: Promo | null;
  notificationSettingsUrl: string;
};

const PLAN_NAMES = { free: "Free", pro: "Pro", ultra: "Ultra" } satisfies Record<Plan, string>;

/**
 * The price a direct-checkout email quotes on the interval it checks out on: `full` for the body
 * ("$8/month", or "$6.40/month for 12 months" in a promo) and `perMonth` for the button ("$8/month").
 */
export function checkoutPriceCopy(plan: UpgradePlan, promo: Promo | null | undefined) {
  return {
    full: planPriceShort(plan, UPGRADE_PROMPT_INTERVAL, promo ?? null),
    perMonth: `$${planPriceDisplay(plan, UPGRADE_PROMPT_INTERVAL, promo ?? null).perMonth}/month`,
  };
}

/**
 * "2,000 more clicks past 10,000 weren't recorded.": the clicks over the Free hold ceiling, which
 * are dropped rather than held. Null until `held` reaches the ceiling: clicks dropped by accounts
 * that paused before clicks were held were never past it.
 */
export function droppedPastHeldSentence(dropped: number, held: number): string | null {
  const limit = PLAN_CAPS.free.heldEventsLimit ?? 0;
  if (dropped <= 0 || held < limit) return null;
  const heldLimit = limit.toLocaleString("en-US");
  return dropped === 1
    ? `1 more click past ${heldLimit} wasn't recorded.`
    : `${dropped.toLocaleString("en-US")} more clicks past ${heldLimit} weren't recorded.`;
}

/** Plans whose clicks over the cap are held for an upgrade instead of dropped. */
const holdsClicks = (plan: Plan) => PLAN_CAPS[plan].heldEventsLimit !== undefined;

export function eventUsageSubject({
  threshold,
  resetDate,
  limit,
  plan,
}: Pick<EventUsageAlertEmailProps, "threshold" | "resetDate" | "limit" | "plan">): string {
  if (threshold < 100) return `You've used ${threshold}% of this month's tracked clicks`;
  return holdsClicks(plan)
    ? `You've reached ${limit.toLocaleString()} visible clicks this month`
    : `Click tracking is paused until ${resetDate}`;
}

function preview(props: EventUsageAlertEmailProps): string {
  const { threshold, limit, currentCount, plan, resetDate, onPaceToReachLimit } = props;
  if (threshold >= 100) {
    return holdsClicks(plan)
      ? `Your links still work. New clicks are saved for ${HELD_VISIT_RETENTION_DAYS} days and appear when you upgrade.`
      : `Your links still work. Clicks from now until ${resetDate} won't show in your analytics.`;
  }
  const usage = `${currentCount.toLocaleString()} of ${limit.toLocaleString()}.`;
  return onPaceToReachLimit
    ? `${usage} At this pace you'll reach the limit before ${resetDate}.`
    : `${usage} Your count resets on ${resetDate}.`;
}

export const EventUsageAlertEmail = (props: EventUsageAlertEmailProps) => {
  const { threshold, limit, currentCount, plan, resetDate, upgrade, promo } = props;
  const capReached = threshold >= 100;
  const heldLimit = PLAN_CAPS[plan].heldEventsLimit;
  const upgradeName = PLAN_NAMES[upgrade.plan];
  const upgradeLimit = PLAN_CAPS[upgrade.plan].eventsLimit;
  const price = upgrade.checkout ? checkoutPriceCopy(upgrade.plan, promo) : null;
  const upgradeOffer =
    upgradeLimit === undefined
      ? `${upgradeName} has no monthly limit on tracked clicks`
      : `${upgradeName} includes ${upgradeLimit.toLocaleString()} tracked clicks a month`;
  const pricedOffer = price ? `${upgradeOffer} at ${price.full}` : upgradeOffer;
  const buttonLabel = price
    ? capReached
      ? `Keep tracking every click: ${upgradeName}, ${price.perMonth}`
      : `${upgrade.label}, ${price.perMonth}`
    : capReached
      ? "Track every click"
      : upgrade.label;

  return (
    <EmailLayout
      preview={preview(props)}
      headline={eventUsageSubject(props)}
      notificationSettingsUrl={props.notificationSettingsUrl}
    >
      {capReached && heldLimit !== undefined ? (
        <Text style={text}>
          Your links have used all {limit.toLocaleString()} visible clicks in the {PLAN_NAMES[plan]}{" "}
          plan this month and keep redirecting as normal. New clicks are still saved, up to{" "}
          {heldLimit.toLocaleString()} more this month, and kept for {HELD_VISIT_RETENTION_DAYS}{" "}
          days. Upgrade within that time and they appear in your analytics.
        </Text>
      ) : capReached ? (
        <Text style={text}>
          Your links have used all {limit.toLocaleString()} tracked clicks in the {PLAN_NAMES[plan]}{" "}
          plan this month. They keep redirecting as normal, but new clicks won&apos;t show in your
          analytics until {resetDate}.
        </Text>
      ) : (
        <Text style={text}>
          Your links have used {currentCount.toLocaleString()} of the {limit.toLocaleString()}{" "}
          tracked clicks in the {PLAN_NAMES[plan]} plan this month. If they reach the limit, they
          keep redirecting, but new clicks won&apos;t show in your analytics until {resetDate}.
        </Text>
      )}

      <Text style={text}>
        {capReached && heldLimit !== undefined
          ? `${pricedOffer}. Upgrading shows the saved clicks and resumes tracking straight away.`
          : capReached
            ? `${pricedOffer}, and upgrading resumes tracking straight away.`
            : `${pricedOffer}.`}
        {promo && ` ${promoOfferLine(promo, upgradeName)}`}
      </Text>

      <EmailButton href={upgrade.url}>{buttonLabel}</EmailButton>
    </EmailLayout>
  );
};

EventUsageAlertEmail.PreviewProps = {
  threshold: 100,
  limit: 1000,
  currentCount: 1000,
  plan: "free",
  resetDate: "December 1",
  onPaceToReachLimit: true,
  upgrade: {
    plan: "pro",
    label: "Upgrade to Pro",
    url: emailLinkUrl(EMAIL_LINKS.eventUsage.proCheckout[100]),
    checkout: true,
  },
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies EventUsageAlertEmailProps;

export default EventUsageAlertEmail;
