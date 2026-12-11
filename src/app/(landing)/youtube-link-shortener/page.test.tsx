import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { PLAN_CAPS } from "@/lib/billing/plans";

import YoutubeLinkShortenerPage, { metadata } from "./page";
import { getYoutubeShortenHref } from "./utils";

import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

// next-view-transitions' Link reads the app router; static rendering never navigates.
const noop = () => {};
const router: AppRouterInstance = {
  back: noop,
  forward: noop,
  refresh: noop,
  push: noop,
  replace: noop,
  prefetch: noop,
};

const html = renderToStaticMarkup(
  <AppRouterContext.Provider value={router}>
    <YoutubeLinkShortenerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const decode = (value: string) =>
  value
    .replaceAll("&#x27;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">");
// Visible text only: the JSON-LD scripts carry the page's canonical URLs.
const text = decode(main.replace(/<script[^>]*>.*?<\/script>/g, "").replace(/<[^>]+>/g, ""));

type JsonLdData = {
  "@type": string;
  name?: string;
  applicationCategory?: string;
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[];
};
const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as JsonLdData,
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=youtube-link-shortener";

const { free, pro } = PLAN_CAPS;
const n = (value: number | undefined) => (value ?? 0).toLocaleString("en-US");

describe("YouTube link shortener page", () => {
  it("has its own title, description and canonical", () => {
    expect(metadata.title).toBe("Free YouTube Link Shortener for Videos and Channels");
    expect(metadata.alternates?.canonical).toBe("/youtube-link-shortener");
    expect(metadata.description).toBe(
      "Shorten YouTube video, channel and playlist links. See every click by country, device and source, and point the link at a new video without changing it.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">YouTube link shortener</h1>");
  });

  it("states plan numbers from the plan constants", () => {
    expect(text).toContain(
      `The Free plan covers ${n(free.linksLimit)} new links and ${n(free.eventsLimit)} tracked clicks a month.`,
    );
    expect(text).toContain(`The Free plan includes ${n(free.qrCodeLimit)} QR codes.`);
    expect(text).toContain(
      `On the Free plan you get ${n(free.bioPageLimit)} bio page with ${n(free.bioLinkBlocksPerPageLimit)} link blocks and ${n(free.bioEmbedBlocksPerPageLimit)} video or music embed. Pro gives ${n(pro.bioPageLimit)} pages`,
    );
    expect(text).toContain(`up to ${n(pro.milestonesPerLinkLimit)} counts per link.`);
    expect(main).toMatch(/Link blocks per bio page<\/th><td[^>]*>3<\/td><td[^>]*>Unlimited</);
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
  });

  it("cites YouTube Help on links and channel profiles", () => {
    expect(main).toContain('href="https://support.google.com/youtube/answer/13748639"');
    expect(main).toContain('href="https://support.google.com/youtube/answer/2657964"');
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getYoutubeShortenHref("https://www.youtube.com/watch?v=dQw4w9WgXcQ", false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=youtube-link-shortener",
    );
    expect(href).not.toMatch(/youtube\.com|dQw4w9WgXcQ/);
  });

  it("opens the link editor with the URL when signed in", () => {
    expect(getYoutubeShortenHref("https://www.youtube.com/watch?v=dQw4w9WgXcQ", true)).toBe(
      "/dashboard/link/new?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DdQw4w9WgXcQ",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    expect(jsonLd.map((data) => data["@type"])).toEqual([
      "BreadcrumbList",
      "FAQPage",
      "WebApplication",
    ]);
    expect(jsonLd[2]?.name).toBe("iShortn YouTube Link Shortener");
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });

  it("matches the FAQ JSON-LD to the visible FAQ", () => {
    const faqs = jsonLd[1]?.mainEntity ?? [];
    expect(faqs).toHaveLength(8);
    for (const faq of faqs) {
      expect(text).toContain(faq.name);
      expect(text).toContain(faq.acceptedAnswer.text);
    }
    expect(faqs[7]?.acceptedAnswer.text).toContain(
      `${n(free.linksLimit)} new short links, ${n(free.eventsLimit)} tracked clicks and ${n(free.qrCodeLimit)} QR codes`,
    );
  });

  it("uses isht.app for every example short link", () => {
    const examples = [...text.matchAll(/\b([a-z0-9.-]+\.[a-z]+)\/sourdough-101\b/g)];
    expect(examples.length).toBeGreaterThan(0);
    for (const [, domain] of examples) expect(domain).toBe("isht.app");
    expect(text).not.toMatch(/ishortn\.ink\/[a-z0-9-]+/);
  });
});
