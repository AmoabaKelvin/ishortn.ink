import { Text } from "@react-email/components";

import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { promoOfferLine, type Promo } from "@/lib/billing/promo";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EmailButton, EmailLayout, text } from "./_components/layout";
import { checkoutPriceCopy, droppedPastHeldSentence } from "./event-usage-alert";

type EventsPausedReminderEmailProps = {
  /** Clicks over the cap saved this month, shown once the account upgrades. */
  held: number;
  /** Clicks not recorded at all: past the hold ceiling, or from before clicks were held. */
  dropped: number;
  pausedOn: string;
  resumesOn: string;
  /** Running offer; the reminder only goes to accounts whose upgrade is a new checkout. */
  promo: Promo | null;
  /** Tracked link that opens the Pro monthly checkout. */
  checkoutUrl: string;
  notificationSettingsUrl: string;
};

// A fixed locale so the count reads the same whatever the server's default.
const formatCount = (count: number) => count.toLocaleString("en-US");
const formatClicks = (count: number) => `${formatCount(count)} ${count === 1 ? "click" : "clicks"}`;

export function eventsPausedReminderSubject({
  held,
  dropped,
  pausedOn,
}: Pick<EventsPausedReminderEmailProps, "held" | "dropped" | "pausedOn">): string {
  if (held > 0) {
    return `${formatClicks(held)} ${held === 1 ? "is" : "are"} waiting in your account since ${pausedOn}`;
  }
  return `${formatCount(dropped)} ${dropped === 1 ? "click wasn't" : "clicks weren't"} recorded since ${pausedOn}`;
}

export const EventsPausedReminderEmail = (props: EventsPausedReminderEmailProps) => {
  const { held, dropped, pausedOn, resumesOn, promo, checkoutUrl, notificationSettingsUrl } = props;
  const freeLimit = PLAN_CAPS.free.eventsLimit ?? 0;
  const proLimit = PLAN_CAPS.pro.eventsLimit ?? 0;
  const price = checkoutPriceCopy("pro", promo);
  const pastHeld = droppedPastHeldSentence(dropped, held);

  return (
    <EmailLayout
      preview={
        held > 0
          ? `Your links still work. Upgrade within ${HELD_VISIT_RETENTION_DAYS} days to see the saved clicks.`
          : `Your links still work. Tracking resumes for free on ${resumesOn}.`
      }
      headline={eventsPausedReminderSubject(props)}
      notificationSettingsUrl={notificationSettingsUrl}
    >
      {held > 0 ? (
        <Text style={text}>
          Your links reached the Free plan&apos;s {formatCount(freeLimit)} visible clicks for this
          month on {pausedOn}. Since then, {formatClicks(held)} reached your links. They&apos;re
          saved in your account for {HELD_VISIT_RETENTION_DAYS} days and show in your analytics as
          soon as you upgrade.{pastHeld && ` ${pastHeld}`} Your links keep redirecting as normal.
        </Text>
      ) : (
        <Text style={text}>
          Your links reached the Free plan&apos;s {formatCount(freeLimit)} tracked clicks for this
          month on {pausedOn}. Since then, {formatClicks(dropped)} reached your links without
          showing in your analytics. Your links keep redirecting as normal.
        </Text>
      )}

      <Text style={text}>
        Tracking resumes for free on {resumesOn}. Pro records up to {formatCount(proLimit)} clicks a
        month at {price.full}, and resumes tracking as soon as you upgrade.
        {promo && ` ${promoOfferLine(promo, "Pro")}`}
      </Text>

      <EmailButton href={checkoutUrl}>Keep tracking every click: Pro, {price.perMonth}</EmailButton>

      <Text style={text}>If the Free plan suits you, there&apos;s nothing to do.</Text>
    </EmailLayout>
  );
};

EventsPausedReminderEmail.PreviewProps = {
  held: 2_694,
  dropped: 0,
  pausedOn: "December 2",
  resumesOn: "January 1",
  promo: null,
  checkoutUrl: emailLinkUrl(EMAIL_LINKS.pausedReminder.checkout),
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies EventsPausedReminderEmailProps;

export default EventsPausedReminderEmail;
