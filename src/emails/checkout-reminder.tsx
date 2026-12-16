import { Text } from "@react-email/components";

import { PLAN_FEATURES } from "@/lib/billing/plan-features";
import {
  CHECKOUT_REMINDER_SOURCE,
  buildCheckoutUrl,
  type UpgradePlan,
} from "@/lib/billing/upgrade";
import { getAppUrl } from "@/lib/constants/domains";
import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import { EmailButton, EmailLayout, panelItem, text, Well } from "./_components/layout";

import type { BillingInterval } from "@/lib/billing/plans";

export type CheckoutReminderEmailProps = {
  userName?: string | null;
  plan: UpgradePlan;
  interval: BillingInterval;
  checkoutUrl: string;
  unsubscribeUrl: string | null;
  notificationSettingsUrl: string;
};

const PLAN_NAMES = { pro: "Pro", ultra: "Ultra" } satisfies Record<UpgradePlan, string>;
const BILLED = { monthly: "monthly", annual: "annually" } satisfies Record<BillingInterval, string>;

export const checkoutReminderSubject = (plan: UpgradePlan) =>
  `Your iShortn ${PLAN_NAMES[plan]} checkout is still open`;

/** "$8 a month" or "$80 a year": the list price, never a discount. */
export function checkoutReminderPrice(plan: UpgradePlan, interval: BillingInterval): string {
  return interval === "annual"
    ? `$${PLAN_PRICES_ANNUAL_USD[plan]} a year`
    : `$${PLAN_PRICES_USD[plan]} a month`;
}

/** Up to three of the plan's pricing-page features; Ultra's "Everything in Pro" says too little. */
export const checkoutReminderFeatures = (plan: UpgradePlan) =>
  PLAN_FEATURES[plan].features.filter((feature) => feature !== "Everything in Pro").slice(0, 3);

/** The pricing page entry that opens a new checkout for the plan after sign-in. */
export const checkoutReminderUrl = (plan: UpgradePlan, interval: BillingInterval) =>
  getAppUrl(buildCheckoutUrl(plan, interval, CHECKOUT_REMINDER_SOURCE));

export const CheckoutReminderEmail = ({
  userName,
  plan,
  interval,
  checkoutUrl,
  unsubscribeUrl,
  notificationSettingsUrl,
}: CheckoutReminderEmailProps) => {
  const planName = PLAN_NAMES[plan];
  const opening = `You started a checkout for iShortn ${planName}, billed ${BILLED[interval]} at ${checkoutReminderPrice(plan, interval)}, but it wasn't completed.`;

  return (
    <EmailLayout
      variant="letter"
      recipientName={userName}
      preview={opening}
      notificationSettingsUrl={notificationSettingsUrl}
      footerReason="You're getting this one-time email because you opened a checkout with product emails turned on."
      unsubscribeUrl={unsubscribeUrl}
    >
      <Text style={text}>{opening}</Text>

      <Well>
        {checkoutReminderFeatures(plan).map((feature) => (
          <Text key={feature} style={panelItem}>
            ✓ {feature}
          </Text>
        ))}
      </Well>

      <EmailButton href={checkoutUrl}>Finish upgrading to {planName}</EmailButton>

      <Text style={text}>
        If something went wrong at checkout, reply to this email and I&apos;ll help you sort it out.
      </Text>

      <Text style={{ ...text, fontWeight: 500 }}>Kelvin</Text>
    </EmailLayout>
  );
};

CheckoutReminderEmail.PreviewProps = {
  userName: "Ama",
  plan: "pro",
  interval: "monthly",
  checkoutUrl: checkoutReminderUrl("pro", "monthly"),
  unsubscribeUrl: "https://ishortn.ink/api/email/unsubscribe?token=user_1.sig",
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies CheckoutReminderEmailProps;

export default CheckoutReminderEmail;
