import { Column, Link, Row, Section, Text } from "@react-email/components";

import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";
import { PDF_MAX_SIZE_CM, PDF_MIN_SIZE_CM } from "@/lib/qr-generator/pdf";
import { createBioPageHash, qrPdfHash, reportHash } from "@/lib/try-this";

import {
  bigNumber,
  EmailButton,
  EmailLayout,
  EmailSecondaryButton,
  link,
  monoFontFamily,
  panelItem,
  smallText,
  text,
  Well,
} from "./_components/layout";
import { droppedPastHeldSentence } from "./event-usage-alert";

import type { CSSProperties } from "react";

export type WeeklySummaryTopLink = { shortUrl: string; name: string | null; clicks: number };
export type WeeklySummaryTop = { name: string; clicks: number };

/**
 * The one upgrade prompt a Free account can get: tracking paused by the monthly cap (`count` is
 * the clicks over the cap this month, `held` how many of those are saved for an upgrade and the
 * rest weren't recorded; the main button becomes the upgrade), 60%+ of the cap used (`count` is
 * the clicks tracked), or clicks older than the Free analytics window (`count` is how many are
 * hidden).
 */
export type WeeklySummaryUpgrade = {
  reason: "paused" | "cap" | "history";
  count: number;
  held?: number;
};

/** A broken destination behind one of the account's QR codes, as the email lists it. */
export type WeeklySummaryBrokenLink = {
  shortUrl: string;
  name: string | null;
  /** "404 Not Found", "DNS lookup failed": what the checks saw. */
  problem: string;
  brokenSince: Date;
  /** Opens the link's edit view in the dashboard. */
  fixUrl: string;
};

/**
 * Up to 3 broken QR-code links (`moreCount` is the rest). `proAlertsUrl` is set for Free accounts,
 * which get no same-day alert.
 */
export type WeeklySummaryAttention = {
  links: WeeklySummaryBrokenLink[];
  moreCount: number;
  moreUrl: string;
  proAlertsUrl: string | null;
};

/**
 * The optional "Try this" line: one feature the account hasn't used, picked from its own week.
 * `name` fields are already the link or QR code name, or its short URL when it has none.
 */
export type WeeklySummaryTryThis =
  | { tip: "scheduled_report"; activeLinks: number; linkName: string }
  | { tip: "bio_page_linktree"; clicks: number; freePlan: boolean }
  | { tip: "bio_page_social"; percent: number; source: string }
  | { tip: "qr_pdf"; qrCodeName: string; visits: number; scans: boolean };

export type WeeklySummaryEmailProps = {
  /** "16-22 Nov", the summarised Monday-Sunday week. */
  weekLabel: string;
  /** All clicks in the week; who gets the email is decided on this. */
  clicks: number;
  /** Clicks not labelled automated (automatedVisitSql); the email leads with these. */
  humanClicks: number;
  previousHumanClicks: number;
  topLinks: WeeklySummaryTopLink[];
  topCountry: WeeklySummaryTop | null;
  topSource: WeeklySummaryTop | null;
  upgrade: (WeeklySummaryUpgrade & { upgradeUrl: string }) | null;
  attention: WeeklySummaryAttention | null;
  tryThis: (WeeklySummaryTryThis & { url: string }) | null;
  analyticsUrl: string;
  unsubscribeUrl: string | null;
  notificationSettingsUrl: string;
};

const fmt = (count: number) => count.toLocaleString("en-US");

export const formatClicks = (count: number) => `${fmt(count)} ${count === 1 ? "click" : "clicks"}`;

const formatHumanClicks = (count: number) =>
  `${fmt(count)} human ${count === 1 ? "click" : "clicks"}`;

/** The week-on-week change as a whole percentage, or null with no prior week or no change. */
export function weekChange(clicks: number, previousClicks: number) {
  if (previousClicks === 0) return null;
  const percent = Math.round((Math.abs(clicks - previousClicks) / previousClicks) * 100);
  if (percent === 0) return null;
  return { direction: clicks > previousClicks ? "up" : "down", percent } as const;
}

type SummaryCounts = Pick<
  WeeklySummaryEmailProps,
  "clicks" | "humanClicks" | "previousHumanClicks"
>;

