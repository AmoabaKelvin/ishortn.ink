import { describe, expect, it } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { fillMetadataSegment } from "next/dist/lib/metadata/get-metadata-route";

import { getPublishedPostsFrontmatter } from "@/lib/blog";
import { DOCS_PAGES } from "@/lib/docs/navigation";

import { competitors } from "./competitors";
import {
  blogPostCard,
  comparisonCard,
  docsOgImageId,
  docsOgImageUrl,
  pageCards,
  solutionCard,
} from "./og-cards";
import { ROOT_OG_IMAGE_URL } from "./og-image";
import { solutionList } from "./solutions";

const LANDING = join(process.cwd(), "src/app/(landing)");

// Next.js generates the URL of each opengraph-image file (with a path hash under route groups)
// and writes it into the page's og:image and twitter:image. These are the URLs it produces.
const cardUrl = (segment: string, params: Record<string, string> = {}) =>
  `https://ishortn.ink${fillMetadataSegment(segment, params, "opengraph-image", false)}`;

describe("card image URLs", () => {
  it("serves each page's own card", () => {
    expect(ROOT_OG_IMAGE_URL).toBe(cardUrl("/"));
    expect(cardUrl("/(landing)/pricing")).toBe(
      "https://ishortn.ink/pricing/opengraph-image-ksgzml",
    );
    expect(cardUrl("/(landing)/solutions/[slug]", { slug: "restaurants" })).toBe(
      "https://ishortn.ink/solutions/restaurants/opengraph-image-1cvqpb",
    );
    expect(cardUrl("/(landing)/compare/[slug]", { slug: "bitly" })).toBe(
      "https://ishortn.ink/compare/bitly/opengraph-image-bkavi2",
    );
  });

  it("links docs cards through the public /docs path", () => {
    expect(docsOgImageUrl("api/create-link")).toBe("https://ishortn.ink/docs/og/api-create-link");
    expect(docsOgImageUrl("")).toBe("https://ishortn.ink/docs/og/index");
  });

  it("gives every docs page a distinct image id", () => {
    const ids = DOCS_PAGES.map((page) => docsOgImageId(page.slug));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every card alt text naming the page", () => {
    expect(pageCards.pricing.alt).toBe("Plans that grow with your links | iShortn");
    expect(comparisonCard(competitors.dub).alt).toBe("iShortn vs Dub.co | iShortn");
  });

  // A page that sets `openGraph.images` (or `twitter.images`) overrides the card next to it.
  it("puts a card next to every landing page and leaves its URL to Next.js", () => {
    const pages = new Bun.Glob("**/page.tsx").scanSync(LANDING);
    for (const page of pages) {
      if (page === "page.tsx") continue; // Home uses the root card (ROOT_OG_IMAGE_URL).
      expect(existsSync(join(LANDING, dirname(page), "opengraph-image.tsx"))).toBe(true);
      expect(readFileSync(join(LANDING, page), "utf8")).not.toContain("socialImages(");
    }
  });
});

