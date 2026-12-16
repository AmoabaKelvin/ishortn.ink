import CheckoutReminderEmail, {
  checkoutReminderSubject,
  checkoutReminderUrl,
  type CheckoutReminderEmailProps,
} from "@/emails/checkout-reminder";
import { env } from "@/env.mjs";
import { getAppUrl } from "@/lib/constants/domains";

import { EMAIL_FROM, sendEmail, withSenderName } from "./send-email";
import { buildUnsubscribeHeaders, NOTIFICATION_SETTINGS_PATH, unsubscribeUrl } from "./unsubscribe";

import type { BillingInterval } from "@/lib/billing/plans";
import type { UpgradePlan } from "@/lib/billing/upgrade";

export function checkoutReminderEmailProps(
  userId: string,
  { name, plan, interval }: { name: string | null; plan: UpgradePlan; interval: BillingInterval },
): CheckoutReminderEmailProps {
  return {
    userName: name,
    plan,
    interval,
    checkoutUrl: checkoutReminderUrl(plan, interval),
    unsubscribeUrl: unsubscribeUrl(userId, env.EMAIL_UNSUBSCRIBE_SECRET),
    notificationSettingsUrl: getAppUrl(NOTIFICATION_SETTINGS_PATH),
  };
}

export type SendCheckoutReminderInput = {
  userId: string;
  email: string;
  props: CheckoutReminderEmailProps;
};

/**
 * Returns whether Resend accepted the email. Sent like the upgrade nudge: founder voice from the
 * lifecycle sender, never the transactional one; the caller checks EMAIL_FROM_LIFECYCLE is set.
 */
export function sendCheckoutReminderEmail({
  userId,
  email,
  props,
}: SendCheckoutReminderInput): Promise<boolean> {
  return sendEmail({
    template: "checkout-reminder",
    recipientId: userId,
    to: email,
    essential: false,
    from: env.EMAIL_FROM_LIFECYCLE && withSenderName(env.EMAIL_FROM_LIFECYCLE, EMAIL_FROM),
    subject: checkoutReminderSubject(props.plan),
    react: CheckoutReminderEmail(props),
    headers: buildUnsubscribeHeaders(userId, env.EMAIL_UNSUBSCRIBE_SECRET),
    context: { plan: props.plan, interval: props.interval },
  });
}