const attentionTotal = (attention: Pick<WeeklySummaryAttention, "links" | "moreCount"> | null) =>
  attention ? attention.links.length + attention.moreCount : 0;

/** "1 QR code points to a page that's down", for a week without clicks. */
export function brokenQrCodesLine(count: number): string {
  return count === 1
    ? "1 QR code points to a page that's down"
    : `${fmt(count)} QR codes point to pages that are down`;
}

/**
 * "Your links got 1,284 human clicks last week, up 23%"; the change is left out when there is
 * none. A week without clicks, sent only for its broken QR codes, leads with those.
 */
export function weeklySummarySubject(
  { clicks, humanClicks, previousHumanClicks }: SummaryCounts,
  brokenQrCodes = 0,
): string {
  if (clicks === 0 && brokenQrCodes > 0) return brokenQrCodesLine(brokenQrCodes);
  const change = weekChange(humanClicks, previousHumanClicks);
  const subject = `Your links got ${formatHumanClicks(humanClicks)} last week`;
  return change ? `${subject}, ${change.direction} ${fmt(change.percent)}%` : subject;
}

/** "Top link: Spring launch with 742 clicks. Most clicks came from Ghana." */
export function weeklySummaryPreview({
  topLinks: [topLink],
  topCountry,
  attention,
  ...counts
}: SummaryCounts & Pick<WeeklySummaryEmailProps, "topLinks" | "topCountry" | "attention">) {
  const parts = [
    topLink
      ? `Top link: ${topLink.name ?? topLink.shortUrl} with ${formatClicks(topLink.clicks)}.`
      : weeklySummarySubject(counts, attentionTotal(attention)) + ".",
  ];
  if (topCountry) parts.push(`Most clicks came from ${topCountry.name}.`);
  return parts.join(" ");
}

/** "Up 23% from 1,043 the week before", or the equivalent for no change or no clicks; human clicks. */
export function compareWeeks(clicks: number, previousClicks: number): string {
  if (previousClicks === 0) return "Your links had no human clicks the week before.";
  if (clicks === previousClicks) return "The same as the week before.";
  // Under 1% rounds to 0; say "less than 1%" rather than "Up 0%".
  const change = weekChange(clicks, previousClicks);
  const percent = change ? `${fmt(change.percent)}%` : "less than 1%";
  const direction = clicks > previousClicks ? "Up" : "Down";
  return `${direction} ${percent} from ${fmt(previousClicks)} the week before.`;
}

/** The inline upgrade sentence for "cap" and "history", split around the "Upgrade to Pro" link. */
export function upgradeCopy({ reason, count }: WeeklySummaryUpgrade) {
  if (reason === "cap") {
    return {
      lead: `You've used ${fmt(count)} of ${fmt(PLAN_CAPS.free.eventsLimit ?? 0)} tracked clicks this month.`,
      tail: `for ${fmt(PLAN_CAPS.pro.eventsLimit ?? 0)} a month.`,
    };
  }
  const days = PLAN_CAPS.free.analyticsRangeLimitDays ?? 0;
  return {
    lead: `${formatClicks(count)} older than ${days} days ${count === 1 ? "is" : "are"} hidden on the Free plan.`,
    tail: "to see your full history.",
  };
}

/** "Since 12 Nov", the UTC day the destination was first seen down. */
export const brokenSinceLabel = (date: Date) =>
  `Since ${new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}`;

/**
 * The paused-tracking well: what is waiting or was missed, then what each plan tracks. `count` is
 * every click over the cap this month and `held` the ones saved for an upgrade; with none held
 * (accounts paused before clicks were held) all of them were missed.
 */
export function pausedCopy(count: number, held = 0) {
  if (held > 0) {
    const dropped = count - held;
    const detail = [
      `Free shows ${fmt(PLAN_CAPS.free.eventsLimit ?? 0)} clicks a month and your links passed that. The rest are saved for ${HELD_VISIT_RETENTION_DAYS} days and appear in your analytics when you upgrade.`,
      dropped > 0 ? droppedPastHeldSentence(dropped) : null,
      `Pro includes ${fmt(PLAN_CAPS.pro.eventsLimit ?? 0)}.`,
    ];
    return {
      lead: `${formatClicks(held)} this month ${held === 1 ? "is" : "are"} waiting in your account.`,
      detail: detail.filter(Boolean).join(" "),
    };
  }
  return {
    lead: `${formatClicks(count)} this month ${count === 1 ? "wasn't" : "weren't"} tracked.`,
    detail: `Free includes ${fmt(PLAN_CAPS.free.eventsLimit ?? 0)} tracked clicks a month and your links passed that. Pro includes ${fmt(PLAN_CAPS.pro.eventsLimit ?? 0)}.`,
  };
}

