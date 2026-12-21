import FirstClickEmail, {
  firstClickSubject,
  type FirstClickEmailProps,
} from "@/emails/first-click";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";
import { analyticsHash } from "@/lib/try-this";

import { sendEmail } from "./send-email";
import { productNotificationOptions } from "./unsubscribe";

export type SendFirstClickEmailInput = {
  userId: string;
  email: string;
  name: string | null;
  linkId: number;
  shortUrl: string;
  city: string | null;
  country: string | null;
  device: string | null;
};

/** Returns whether Resend accepted the email. */
export function sendFirstClickEmail({
  userId,
  email,
  name,
  linkId,
  ...click
}: SendFirstClickEmailInput): Promise<boolean> {
  const { notificationSettingsUrl, headers } = productNotificationOptions(userId);
  const props: FirstClickEmailProps = {
    userName: name,
    ...click,
    analyticsUrl: `${emailLinkUrl(EMAIL_LINKS.firstClick.analytics)}${analyticsHash(linkId)}`,
    createQrCodeUrl: emailLinkUrl(EMAIL_LINKS.firstClick.createQrCode),
    notificationSettingsUrl,
  };

  return sendEmail({
    template: "first-click",
    recipientId: userId,
    to: email,
    essential: false,
    subject: firstClickSubject(click.shortUrl),
    react: FirstClickEmail(props),
    headers,
  });
}
