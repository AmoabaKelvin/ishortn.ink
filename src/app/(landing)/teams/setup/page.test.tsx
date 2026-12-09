import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import TeamSetupPage, { metadata } from "./page";
import { TEAM_SETUP_MAILTO } from "./utils";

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
    <TeamSetupPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'");
const hrefs = [...main.matchAll(/href="([^"]+)"/g)].map((m) =>
  (m[1] ?? "").replaceAll("&amp;", "&"),
);

type JsonLdData = { "@type": string; mainEntity?: unknown[] };
const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as JsonLdData,
);

/** The query of the dashboard pricing URL a plan sign-up link continues to. */
const signupParams = (href: string) => {
  const next = new URL(href, "https://ishortn.ink").searchParams.get("next") ?? "";
  return new URL(next, "https://ishortn.ink").searchParams;
};

describe("team setup page", () => {
  it("has its own title, description and canonical", () => {
    expect(metadata.title).toBe("Team setup: we move your links and set up iShortn for you");
    expect(metadata.alternates?.canonical).toBe("/teams/setup");
    expect(metadata.description).toBe(
      `Send us your Bitly export, spreadsheet or Linktree. We connect your domain, import your links, make your QR codes and set up your team. Pro $${PLAN_PRICES_USD.pro}, Ultra $${PLAN_PRICES_USD.ultra} a month.`,
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">We&#x27;ll set up iShortn for your team</h1>");
  });

  it("sends every email button to the pre-filled setup email", () => {
    const mailto = hrefs.filter((href) => href.startsWith("mailto:"));
    expect(mailto).toEqual([TEAM_SETUP_MAILTO, TEAM_SETUP_MAILTO, TEAM_SETUP_MAILTO]);
    expect(TEAM_SETUP_MAILTO).toStartWith(
      "mailto:kelvin@mail.ishortn.ink?subject=Team%20setup&body=Organisation%3A%0AWebsite%3A%0A",
    );
  });

  it("tags the plan buttons with the team-setup campaign", () => {
    const signups = hrefs.filter((href) => href.startsWith("/auth/sign-up")).map(signupParams);
    expect(signups.map((params) => [params.get("plan"), params.get("utm_content")])).toEqual([
      ["pro", "plans-pro"],
      ["ultra", "plans-ultra"],
    ]);
    for (const params of signups) {
      expect(params.get("interval")).toBe("monthly");
      expect(params.get("utm_source")).toBe("ishortn");
      expect(params.get("utm_medium")).toBe("landing");
      expect(params.get("utm_campaign")).toBe("team-setup");
    }
  });

  it("links to other pages without UTM tags", () => {
    const internal = hrefs.filter((href) => href.startsWith("/") && !href.startsWith("/auth/"));
    expect(internal.length).toBeGreaterThan(0);
    for (const href of internal) expect(href).not.toContain("utm_");
  });

  it("states list prices from the billing constants", () => {
    const { pro, ultra } = PLAN_PRICES_USD;
    const annual = PLAN_PRICES_ANNUAL_USD;
    expect(text).toContain(
      `Pro is $${pro} a month and Ultra is $${ultra} a month, or $${annual.pro} and $${annual.ultra} a year.`,
    );
    expect(text).toContain(`Pro: $${pro} a month, or $${annual.pro} a year`);
    expect(text).toContain(`Ultra: $${ultra} a month, or $${annual.ultra} a year`);
  });

  it("states limits from the plan constants", () => {
    expect(text).toContain("1,000 new links and 10,000 tracked clicks a month");
    expect(text).toContain("A one-time allowance of 5,000 links imported onto your own domains");
    expect(text).toContain("one-time allowance of 5,000 imported links");
  });

  it("publishes breadcrumb and FAQ JSON-LD", () => {
    expect(jsonLd.map((data) => data["@type"])).toEqual(["BreadcrumbList", "FAQPage"]);
    expect(jsonLd[1]?.mainEntity).toHaveLength(6);
  });
});
