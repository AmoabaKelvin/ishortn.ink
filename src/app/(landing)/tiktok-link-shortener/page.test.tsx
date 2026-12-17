import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import TiktokLinkShortenerPage, { metadata } from "./page";
import { getTiktokShortenHref } from "./utils";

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
    <TiktokLinkShortenerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'");

type JsonLdData = {
  "@type": string;
  name?: string;
  applicationCategory?: string;
  mainEntity?: { acceptedAnswer: { text: string } }[];
};
const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as JsonLdData,
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=tiktok-link-shortener";

describe("TikTok link shortener page", () => {
  it("has its own title, description and canonical", () => {
    expect(metadata.title).toBe("Free TikTok Link Shortener for Your Bio and Videos");
    expect(metadata.alternates?.canonical).toBe("/tiktok-link-shortener");
    expect(metadata.description).toBe(
      "Short links for your TikTok bio and the TikToks you share. See clicks by country, device and app, and change where a link goes without editing your profile.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">TikTok link shortener</h1>");
  });

  it("states plan numbers from the plan constants", () => {
    expect(text).toContain("The Free plan covers 30 new links and 1,000 tracked clicks a month.");
    expect(text).toContain("one bio page with 3 link blocks");
    expect(text).toContain("On the Free plan you get 1 bio page with 3 link blocks. Pro gives 3");
    expect(main).toMatch(/Link blocks per bio page<\/th><td[^>]*>3<\/td><td[^>]*>Unlimited</);
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
  });

  it("cites TikTok's account types help page", () => {
    expect(main).toContain(
      'href="https://support.tiktok.com/en/using-tiktok/growing-your-audience/switching-to-a-creator-or-business-account"',
    );
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getTiktokShortenHref("https://example.com/page", false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=tiktok-link-shortener",
    );
    expect(href).not.toMatch(/example|page/);
  });

  it("opens the link editor with the URL when signed in", () => {
    expect(getTiktokShortenHref("https://example.com/page", true)).toBe(
      "/dashboard/link/new?url=https%3A%2F%2Fexample.com%2Fpage",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    expect(jsonLd.map((data) => data["@type"])).toEqual([
      "BreadcrumbList",
      "FAQPage",
      "WebApplication",
    ]);
    expect(jsonLd[1]?.mainEntity).toHaveLength(8);
    expect(jsonLd[1]?.mainEntity?.[5]?.acceptedAnswer.text).toContain(
      "one bio page with 3 link blocks",
    );
    expect(jsonLd[1]?.mainEntity?.map((entry) => entry.name)).toContain(
      "Can I use a short link in TikTok ads?",
    );
    expect(jsonLd[2]?.name).toBe("iShortn TikTok Link Shortener");
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });
});