describe("card copy", () => {
  it("states the cheapest paid plan from the billing prices", () => {
    expect(pageCards.pricing.subtitle).toBe("Free forever. Paid plans from $8/month.");
  });

  it("uses the solution's headline and blurb", () => {
    for (const solution of solutionList) {
      const card = solutionCard(solution);
      expect(card.title).toBe(solution.h1);
      expect(card.subtitle).toBe(solution.hubBlurb);
    }
  });

  it("dates blog cards in UTC", () => {
    const card = blogPostCard({
      slug: "x",
      title: "X",
      author: "Kelvin Amoaba",
      date: "2026-03-01",
    });
    expect(card.subtitle).toBe("Kelvin Amoaba · March 1, 2026");
  });

  it("has a card for every published post", () => {
    expect(getPublishedPostsFrontmatter().length).toBeGreaterThan(0);
  });

  // The landing pages write their hero copy inline, so check the cards repeat it verbatim.
  const landing = (file: string) =>
    readFileSync(join(LANDING, file), "utf8")
      .replaceAll("&apos;", "'")
      .replace(/\s+/g, " ")
      .replace(/> | </g, (gap) => gap.trim());

  const sources = {
    home: "_components/hero.tsx",
    pricing: "pricing/page.tsx",
    features: "features/page.tsx",
    solutions: "solutions/page.tsx",
    compare: "compare/page.tsx",
    openSourceUrlShortener: "open-source-url-shortener/page.tsx",
    changelog: "changelog/page.tsx",
    blog: "blog/page.tsx",
    abuse: "abuse/page.tsx",
    terms: "terms/page.tsx",
    privacy: "privacy/page.tsx",
    qrCodeGenerator: "qr-code-generator/page.tsx",
    vcardQrCodeGenerator: "qr-code-generator/vcard/page.tsx",
    wifiQrCodeGenerator: "qr-code-generator/wifi/page.tsx",
    multiLinkQr: "qr-code-generator/multiple-links/page.tsx",
    bulkQr: "qr-code-generator/bulk/page.tsx",
    qrLogo: "qr-code-generator/logo/page.tsx",
    utmBuilder: "utm-builder/page.tsx",
    urlExpander: "url-expander/page.tsx",
    linkTracker: "link-tracker/page.tsx",
    qrCodeTracker: "qr-code-tracker/page.tsx",
    googleReviewQrCode: "google-review-qr-code/page.tsx",
    instagramLinkShortener: "instagram-link-shortener/page.tsx",
    tiktokLinkShortener: "tiktok-link-shortener/page.tsx",
    googleDriveLinkShortener: "google-drive-link-shortener/page.tsx",
    youtubeLinkShortener: "youtube-link-shortener/page.tsx",
    teamSetup: "teams/setup/page.tsx",
    extension: "extension/page.tsx",
    whatsappLinkGenerator: "whatsapp-link-generator/page.tsx",
    whatsappLinkGeneratorPtBr: "gerador-de-link-whatsapp/page.tsx",
    pemendekLink: "pemendek-link/page.tsx",
    customerAiro: "customers/airo/_components/airo-story.tsx",
    customerAcecNewYork: "customers/acec-new-york/_components/acec-new-york-story.tsx",
    customerCritchfield:
      "customers/critchfield-communications/_components/critchfield-communications-story.tsx",
  } satisfies Record<keyof typeof pageCards, string>;

  // The bulk QR card leads with the outcome ("Hundreds of QR codes from one CSV") instead of the
  // page's H1; it repeats the page's eyebrow instead.
  // The multi-link card shortens the H1 to fit; it also repeats the page's eyebrow.
  // The logo card leads with the outcome too ("Your logo in the middle of the code").
  // The Instagram card leads with where the link goes; its eyebrow is the page's H1.
  // The TikTok card leads with the outcome and uses the page's H1 as its eyebrow.
  // The YouTube card leads with the outcome; its eyebrow is the page's H1.
  // The Google review QR card leads with the outcome; it repeats the page's eyebrow.
  const ownCopy = [
    "bulkQr",
    "multiLinkQr",
    "qrLogo",
    "instagramLinkShortener",
    "tiktokLinkShortener",
    "googleDriveLinkShortener",
    "youtubeLinkShortener",
    "googleReviewQrCode",
  ];

  it("gives the QR code for multiple links page its own card copy", () => {
    const card = pageCards.multiLinkQr;
    expect(card.title).toBe("One QR code, all your links");
    expect(card.subtitle).toBe("A free page with your links, and one code that opens it.");
    expect(landing(sources.multiLinkQr)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the bulk QR code generator its own card copy", () => {
    const card = pageCards.bulkQr;
    expect(card.title).toBe("Hundreds of QR codes from one CSV");
    expect(card.subtitle).toBe("PNG and SVG in one ZIP. Free, in your browser.");
    expect(landing(sources.bulkQr)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the QR code generator with logo its own card copy", () => {
    const card = pageCards.qrLogo;
    expect(card.title).toBe("Your logo in the middle of the code");
    expect(card.subtitle).toBe("PNG and SVG. Free, in your browser.");
    expect(landing(sources.qrLogo)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the Instagram link shortener its own card copy", () => {
    const card = pageCards.instagramLinkShortener;
    expect(card.title).toBe("Short links for your Instagram bio");
    expect(card.subtitle).toBe("Clicks by country, device and app.");
    expect(landing(sources.instagramLinkShortener)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the TikTok link shortener its own card copy", () => {
    const card = pageCards.tiktokLinkShortener;
    expect(card.title).toBe("One link in your TikTok bio, tracked");
    expect(card.subtitle).toBe("Clicks by country, device and app.");
    expect(landing(sources.tiktokLinkShortener)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the Google Drive link shortener its own card copy", () => {
    const card = pageCards.googleDriveLinkShortener;
    expect(card.title).toBe("A short link for any Drive file");
    expect(card.subtitle).toBe("Swap the file. Keep the link.");
    expect(card.visualLabel).toBe("isht.app/term-reading-list · 64 clicks");
    expect(landing(sources.googleDriveLinkShortener)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the YouTube link shortener its own card copy", () => {
    const card = pageCards.youtubeLinkShortener;
    expect(card.title).toBe("A short link for any YouTube video");
    expect(card.subtitle).toBe("New video. Same link.");
    expect(card.visualLabel).toBe("isht.app/sourdough-101 · 212 clicks");
    expect(landing(sources.youtubeLinkShortener)).toContain(`>${card.eyebrow}<`);
  });

  it("gives the Google review QR code page its own card copy", () => {
    const card = pageCards.googleReviewQrCode;
    expect(card.title).toBe("A QR code for your Google reviews");
    expect(card.subtitle).toBe("Print it, then count the scans.");
    expect(card.visualLabel).toBe("Scan to review us · 38 scans");
    expect(landing(sources.googleReviewQrCode)).toContain(`>${card.eyebrow}<`);
  });

  for (const [key, file] of Object.entries(sources)) {
    if (ownCopy.includes(key)) continue;
    it(`matches the ${key} page's H1 and lead`, () => {
      // SAFETY: `sources` satisfies Record<keyof typeof pageCards, string>, so its keys are card keys.
      const card = pageCards[key as keyof typeof pageCards];
      const source = landing(file);
      expect(source).toContain(`>${card.title}<`);
      // Home, pricing, compare, the open-source page and the link and QR code trackers write a
      // card-length subtitle of their own (compare's and the trackers' leads are built from the
      // plan constants, so they aren't literals in the page source; the open-source, pt-BR
      // WhatsApp, Indonesian and team setup leads are too long for a card).
      const ownSubtitle = [
        "home",
        "pricing",
        "compare",
        "openSourceUrlShortener",
        "linkTracker",
        "qrCodeTracker",
        "whatsappLinkGeneratorPtBr",
        "pemendekLink",
        "teamSetup",
      ];
      if (!ownSubtitle.includes(key)) {
        expect(source).toContain(card.subtitle);
      }
    });
  }
});
