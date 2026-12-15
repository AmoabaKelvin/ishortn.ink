import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { REPO_PATH, REPO_URL } from "@/lib/constants/app";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import { HeroPlanFacts } from "./_components/hero";
import { homeDescription, homePlanFacts } from "./_lib/home-plan-facts";
import { metadata } from "./page";

const text = (html: string) =>
  html
    .replace(/<!-- -->/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&");

const fmt = (n: number) => n.toLocaleString("en-US");

describe("homepage plan facts", () => {
  it("states the free plan, Pro price and repository in the hero paragraph", () => {
    const html = renderToStaticMarkup(<HeroPlanFacts />);
    expect(text(html)).toContain(
      `Free plan: ${fmt(PLAN_CAPS.free.linksLimit ?? 0)} links and ${fmt(PLAN_CAPS.free.eventsLimit ?? 0)} tracked clicks a month, ${FREE_QR_CODE_LIMIT} dynamic QR codes that never expire, and a link-in-bio page. Pro is $${PLAN_PRICES_USD.pro} a month and adds custom domains. Open source (MIT): ${REPO_PATH}.`,
    );
    expect(html).toContain(`href="${REPO_URL}"`);
  });

  it("follows the constants it is given", () => {
    const facts = { linksLimit: 45, eventsLimit: 25000, qrCodeLimit: 7, proPrice: 9.5 };
    const hero = text(renderToStaticMarkup(<HeroPlanFacts facts={facts} />));
    expect(hero).toContain("Free plan: 45 links and 25,000 tracked clicks a month, 7 dynamic QR");
    expect(hero).toContain("Pro is $9.50 a month");

    const description = homeDescription(facts);
    expect(description).toContain("45 links and 25,000 tracked clicks a month, 7 dynamic QR");
    expect(description).toContain("Pro is $9.50/month");
  });

  it("uses one description of 160 characters or fewer for search and social", () => {
    const description = homeDescription(homePlanFacts);
    expect(description).toContain(`${fmt(PLAN_CAPS.free.linksLimit ?? 0)} links`);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(metadata.description).toBe(description);
    expect(metadata.openGraph?.description).toBe(description);
    expect(metadata.twitter?.description).toBe(description);
  });
});