/** The "Try this" sentence and button label. */
export function tryThisCopy(tryThis: WeeklySummaryTryThis) {
  switch (tryThis.tip) {
    case "scheduled_report":
      return {
        body: `${fmt(tryThis.activeLinks)} of your links got clicks last week. iShortn can email the report for ${tryThis.linkName} to a client or your team every week or month, so you don't have to export it.`,
        button: "Schedule a report",
      };
    case "bio_page_linktree": {
      const body = `${fmt(tryThis.clicks)} of last week's clicks came through your Linktree. Paste that page's URL into a new iShortn bio page and its links come over in one step.`;
      const limit = PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 0;
      return {
        body: tryThis.freePlan ? `${body} On Free, a bio page holds ${fmt(limit)} links.` : body,
        button: "Import from Linktree",
      };
    }
    case "bio_page_social":
      return {
        body: `${fmt(tryThis.percent)}% of last week's clicks came from ${tryThis.source}. A bio page gives your profile one link that leads to all your others, and you see the clicks on each one here.`,
        button: "Create a bio page",
      };
    case "qr_pdf": {
      const count = tryThis.scans
        ? `got ${fmt(tryThis.visits)} ${tryThis.visits === 1 ? "scan" : "scans"} last week.`
        : `was opened ${fmt(tryThis.visits)} ${tryThis.visits === 1 ? "time" : "times"} last week.`;
      return {
        body: `Your QR code ${tryThis.qrCodeName} ${count} Download it as a PDF for print, in any size from ${PDF_MIN_SIZE_CM} to ${PDF_MAX_SIZE_CM} cm, with a "Scan me" frame.`,
        button: "Download print PDF",
      };
    }
  }
}

