import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import InstagramLinkShortenerPage, { metadata } from "./page";
import { getInstagramShortenHref } from "./utils";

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
    <InstagramLinkShortenerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) =>
    JSON.parse(match[1] ?? "") as {
      "@type": string;
      applicationCategory?: string;
      mainEntity?: unknown[];
    },
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=instagram-link-shortener";

describe("Instagram link shortener page", () => {
  it("has its own title and canonical", () => {
    expect(metadata.title).toBe("Free Instagram Link Shortener for Bio and Stories");
    expect(metadata.alternates?.canonical).toBe("/instagram-link-shortener");
    expect(metadata.description).toBe(
      "Short links for your Instagram bio, Story stickers and DMs. See clicks by country, device and app, and change where a link goes without editing your profile.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">Instagram link shortener</h1>");
  });

  it("states the plan numbers from the plan constants", () => {
    expect(text).toContain("The Free plan covers 30 new links and 1,000 tracked clicks a month.");
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
    expect(main).toMatch(/Link blocks per bio page<\/th><td[^>]*>3<\/td><td[^>]*>Unlimited</);
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getInstagramShortenHref("https://example.com/test", false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=instagram-link-shortener",
    );
    expect(href).not.toMatch(/example|test/);
  });

  it("opens the link editor with the URL when signed in", () => {
    expect(getInstagramShortenHref("https://example.com/test", true)).toBe(
      "/dashboard/link/new?url=https%3A%2F%2Fexample.com%2Ftest",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    const types = jsonLd.map((data) => data["@type"]);
    expect(types).toEqual(["BreadcrumbList", "FAQPage", "WebApplication"]);
    expect(jsonLd[1]?.mainEntity).toHaveLength(7);
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });
});
