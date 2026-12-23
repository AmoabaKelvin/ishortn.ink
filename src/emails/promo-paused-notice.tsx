import { Text } from "@react-email/components";

import { PLAN_NAMES } from "@/lib/billing/entitlements";
import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { ACTIVE_PROMO, promoOfferLine, type Promo } from "@/lib/billing/promo";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EmailButton, EmailLayout, text } from "./_components/layout";
import { droppedPastHeldSentence } from "./event-usage-alert";

type PromoPausedNoticeEmailProps = {
  /** Clicks over the cap saved this month, shown once the account upgrades. */
  held: number;
  /** Clicks not recorded at all: past the hold ceiling, or from before clicks were held. */
  dropped: number;
  pausedOn: string;
  resumesOn: string;
  promo: Promo;
  upgrade: { plan: "pro" | "ultra"; label: string; url: string };
  notificationSettingsUrl: string;
};

const formatClicks = (count: number) =>
  `${count.toLocaleString()} ${count === 1 ? "click" : "clicks"}`;

export function promoPausedNoticeSubject({
  held,
  dropped,
  pausedOn,
}: Pick<PromoPausedNoticeEmailProps, "held" | "dropped" | "pausedOn">): string {
  if (held > 0) {
    return `${formatClicks(held)} ${held === 1 ? "is" : "are"} waiting in your account since ${pausedOn}`;
  }
  return `${formatClicks(dropped)} ${dropped === 1 ? "hasn't" : "haven't"} been tracked since ${pausedOn}`;
}

export const PromoPausedNoticeEmail = ({
  held,
  dropped,
  pausedOn,
  resumesOn,
  promo,
  upgrade,
  notificationSettingsUrl,
}: PromoPausedNoticeEmailProps) => {
  const planName = PLAN_NAMES[upgrade.plan];
  const freeLimit = PLAN_CAPS.free.eventsLimit;
  const upgradeLimit = PLAN_CAPS[upgrade.plan].eventsLimit;
  const pastHeld = droppedPastHeldSentence(dropped, held);

  return (
    <EmailLayout
      preview={
        held > 0
          ? `Your links still work. Upgrade within ${HELD_VISIT_RETENTION_DAYS} days to see the saved clicks.`
          : `Your links still work. Tracking resumes on its own on ${resumesOn}.`
      }
      headline={
        held > 0
          ? promoPausedNoticeSubject({ held, dropped, pausedOn })
          : `Click tracking is paused until ${resumesOn}`
      }
      notificationSettingsUrl={notificationSettingsUrl}
    >
      {held > 0 ? (
        <Text style={text}>
          Your links reached the Free plan&apos;s {freeLimit?.toLocaleString()} visible clicks for
          this month on {pausedOn}. Since then, {formatClicks(held)} reached your links.
          They&apos;re saved in your account for {HELD_VISIT_RETENTION_DAYS} days and show in your
          analytics as soon as you upgrade.{pastHeld && ` ${pastHeld}`} Your links keep redirecting
          as normal.
        </Text>
      ) : (
        <Text style={text}>
          Your links reached the Free plan&apos;s {freeLimit?.toLocaleString()} tracked clicks for
          this month on {pausedOn}. Since then, {formatClicks(dropped)} reached your links without
          showing in your analytics. Your links keep redirecting as normal.
        </Text>
      )}

      <Text style={text}>
        {upgradeLimit === undefined
          ? `${planName} has no monthly limit on tracked clicks`
          : `${planName} includes ${upgradeLimit.toLocaleString()} tracked clicks a month`}{" "}
        and resumes tracking as soon as you upgrade. {promoOfferLine(promo, planName)}
      </Text>

      <EmailButton href={upgrade.url}>{upgrade.label}</EmailButton>

      <Text style={text}>If the Free plan suits you, there&apos;s nothing to do.</Text>
    </EmailLayout>
  );
};

PromoPausedNoticeEmail.PreviewProps = {
  held: 1_284,
  dropped: 0,
  pausedOn: "November 20",
  resumesOn: "December 1",
  promo: ACTIVE_PROMO,
  upgrade: {
    plan: "pro",
    label: "Upgrade to Pro",
    url: emailLinkUrl(EMAIL_LINKS.promoPaused.pro),
  },
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies PromoPausedNoticeEmailProps;

export default PromoPausedNoticeEmail;