export const WeeklySummaryEmail = (props: WeeklySummaryEmailProps) => {
  const {
    weekLabel,
    clicks,
    humanClicks,
    previousHumanClicks,
    topLinks,
    topCountry,
    topSource,
    upgrade,
    attention,
    tryThis,
    analyticsUrl,
    unsubscribeUrl,
    notificationSettingsUrl,
  } = props;
  const paused = upgrade?.reason === "paused" ? upgrade : null;
  const inlineUpgrade = upgrade && upgrade.reason !== "paused" ? upgrade : null;
  const pausedText = paused && pausedCopy(paused.count, paused.held);
  const upgradeText = inlineUpgrade && upgradeCopy(inlineUpgrade);
  const tryThisText = tryThis && tryThisCopy(tryThis);

  return (
    <EmailLayout
      preview={weeklySummaryPreview(props)}
      eyebrow={`Weekly summary · ${weekLabel}`}
      notificationSettingsUrl={notificationSettingsUrl}
      footerReason={
        clicks === 0 && attention
          ? "You received this weekly summary because a QR code on your account points to a page that's down."
          : "You received this weekly summary because your links got clicks last week."
      }
      unsubscribeUrl={unsubscribeUrl}
    >
      <Well>
        <Text style={bigNumber}>{formatHumanClicks(humanClicks)}</Text>
        <Text style={{ ...panelItem, color: "#737373", margin: "0" }}>
          {`${fmt(clicks)} all ${clicks === 1 ? "click" : "clicks"}`}
        </Text>
        <Text style={{ ...panelItem, color: "#737373" }}>
          {compareWeeks(humanClicks, previousHumanClicks)}
        </Text>

        {topLinks.length > 0 && (
          <>
            <Text style={wellHeading}>Top links</Text>
            {topLinks.map((item, index) => (
              <Row key={item.shortUrl} style={index === 0 ? undefined : row}>
                <Column style={rowLabel}>
                  {item.name && <Text style={rowName}>{item.name}</Text>}
                  <Text style={rowUrl}>{item.shortUrl}</Text>
                </Column>
                <Column style={rowValue}>{fmt(item.clicks)}</Column>
              </Row>
            ))}
          </>
        )}
      </Well>

      {(topCountry || topSource) && (
        <Text style={text}>
          Most clicks came from{" "}
          {topCountry && (
            <>
              <strong>{topCountry.name}</strong> ({fmt(topCountry.clicks)})
            </>
          )}
          {topCountry && topSource && " and "}
          {topSource && (
            <>
              <strong>{topSource.name}</strong> ({fmt(topSource.clicks)})
            </>
          )}
          .
        </Text>
      )}

      {tryThis && tryThisText && (
        <Section style={tryThisSection}>
          <Text style={{ ...wellHeading, margin: "0 0 4px" }}>Try this</Text>
          <Text style={{ ...text, margin: "0 0 12px" }}>{tryThisText.body}</Text>
          <EmailSecondaryButton href={tryThis.url}>{tryThisText.button}</EmailSecondaryButton>
        </Section>
      )}

      {attention && attention.links.length > 0 && (
        <Well>
          <Text style={{ ...wellHeading, margin: "0 0 4px" }}>Needs attention</Text>
          <Text style={{ ...panelItem, color: "#737373", margin: "0 0 8px" }}>
            {attention.links.length + attention.moreCount === 1
              ? "This QR code sends people to a page that's down. The code keeps working once you fix the destination."
              : "These QR codes send people to pages that are down. The codes keep working once you fix the destination."}
          </Text>
          {/* Stacked rows, not columns: the button and status need the full width on phones. */}
          {attention.links.map((item) => (
            <Section key={item.shortUrl} style={attentionRow}>
              {item.name && <Text style={rowName}>{item.name}</Text>}
              <Text style={rowUrl}>{item.shortUrl}</Text>
              <Text style={{ ...panelItem, margin: "4px 0 8px" }}>
                <strong>Destination down</strong> &middot; {item.problem} &middot;{" "}
                {brokenSinceLabel(item.brokenSince)}
              </Text>
              <EmailSecondaryButton href={item.fixUrl}>Fix destination</EmailSecondaryButton>
            </Section>
          ))}
          {attention.moreCount > 0 && (
            <Text style={{ ...panelItem, margin: "8px 0 0" }}>
              <Link href={attention.moreUrl} style={link}>
                {`And ${fmt(attention.moreCount)} more`}
              </Link>
            </Text>
          )}
        </Well>
      )}

      {attention?.proAlertsUrl && (
        <Text style={smallText}>
          <Link href={attention.proAlertsUrl} style={link}>
            Pro alerts you the same day a destination breaks.
          </Link>
        </Text>
      )}

      {pausedText && (
        <Well>
          <Text style={{ ...panelItem, color: "#171717", fontWeight: 600 }}>{pausedText.lead}</Text>
          <Text style={panelItem}>{pausedText.detail}</Text>
        </Well>
      )}

      {inlineUpgrade && upgradeText && (
        <Text style={text}>
          {upgradeText.lead}{" "}
          <Link href={inlineUpgrade.upgradeUrl} style={link}>
            Upgrade to Pro
          </Link>{" "}
          {upgradeText.tail}
        </Text>
      )}

      {paused ? (
        <>
          <EmailButton href={paused.upgradeUrl}>Track every click</EmailButton>
          <Text style={smallText}>
            Or{" "}
            <Link href={analyticsUrl} style={link}>
              open your analytics
            </Link>
            .
          </Text>
        </>
      ) : (
        <EmailButton href={analyticsUrl}>View analytics</EmailButton>
      )}
    </EmailLayout>
  );
};

export const row: CSSProperties = {
  borderTop: "1px solid #e8e8e8",
};

export const rowLabel: CSSProperties = {
  padding: "8px 12px 8px 0",
  verticalAlign: "top",
};

export const rowName: CSSProperties = {
  color: "#171717",
  fontSize: "14px",
  lineHeight: "20px",
  margin: 0,
  overflowWrap: "anywhere",
};

export const rowUrl: CSSProperties = {
  color: "#737373",
  fontFamily: monoFontFamily,
  fontSize: "12px",
  lineHeight: "18px",
  margin: 0,
  wordBreak: "break-all",
};

const attentionRow: CSSProperties = {
  borderTop: "1px solid #e8e8e8",
  padding: "10px 0",
};

const tryThisSection: CSSProperties = {
  margin: "0 0 24px",
};

