import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import LinkTrackerPage, { metadata } from "./page";
import { getTrackHref } from "./utils";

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
    <LinkTrackerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as { "@type": string; applicationCategory?: string },
);

const SIGNUP = "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=link-tracker";

describe("link tracker page", () => {
  it("has its own title and canonical", () => {
    expect(metadata.title).toBe("Free Link Tracker: Track Clicks on Any Link");
    expect(metadata.alternates?.canonical).toBe("/link-tracker");
    expect(metadata.description).toBe(
      "Turn any URL into a short link that counts every click by day, country, city, device and referrer. Free plan: 30 links and 1,000 tracked clicks a month, no card.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">Track clicks on any link</h1>");
  });

  it("states the Free plan numbers from the plan constants", () => {
    expect(text).toContain("The Free plan covers 30 new links and 1,000 tracked clicks a month.");
    expect(main).toMatch(/New short links per month<\/th><td[^>]*>30<\/td><td[^>]*>1,000</);
    expect(main).toMatch(/Tracked clicks per month<\/th><td[^>]*>1,000<\/td><td[^>]*>10,000</);
    expect(main).toMatch(/Date range in the dashboard<\/th><td[^>]*>Last 7 days</);
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const entered = "https://example.com/page";
    const href = getTrackHref(entered, false);
    expect(href).toBe("/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=link-tracker");
    expect(href).not.toMatch(/example|page/);
  });

  it("opens the link editor with the URL when signed in", () => {
    expect(getTrackHref("https://example.com/page", true)).toBe(
      "/dashboard/link/new?url=https%3A%2F%2Fexample.com%2Fpage",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    const types = jsonLd.map((data) => data["@type"]);
    expect(types).toEqual(["BreadcrumbList", "FAQPage", "WebApplication"]);
    const questions = jsonLd[1]?.mainEntity?.map((entry) => entry.name);
    expect(questions).toContain("Can I use a tracked link in Facebook or TikTok ads?");
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });
});
