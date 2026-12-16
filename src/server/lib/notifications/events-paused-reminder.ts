import EventsPausedReminderEmail, {
  eventsPausedReminderSubject,
} from "@/emails/events-paused-reminder";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EMAIL_FROM_SYSTEM, sendEmail } from "./send-email";
import { productNotificationOptions } from "./unsubscribe";

import type { Promo } from "@/lib/billing/promo";

export type SendEventsPausedReminderInput = {
  userId: string;
  email: string;
  held: number;
  dropped: number;
  pausedAt: Date;
  resetsAt: Date;
  promo: Promo | null;
};

// Workers run in UTC, and the pause date and monthly reset are UTC instants.
const formatDay = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/** Returns whether Resend accepted the email. */
export function sendEventsPausedReminder({
  userId,
  email,
  held,
  dropped,
  pausedAt,
  resetsAt,
  promo,
}: SendEventsPausedReminderInput): Promise<boolean> {
  const { notificationSettingsUrl, headers } = productNotificationOptions(userId);
  const pausedOn = formatDay(pausedAt);

  return sendEmail({
    template: "events-paused-reminder",
    from: EMAIL_FROM_SYSTEM,
    recipientId: userId,
    to: email,
    essential: false,
    subject: eventsPausedReminderSubject({ held, dropped, pausedOn }),
    react: EventsPausedReminderEmail({
      held,
      dropped,
      pausedOn,
      resumesOn: formatDay(resetsAt),
      promo,
      checkoutUrl: emailLinkUrl(EMAIL_LINKS.pausedReminder.checkout),
      notificationSettingsUrl,
    }),
    headers,
    context: { held, dropped, promo: promo?.code ?? null },
  });
}
