import ProDomainSetupEmail, { proDomainSetupSubject } from "@/emails/pro-domain-setup";
import { env } from "@/env.mjs";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EMAIL_FROM_FIRST_NAME, sendEmail } from "./send-email";
import { productNotificationOptions, unsubscribeUrl } from "./unsubscribe";

import type { Plan } from "@/lib/billing/plans";

export type SendProDomainSetupInput = {
  userId: string;
  email: string;
  name: string | null;
  plan: Exclude<Plan, "free">;
};

/** Returns whether Resend accepted the email. Founder voice, from the default sender. */
export function sendProDomainSetupEmail({
  userId,
  email,
  name,
  plan,
}: SendProDomainSetupInput): Promise<boolean> {
  const { notificationSettingsUrl, headers } = productNotificationOptions(userId);

  return sendEmail({
    template: "pro-domain-setup",
    recipientId: userId,
    to: email,
    essential: false,
    subject: proDomainSetupSubject,
    react: ProDomainSetupEmail({
      userName: name,
      plan,
      founderName: EMAIL_FROM_FIRST_NAME,
      addDomainUrl: emailLinkUrl(EMAIL_LINKS.proDomainSetup.addDomain),
      unsubscribeUrl: unsubscribeUrl(userId, env.EMAIL_UNSUBSCRIBE_SECRET),
      notificationSettingsUrl,
    }),
    headers,
    context: { plan },
  });
}
