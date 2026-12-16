import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS, type Plan } from "@/lib/billing/plans";
import { isPostLive } from "@/lib/blog";
import {
  PLAN_PRICES_ANNUAL_USD,
  PLAN_PRICES_USD,
  type PaidPlan,
} from "@/lib/constants/plan-pricing";
import { formatCount as fmt, pluralize as plural } from "@/lib/seo/structured-data";

const SITE = "https://ishortn.ink";

const GUIDES = [
  { slug: "bitly-alternatives", title: "Bitly alternatives" },
  { slug: "best-free-url-shorteners", title: "Best free URL shorteners" },
  {
    slug: "url-shortener-vs-link-management-platform",
    title: "URL shortener vs link management platform",
  },
  { slug: "linktree-alternatives", title: "Linktree alternatives" },
  { slug: "how-to-track-qr-code-scans", title: "How to track QR code scans" },
];

// Inputs are parameters (defaulting to the billing constants) so tests can show the
// text follows them; the route always uses the defaults.
export type LlmsTxtSource = {
  caps: typeof PLAN_CAPS;
  prices: Record<Plan, number>;
  annualPrices: Record<PaidPlan, number>;
  freeQrCodeLimit: number;
  isLive: (slug: string) => boolean;
};

/** The /llms.txt body: a plain-text site summary for AI crawlers and agents. */
export function buildLlmsTxt({
  caps = PLAN_CAPS,
  prices = PLAN_PRICES_USD,
  annualPrices = PLAN_PRICES_ANNUAL_USD,
  freeQrCodeLimit = FREE_QR_CODE_LIMIT,
  isLive = isPostLive,
}: Partial<LlmsTxtSource> = {}): string {
  const { free, pro } = caps;
  const guides = GUIDES.filter((guide) => isLive(guide.slug)).map(
    (guide) => `- [${guide.title}](${SITE}/blog/${guide.slug})`,
  );

  const sections = [
    `# iShortn

> iShortn (ishortn.ink) is a URL shortener with click analytics, custom domains, dynamic QR codes and link-in-bio pages, for small businesses, creators, freelancers and small teams. It has a free plan; paid plans are Pro at $${prices.pro} a month and Ultra at $${prices.ultra} a month. The code is open source under the MIT licence.`,
    `## Plans (prices in USD, from ${SITE}/pricing)

- Free, $${prices.free}: ${fmt(free.linksLimit)} links a month, ${fmt(free.eventsLimit)} tracked clicks a month, ${free.analyticsRangeLimitDays}-day analytics window, ${freeQrCodeLimit} dynamic QR codes (edit anytime, never expire, no ads), ${plural(free.bioPageLimit, "link-in-bio page")} with up to ${plural(free.bioLinkBlocksPerPageLimit, "link block")}, ${plural(free.campaignLimit, "campaign")}. Short links use isht.app. No custom domains, no API.
- Pro, $${prices.pro} a month or $${annualPrices.pro} a year: ${fmt(pro.linksLimit)} links a month, ${fmt(pro.eventsLimit)} tracked clicks, 1 year of detailed analytics, ${plural(pro.domainLimit, "custom domain")}, branded and dynamic QR codes, ${plural(pro.bioPageLimit, "link-in-bio page")} on a custom domain without branding, geo and device targeting, password protection, scheduled links, UTM parameters on links, REST API and MCP server.
- Ultra, $${prices.ultra} a month or $${annualPrices.ultra} a year: unlimited links, tracked clicks and custom domains, team workspaces, link cloaking, UTM templates, unlimited bio pages and campaigns, priority support.`,
    `## Facts

- Links keep redirecting when a plan's monthly limit is reached; only new links pause until the next month. Past the Free click limit, up to ${fmt(free.heldEventsLimit)} more clicks a month are still recorded but hidden, kept for ${HELD_VISIT_RETENTION_DAYS} days, and shown in analytics after an upgrade to Pro or Ultra. Past the Pro click limit, new clicks aren't recorded until the next month.
- Analytics show clicks, countries, cities, devices and referrers, with known bots and crawlers filtered out.
- Bitly links on a custom domain can be imported from Bitly's CSV export and keep their addresses.
- Every link is scanned for phishing and malware.
- AI assistants (Claude, Cursor, Codex and other MCP clients) can create and manage links, read analytics and make QR codes through the remote MCP server at ${SITE}/mcp (streamable HTTP; the API key goes in an \`Authorization: Bearer\` header; Pro and Ultra).`,
    `## Key pages

- [Pricing](${SITE}/pricing)
- [Features](${SITE}/features)
- [Compare iShortn with Bitly, TinyURL, Rebrandly, Short.io, Dub, Linktree, Beacons and Carrd](${SITE}/compare)
- [Open-source URL shorteners compared: iShortn, Dub, YOURLS, Kutt, Shlink and Sink](${SITE}/open-source-url-shortener)
- [Free QR code generator (no signup, no expiry)](${SITE}/qr-code-generator)
- [Free QR code generator with logo: your logo in the middle, PNG and SVG, no signup](${SITE}/qr-code-generator/logo)
- [Free vCard QR code generator (no signup)](${SITE}/qr-code-generator/vcard)
- [Free Wi-Fi QR code generator with printable sign](${SITE}/qr-code-generator/wifi)
- [QR code for multiple links: one code that opens a free page of your links](${SITE}/qr-code-generator/multiple-links)
- [Free bulk QR code generator: a CSV or list to a ZIP of PNG and SVG codes](${SITE}/qr-code-generator/bulk)
- [UTM builder](${SITE}/utm-builder)
- [URL expander: see where a short link goes, with a Google Safe Browsing check](${SITE}/url-expander)
- [Free link tracker: count clicks on any link by day, country, device and referrer](${SITE}/link-tracker)
- [Free QR code tracker: count scans on a QR code by day, country and device](${SITE}/qr-code-tracker)
- [Free Google review QR code: turn your review link into a QR code and printable sign, and count scans](${SITE}/google-review-qr-code)
- [Free Instagram link shortener: tracked short links for an Instagram bio, Story link stickers and DMs](${SITE}/instagram-link-shortener)
- [Free TikTok link shortener: a tracked short link for your TikTok bio and the TikToks you share](${SITE}/tiktok-link-shortener)
- [Free Google Drive link shortener: a short, tracked link for a Drive file, folder, Doc, Sheet or Slides deck](${SITE}/google-drive-link-shortener)
- [Free YouTube link shortener: a short, tracked link for a YouTube video, channel or playlist](${SITE}/youtube-link-shortener)
- [Team setup: the iShortn team connects your domain, imports your Bitly, CSV or Linktree links, makes your QR codes and sets up your team workspace, at the normal plan price](${SITE}/teams/setup)
- [Chrome extension](${SITE}/extension)
- [Documentation](${SITE}/docs)
- [Plans and limits](${SITE}/docs/plans)
- [Migrate from Bitly](${SITE}/docs/migrate-from-bitly)
- [API reference](${SITE}/docs/api)
- [MCP server setup for Claude, Cursor, VS Code, Windsurf, Gemini CLI and Codex](${SITE}/docs/integrations/mcp)
- [Integrately (no-code automation) setup](${SITE}/docs/integrations/integrately)
- [viaSocket (integration platform) setup](${SITE}/docs/integrations/viasocket)
- [Source code](https://github.com/AmoabaKelvin/ishortn.ink)`,
  ];
  if (guides.length > 0) sections.push(`## Guides\n\n${guides.join("\n")}`);

  return `${sections.join("\n\n")}\n`;
}

/**
 * The README's opening paragraph. GitHub can't render it at build time, so README.md
 * holds a copy and llms-txt.test.ts fails when the plan facts drift from it.
 */
export function buildReadmeSummary({
  caps = PLAN_CAPS,
  prices = PLAN_PRICES_USD,
  freeQrCodeLimit = FREE_QR_CODE_LIMIT,
}: Partial<Pick<LlmsTxtSource, "caps" | "prices" | "freeQrCodeLimit">> = {}): string {
  const { free, pro } = caps;
  return `iShortn is an open-source (MIT) URL shortener with click analytics, custom domains, dynamic QR codes and bio pages. Self-host it on Cloudflare, or use the hosted version at ishortn.ink: the free plan has ${fmt(free.linksLimit)} links a month, ${fmt(free.eventsLimit)} tracked clicks a month, ${free.analyticsRangeLimitDays}-day analytics and ${freeQrCodeLimit} dynamic QR codes that never expire; Pro is ${prices.pro} USD a month with ${plural(pro.domainLimit, "custom domain")} and the REST API.`;
}