export const wellHeading: CSSProperties = {
  ...panelItem,
  color: "#171717",
  fontWeight: 600,
  margin: "16px 0 0",
};

export const rowValue: CSSProperties = {
  color: "#171717",
  fontSize: "14px",
  fontWeight: 600,
  padding: "8px 0",
  textAlign: "right",
  verticalAlign: "top",
  whiteSpace: "nowrap",
  width: "1%",
};

WeeklySummaryEmail.PreviewProps = {
  weekLabel: "16-22 Nov",
  clicks: 1_310,
  humanClicks: 1_284,
  previousHumanClicks: 1_043,
  topLinks: [
    { shortUrl: "ishortn.ink/spring-launch", name: "Spring launch newsletter", clicks: 742 },
    { shortUrl: "go.acmestudio.com/menu", name: null, clicks: 318 },
    { shortUrl: "ishortn.ink/ig-bio", name: "Instagram bio", clicks: 97 },
  ],
  topCountry: { name: "Ghana", clicks: 611 },
  topSource: { name: "Instagram", clicks: 402 },
  upgrade: {
    reason: "paused",
    count: 342,
    held: 342,
    upgradeUrl: emailLinkUrl(EMAIL_LINKS.weeklySummary.upgrade.paused),
  },
  attention: {
    links: [
      {
        shortUrl: "ishortn.ink/table-menu",
        name: "Table menu QR",
        problem: "404 Not Found",
        brokenSince: new Date("2026-11-12T06:00:00Z"),
        fixUrl: `${emailLinkUrl(EMAIL_LINKS.weeklySummary.fixQrCode)}#edit=42`,
      },
    ],
    moreCount: 0,
    moreUrl: emailLinkUrl(EMAIL_LINKS.weeklySummary.fixLink),
    proAlertsUrl: emailLinkUrl(EMAIL_LINKS.weeklySummary.proAlerts),
  },
  tryThis: null,
  analyticsUrl: emailLinkUrl(EMAIL_LINKS.weeklySummary.analytics),
  unsubscribeUrl: "https://ishortn.ink/api/email/unsubscribe?token=user_1.sig&list=weekly-summary",
  notificationSettingsUrl: "https://ishortn.ink/dashboard/settings#notifications",
} satisfies WeeklySummaryEmailProps;

const tryThisLinks = EMAIL_LINKS.weeklySummary.tryThis;
// A paid account's week without the upgrade or attention blocks, which the "Try this" line sits
// beside in most sends.
const tryThisBase = { ...WeeklySummaryEmail.PreviewProps, upgrade: null, attention: null };

/** One preview per "Try this" variant, plus the email without the line. */
export const WEEKLY_SUMMARY_PREVIEWS = {
  default: WeeklySummaryEmail.PreviewProps,
  no_tip: tryThisBase,
  scheduled_report: {
    ...tryThisBase,
    tryThis: {
      tip: "scheduled_report",
      activeLinks: 3,
      linkName: "Spring launch newsletter",
      url: `${emailLinkUrl(tryThisLinks.scheduledReport)}${reportHash(1042)}`,
    },
  },
  bio_page_linktree: {
    ...tryThisBase,
    upgrade: {
      reason: "history",
      count: 214,
      upgradeUrl: emailLinkUrl(EMAIL_LINKS.weeklySummary.upgrade.history),
    },
    tryThis: {
      tip: "bio_page_linktree",
      clicks: 186,
      freePlan: true,
      url: `${emailLinkUrl(tryThisLinks.linktreeImport)}${createBioPageHash(true)}`,
    },
  },
  bio_page_social: {
    ...tryThisBase,
    tryThis: {
      tip: "bio_page_social",
      percent: 64,
      source: "Instagram",
      url: `${emailLinkUrl(tryThisLinks.bioPage)}${createBioPageHash(false)}`,
    },
  },
  qr_pdf: {
    ...tryThisBase,
    tryThis: {
      tip: "qr_pdf",
      qrCodeName: "Table menu QR",
      visits: 318,
      scans: true,
      url: `${emailLinkUrl(tryThisLinks.qrPdf)}${qrPdfHash(77)}`,
    },
  },
} satisfies Record<string, WeeklySummaryEmailProps>;

export default WeeklySummaryEmail;
