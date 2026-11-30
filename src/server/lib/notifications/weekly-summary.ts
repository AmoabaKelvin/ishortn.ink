import WeeklySummaryEmail, {
  type WeeklySummaryBrokenLink,
  weeklySummarySubject,
  type WeeklySummaryEmailProps,
  type WeeklySummaryTryThis,
  type WeeklySummaryUpgrade,
} from "@/emails/weekly-summary";
import { env } from "@/env.mjs";
import { getAppUrl } from "@/lib/constants/domains";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";
import { editLinkHash } from "@/lib/link-health";
import { createBioPageHash, qrPdfHash, reportHash } from "@/lib/try-this";

import { EMAIL_FROM_SYSTEM, sendEmail, withSenderName } from "./send-email";
import { buildUnsubscribeHeaders, NOTIFICATION_SETTINGS_PATH, unsubscribeUrl } from "./unsubscribe";

/** A broken QR-code link before its button URL is built. */
export type WeeklySummaryAttentionLink = Omit<WeeklySummaryBrokenLink, "fixUrl"> & {
  linkId: number;
  alias: string | null;
  /** The QR code's own hidden link, edited on the QR codes page rather than the links list. */
  qrCodeOnly: boolean;
};

/** The "Try this" line with the id its button opens. */
export type WeeklySummaryTryThisContent =
  | (Extract<WeeklySummaryTryThis, { tip: "scheduled_report" }> & { linkId: number })
  | Extract<WeeklySummaryTryThis, { tip: "bio_page_linktree" | "bio_page_social" }>
  | (Extract<WeeklySummaryTryThis, { tip: "qr_pdf" }> & { qrCodeId: number });

export type WeeklySummaryContent = Pick<
  WeeklySummaryEmailProps,
  "weekLabel" | "clicks" | "previousClicks" | "topLinks" | "topCountry" | "topSource"
> & {
  /** The Free upgrade prompt, or null for paid accounts and Free accounts with nothing to say. */
  upgrade: WeeklySummaryUpgrade | null;
  /** Broken QR-code links, or null when there are none. */
  attention: {
    links: WeeklySummaryAttentionLink[];
    moreCount: number;
    /** Free accounts get no same-day alert, so the block says Pro has it. */
    showProAlerts: boolean;
  } | null;
  /** One feature to try, or null when no rule matched. */
  tryThis: WeeklySummaryTryThisContent | null;
};

export type SendWeeklySummaryInput = {
  userId: string;
  email: string;
  content: WeeklySummaryContent;
};

/** The "Try this" button: the tip's tracked short link, plus the fragment the dashboard reads. */
export function tryThisEmailProps(
  tryThis: WeeklySummaryTryThisContent,
): WeeklySummaryEmailProps["tryThis"] {
  const links = EMAIL_LINKS.weeklySummary.tryThis;
  switch (tryThis.tip) {
    case "scheduled_report": {
      const { linkId, ...rest } = tryThis;
      return { ...rest, url: `${emailLinkUrl(links.scheduledReport)}${reportHash(linkId)}` };
    }
    case "bio_page_linktree":
      return { ...tryThis, url: `${emailLinkUrl(links.linktreeImport)}${createBioPageHash(true)}` };
    case "bio_page_social":
      return { ...tryThis, url: `${emailLinkUrl(links.bioPage)}${createBioPageHash(false)}` };
    case "qr_pdf": {
      const { qrCodeId, ...rest } = tryThis;
      return { ...rest, url: `${emailLinkUrl(links.qrPdf)}${qrPdfHash(qrCodeId)}` };
    }
  }
}

export function weeklySummaryEmailProps(
  userId: string,
  { upgrade, attention, tryThis, ...content }: WeeklySummaryContent,
): WeeklySummaryEmailProps {
  const links = EMAIL_LINKS.weeklySummary;
  return {
    ...content,
    attention: attention && {
      links: attention.links.map(({ linkId, alias, qrCodeOnly, ...item }) => ({
        ...item,
        fixUrl: qrCodeOnly
          ? `${emailLinkUrl(links.fixQrCode)}${editLinkHash(linkId)}`
          : `${emailLinkUrl(links.fixLink)}${editLinkHash(linkId, alias)}`,
      })),
      moreCount: attention.moreCount,
      moreUrl: emailLinkUrl(links.fixLink),
      proAlertsUrl: attention.showProAlerts ? emailLinkUrl(links.proAlerts) : null,
    },
    upgrade: upgrade && {
      ...upgrade,
      upgradeUrl: emailLinkUrl(links.upgrade[upgrade.reason]),
    },
    tryThis: tryThis && tryThisEmailProps(tryThis),
    analyticsUrl: emailLinkUrl(links.analytics),
    unsubscribeUrl: unsubscribeUrl(userId, env.EMAIL_UNSUBSCRIBE_SECRET, "weekly-summary"),
    notificationSettingsUrl: getAppUrl(NOTIFICATION_SETTINGS_PATH),
  };
}

/**
 * Returns whether Resend accepted the email. Sent from the lifecycle sender, never the
 * transactional one; the caller checks EMAIL_FROM_LIFECYCLE is set.
 */
export function sendWeeklySummaryEmail({
  userId,
  email,
  content,
}: SendWeeklySummaryInput): Promise<boolean> {
  return sendEmail({
    template: "weekly-summary",
    recipientId: userId,
    to: email,
    essential: false,
    from: env.EMAIL_FROM_LIFECYCLE && withSenderName(env.EMAIL_FROM_LIFECYCLE, EMAIL_FROM_SYSTEM),
    subject: weeklySummarySubject(
      content.clicks,
      content.previousClicks,
      content.attention ? content.attention.links.length + content.attention.moreCount : 0,
    ),
    react: WeeklySummaryEmail(weeklySummaryEmailProps(userId, content)),
    headers: buildUnsubscribeHeaders(userId, env.EMAIL_UNSUBSCRIBE_SECRET, "weekly-summary"),
  });
}
