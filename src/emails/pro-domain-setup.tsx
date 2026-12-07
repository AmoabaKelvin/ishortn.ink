import { Text } from "@react-email/components";

import { PLAN_CAPS, type Plan } from "@/lib/billing/plans";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import { EmailButton, EmailLayout, text } from "./_components/layout";

type PaidPlan = Exclude<Plan, "free">;

export type ProDomainSetupEmailProps = {
  userName: string | null;
  plan: PaidPlan;
  /** First name of the sender (EMAIL_FROM_FIRST_NAME); null signs off as the team. */
  founderName: string | null;
  addDomainUrl: string;
  unsubscribeUrl: string | null;
  notificationSettingsUrl: string;
};

const planNames = { pro: "Pro", ultra: "Ultra" } satisfies Record<PaidPlan, string>;

/** "3 custom domains" for Pro, "unlimited custom domains" for Ultra, from the plan caps. */
export function customDomainAllowance(plan: PaidPlan): string {
  const limit = PLAN_CAPS[plan].domainLimit;
  if (limit === undefined) return "unlimited custom domains";
  return `${limit} custom ${limit === 1 ? "domain" : "domains"}`;
}

export const proDomainSetupSubject = "Put your links on your own domain";

export const ProDomainSetupEmail = ({
  userName,
  plan,
  founderName,
  addDomainUrl,
  unsubscribeUrl,
  notificationSettingsUrl,
}: ProDomainSetupEmailProps) => (
  <EmailLayout
    variant="letter"
    recipientName={userName}
    preview={`Your ${planNames[plan]} plan includes ${customDomainAllowance(plan)}. Setup takes about 5 minutes.`}
    notificationSettingsUrl={notificationSettingsUrl}
    footerReason="You're getting this one-time email because you have a paid iShortn plan with product emails turned on."
    unsubscribeUrl={unsubscribeUrl}
  >
    <Text style={text}>
      Your iShortn {planNames[plan]} plan includes {customDomainAllowance(plan)}, and you
      haven&apos;t connected one yet.
    </Text>
    <Text style={text}>
      With your own domain, your short links and QR codes use your brand, like go.yourbrand.com,
      instead of ishortn.ink. People see your name before they click.
    </Text>
    <Text style={text}>
      Setup takes about 5 minutes: add the domain in iShortn, then add the DNS record it shows you
      (usually just one) where you manage your domain.
    </Text>
    <EmailButton href={addDomainUrl}>Add your domain</EmailButton>
    <Text style={text}>Reply if you want help setting it up.</Text>
    {founderName ? (
      <Text style={text}>
        {founderName}
        <br />
        Founder, iShortn
      </Text>
    ) : (
      <Text style={{ ...text, fontWeight: 500 }}>The iShortn team</Text>
    )}
  </EmailLayout>
);

ProDomainSetupEmail.PreviewProps = {
  userName: "Ama Osei",
  plan: "pro",
  founderName: "Kelvin",
  addDomainUrl: emailLinkUrl(EMAIL_LINKS.proDomainSetup.addDomain),
  unsubscribeUrl: "https://ishortn.ink/api/email/unsubscribe?token=user_1.sig",
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies ProDomainSetupEmailProps;

export default ProDomainSetupEmail;
