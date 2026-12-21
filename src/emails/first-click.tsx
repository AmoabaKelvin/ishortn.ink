import { Link, Text } from "@react-email/components";

import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";
import { analyticsHash } from "@/lib/try-this";

import { EmailButton, EmailLayout, link, text } from "./_components/layout";

export type FirstClickEmailProps = {
  userName: string | null;
  /** e.g. "ishortn.ink/launch". */
  shortUrl: string;
  /** Where and on what the first human click came from, as stored on the LinkVisit. */
  city: string | null;
  country: string | null;
  device: string | null;
  analyticsUrl: string;
  createQrCodeUrl: string;
  notificationSettingsUrl: string;
};

export const firstClickSubject = (shortUrl: string) => `${shortUrl} got its first click`;

// LinkVisit stores "Unknown" when geo or the device type couldn't be read.
const known = (value: string | null) =>
  value?.trim() && value.trim().toLowerCase() !== "unknown" ? value.trim() : null;

const DEVICES = new Map([
  ["mobile", "a phone"],
  ["desktop", "a computer"],
  ["tablet", "a tablet"],
]);

/** " from Accra, Ghana on a phone", or whichever parts are known; "" when none are. */
export function firstClickDetails({
  city,
  country,
  device,
}: Pick<FirstClickEmailProps, "city" | "country" | "device">): string {
  const place = [known(city), known(country)].filter(Boolean).join(", ");
  const deviceName = DEVICES.get(known(device)?.toLowerCase() ?? "");
  return `${place ? ` from ${place}` : ""}${deviceName ? ` on ${deviceName}` : ""}`;
}

export const FirstClickEmail = ({
  userName,
  shortUrl,
  city,
  country,
  device,
  analyticsUrl,
  createQrCodeUrl,
  notificationSettingsUrl,
}: FirstClickEmailProps) => {
  const details = firstClickDetails({ city, country, device });

  return (
    <EmailLayout
      variant="letter"
      recipientName={userName}
      preview={`Someone opened your short link${details}.`}
      notificationSettingsUrl={notificationSettingsUrl}
      footerReason="You're getting this one-time email because your link got its first click and product emails are on for your account."
    >
      <Text style={text}>
        Your short link <strong>{shortUrl}</strong> just got its first click{details}.
      </Text>

      <Text style={text}>
        The link&apos;s analytics page shows where people click from, the devices they use and the
        sites that sent them.
      </Text>

      <EmailButton href={analyticsUrl}>See who&apos;s clicking</EmailButton>

      <Text style={text}>
        Sharing it on paper or a screen?{" "}
        <Link href={createQrCodeUrl} style={link}>
          A dynamic QR code
        </Link>{" "}
        can point at the same link, and you can change where it goes later.
      </Text>

      <Text style={{ ...text, fontWeight: 500 }}>The iShortn team</Text>
    </EmailLayout>
  );
};

FirstClickEmail.PreviewProps = {
  userName: "Ama",
  shortUrl: "ishortn.ink/launch",
  city: "Accra",
  country: "Ghana",
  device: "Mobile",
  analyticsUrl: `${emailLinkUrl(EMAIL_LINKS.firstClick.analytics)}${analyticsHash(1042)}`,
  createQrCodeUrl: emailLinkUrl(EMAIL_LINKS.firstClick.createQrCode),
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies FirstClickEmailProps;

export default FirstClickEmail;
