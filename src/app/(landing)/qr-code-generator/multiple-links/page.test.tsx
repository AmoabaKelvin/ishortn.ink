import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import { SAMPLE_PAGE } from "./draft";
import MultipleLinksQrCodePage, { metadata } from "./page";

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
    <MultipleLinksQrCodePage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const decode = (value: string) => value.replaceAll("&amp;", "&");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) =>
    JSON.parse(match[1] ?? "") as {
      "@type": string;
      mainEntity?: { name: string }[];
      itemListElement?: { name: string }[];
    },
);

describe("QR code for multiple links page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("QR Code for Multiple Links: One Code, a Page of Links");
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/multiple-links");
  });

  it("names the product, the free link buttons and no expiry in the description", () => {
    const freeButtons = PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 0;
    expect(metadata.description).toContain("iShortn");
    expect(metadata.description).toContain(`${freeButtons} link buttons`);
    expect(metadata.description).toContain("no expiry");
    expect(metadata.openGraph?.description).toBe(metadata.description);
  });

  it("states the free limit and the account requirement in the lead", () => {
    const freeButtons = PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 0;
    const lead = /<\/h1>\s*<p[^>]*>(.*?)<\/p>/s.exec(main)?.[1] ?? "";
    expect(lead).toContain(`up to ${freeButtons} link buttons`);
    expect(lead).toContain("It takes a free account.");
  });

  it("renders the H1", () => {
    expect(main).toMatch(/<h1[^>]*>One QR code for all your links<\/h1>/);
  });

  it("renders the plan numbers from the plan constants", () => {
    const freeButtons = PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 0;
    expect(main).toContain(`The free page holds ${freeButtons} link buttons plus social icons`);
    expect(main).toContain(`up to ${freeButtons} link buttons`);
    expect(main).toContain(`includes ${FREE_QR_CODE_LIMIT} of these dynamic codes`);
    expect(main).toContain(`Pro includes ${PLAN_CAPS.pro.domainLimit ?? 0} custom domains`);
    expect(main).toContain(`$${PLAN_PRICES_USD.pro} a month`);
    expect(main).toContain(`$${PLAN_PRICES_USD.ultra} a month`);
    const bioPagesRow = /<th scope="row"[^>]*>Bio pages<\/th>(.*?)<\/tr>/.exec(main)?.[1] ?? "";
    expect(bioPagesRow).toContain(`>${PLAN_CAPS.free.bioPageLimit}<`);
    expect(bioPagesRow).toContain(`>${PLAN_CAPS.pro.bioPageLimit}<`);
  });

  it("sends signed-out visitors to sign-up and back to Bio Pages, with no link text", () => {
    const button = /<a([^>]*)>Create my page and QR code, free/.exec(main)?.[1] ?? "";
    const href = decode(/href="([^"]*)"/.exec(button)?.[1] ?? "");
    expect(href).toBe(
      "/auth/sign-up?next=%2Fdashboard%2Fbio-pages&utm_source=ishortn_site&utm_medium=landing&utm_campaign=multi-link-qr",
    );
    // Disabled until a row is valid; the sample is never the visitor's input.
    expect(button).toContain('aria-disabled="true"');
    for (const text of [SAMPLE_PAGE.title, ...SAMPLE_PAGE.labels]) {
      expect(href).not.toContain(encodeURIComponent(text));
      expect(href).not.toContain(text);
    }
  });

  it("starts with two empty link rows and the sample in the preview", () => {
    expect(main.match(/<input[^>]*name="link-\d-url"[^>]*value=""/g)).toHaveLength(2);
    expect(main).toContain(SAMPLE_PAGE.labels[0]);
    expect(main).toContain("It opens ishortn.ink/p/your-name.");
  });

  it("puts the visible FAQ into FAQPage JSON-LD", () => {
    const faq = jsonLd.find((data) => data["@type"] === "FAQPage");
    expect(faq?.mainEntity).toHaveLength(9);
    const questions = faq?.mainEntity?.map((entry) => entry.name);
    expect(questions).toContain("Do I need an account?");
    expect(questions).toContain("Does the QR code expire?");
    for (const entry of faq?.mainEntity ?? []) {
      expect(main).toContain(entry.name.replaceAll("'", "&#x27;"));
    }
    const breadcrumb = jsonLd.find((data) => data["@type"] === "BreadcrumbList");
    expect(breadcrumb?.itemListElement?.map((item) => item.name)).toEqual([
      "Home",
      "QR Code Generator",
      "QR Code for Multiple Links",
    ]);
    expect(jsonLd.map((data) => data["@type"])).toContain("WebApplication");
  });

  it("links to the other QR code types, not itself", () => {
    expect(main).toContain('href="/qr-code-generator/wifi"');
    expect(main).not.toContain('href="/qr-code-generator/multiple-links"');
    expect(main).toContain('href="/qr-code-generator"');
  });
});
