/**
 * The weekly summary's "Try this" line: which suggestion an email carried, and the fragments its
 * buttons add to their tracked short links so the dashboard opens the right dialog. Fragments,
 * not query strings, because the redirect drops a short link's query string but browsers carry a
 * fragment across it (as with `editLinkHash`).
 */
export const WEEKLY_SUMMARY_TIPS = [
  "scheduled_report",
  "bio_page_linktree",
  "bio_page_social",
  "qr_pdf",
] as const;

export type WeeklySummaryTip = (typeof WEEKLY_SUMMARY_TIPS)[number];

const fragment = (hash: string) => hash.replace(/^#/, "");

function parseId(hash: string, key: string): number | null {
  const match = new RegExp(`^${key}=(\\d+)$`).exec(fragment(hash));
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** On /dashboard: open the scheduled-report dialog on this link's analytics page. */
export const reportHash = (linkId: number) => `#report=${linkId}`;
export const parseReportHash = (hash: string) => parseId(hash, "report");

/** On /dashboard: go to this link's analytics page (the first-click email's button). */
export const analyticsHash = (linkId: number) => `#analytics=${linkId}`;
export const parseAnalyticsHash = (hash: string) => parseId(hash, "analytics");

/** On a link's analytics page: open the "Email report" dialog. */
export const EMAIL_REPORT_HASH = "#email-report";

/** On /dashboard/bio-pages: open the new bio page dialog, focused on the Linktree field if asked. */
export const createBioPageHash = (linktree: boolean) => (linktree ? "#create=linktree" : "#create");

export function parseCreateBioPageHash(hash: string): { linktree: boolean } | null {
  const value = fragment(hash);
  if (value === "create") return { linktree: false };
  if (value === "create=linktree") return { linktree: true };
  return null;
}

/** On /dashboard/qrcodes: open this QR code's print PDF dialog with the frame on. */
export const qrPdfHash = (qrCodeId: number) => `#pdf=${qrCodeId}`;
export const parseQrPdfHash = (hash: string) => parseId(hash, "pdf");
