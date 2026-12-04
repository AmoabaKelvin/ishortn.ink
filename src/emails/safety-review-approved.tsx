import { Text } from "@react-email/components";

import { displayName } from "@/lib/utils/user-name";

import { CodeBlock, EmailButton, EmailLayout, Signoff, text } from "./_components/layout";

type SafetyReviewApprovedEmailProps = {
  userName?: string | null;
  url: string;
  createUrl: string;
};

export const SafetyReviewApprovedEmail = ({
  userName,
  url,
  createUrl,
}: SafetyReviewApprovedEmailProps) => {
  return (
    <EmailLayout preview="We reviewed your link and it's ready to create">
      <Text style={text}>Hi {displayName(userName) ?? "there"},</Text>

      <Text style={text}>
        We took a second look at the link our phishing filter flagged, as you asked. Your link is
        ready to create:
      </Text>

      <CodeBlock>{url}</CodeBlock>

      <EmailButton href={createUrl}>Create your link</EmailButton>

      <Signoff />
    </EmailLayout>
  );
};

SafetyReviewApprovedEmail.PreviewProps = {
  userName: "Ama",
  url: "https://www.example.org/fellowships/apply",
  createUrl:
    "https://ishortn.ink/dashboard/link/new?url=https%3A%2F%2Fwww.example.org%2Ffellowships%2Fapply",
} satisfies SafetyReviewApprovedEmailProps;

export default SafetyReviewApprovedEmail;
