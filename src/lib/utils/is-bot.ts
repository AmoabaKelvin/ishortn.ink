import { isBot as uaIsBot } from "ua-parser-js/bot-detection";

export function isBot(userAgent: string): boolean {
  if (!userAgent) return false;
  return uaIsBot(userAgent);
}

// Networks that run mail-security link scanners and cloud crawlers. Scanners such as
// Defender Safe Links, Proofpoint URL Defense and Mimecast fetch every link in a delivered
// email with an ordinary browser user agent, so only the network gives them away. Each
// holder was checked against RIPEstat (stat.ripe.net/data/as-overview) in December 2026.
export const SCANNER_ASNS: ReadonlySet<number> = new Set([
  8075, // Microsoft: Azure, Defender for Office 365 Safe Links
  15169, // Google LLC: Gmail link checks, Google crawlers
  396982, // Google Cloud Platform
  19527, // Google LLC (GOOGLE-2)
  16509, // Amazon AWS (AMAZON-02)
  14618, // Amazon AWS (AMAZON-AES)
  22843, // Proofpoint (US East): URL Defense
  26211, // Proofpoint (US West): URL Defense
  30031, // Mimecast North America: URL Protect
  42427, // Mimecast UK: URL Protect
  15324, // Barracuda Networks: Email Protection link scanning
  16417, // Cisco IronPort: Secure Email
  30238, // Cisco IronPort: Secure Email
  16880, // Trend Micro: Email Security
  40934, // Fortinet: FortiMail
  44444, // Forcepoint Cloud: Email Security
]);

/**
 * Whether the headers are those of a person following a link: every current browser sends
 * Sec-Fetch-Mode `navigate`, Sec-Fetch-Dest `document`, Sec-Fetch-User `?1` (only when the
 * user activated the navigation) and Accept-Language. Scanners that fetch the URL with an
 * HTTP client send no Sec-Fetch headers, and automated browsers navigate without user
 * activation, so Sec-Fetch-User is missing.
 */
function hasUserNavigationHeaders(headers: Headers): boolean {
  return (
    headers.get("sec-fetch-mode") === "navigate" &&
    headers.get("sec-fetch-dest") === "document" &&
    headers.get("sec-fetch-user") === "?1" &&
    !!headers.get("accept-language")
  );
}

/**
 * A click from a scanner network (SCANNER_ASNS) without the headers of a person's click.
 * People do browse from these networks (Windows 365 and other cloud PCs, corporate egress),
 * and their browsers send those headers, so they are still counted. A scanner that forges
 * all of them is counted too, as it was before this check.
 */
export function isScannerClick(headers: Headers, asn: number | undefined): boolean {
  if (asn === undefined || !SCANNER_ASNS.has(asn)) return false;
  return !hasUserNavigationHeaders(headers);
}
