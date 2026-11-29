import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import BulkQrCodeGeneratorPage, { metadata } from "./page";
import { BULK_QR_MAX_ROWS } from "./utils";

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
    <BulkQrCodeGeneratorPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) =>
    JSON.parse(match[1] ?? "") as {
      "@type": string;
      name?: string;
      url?: string;
      mainEntity?: { name: string }[];
      itemListElement?: { name: string }[];
    },
);

describe("bulk QR code generator page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("Free Bulk QR Code Generator: CSV or List to ZIP");
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/bulk");
  });

  it("has the H1", () => {
    expect(main).toMatch(/<h1[^>]*>Free bulk QR code generator<\/h1>/);
  });

  it("renders the plan numbers from the billing constants", () => {
    const pro = PLAN_CAPS.pro;
    expect(text).toContain(`Up to ${BULK_QR_MAX_ROWS} codes per batch`);
    expect(text).toContain(`$${PLAN_PRICES_USD.pro} a month`);
    expect(text).toContain(`$${PLAN_PRICES_USD.ultra} a month`);
    expect(text).toContain(`${pro.bulkQrBatchLimit} per CSV import`);
    expect(text).toContain(`Yes, up to ${pro.domainLimit} domains`);
    expect(text).toContain(`which is ${pro.linksLimit?.toLocaleString("en-US")} new links on Pro`);
    expect(text).toContain(`up to ${FREE_QR_CODE_LIMIT} dynamic QR codes one at a time`);
    expect(PLAN_CAPS.ultra.bulkQrBatchLimit).toBeUndefined();
    expect(text).toContain("No limit");
  });

  it("starts with an empty list, the sample only as placeholder text", () => {
    expect(main).toMatch(
      /<textarea[^>]*name="list"[^>]*placeholder="https:\/\/example.com\/products\/1/,
    );
    expect(main).toMatch(/<textarea[^>]*><\/textarea>/);
    expect(main).toMatch(/<button[^>]*disabled=""[^>]*>.*?Download ZIP<\/button>/);
  });

  it("sends signed-out visitors to sign-up from the CTA", () => {
    const params = [
      "utm_source=ishortn_site",
      "utm_medium=landing",
      "utm_campaign=bulk-qr-generator",
      "utm_content=cta",
    ];
    expect(main).toContain(`href="/auth/sign-up?${params.join("&amp;")}"`);
    expect(main).toContain('href="/pricing"');
  });

  it("links to the other QR code types", () => {
    expect(main).toContain('href="/qr-code-generator"');
    expect(main).toContain('href="/qr-code-generator/wifi"');
    expect(main).not.toContain('href="/qr-code-generator/bulk"');
  });

  it("puts the visible FAQ into FAQPage JSON-LD", () => {
    const faq = jsonLd.find((data) => data["@type"] === "FAQPage");
    expect(faq?.mainEntity).toHaveLength(8);
    for (const entry of faq?.mainEntity ?? []) expect(text).toContain(entry.name);
    const breadcrumb = jsonLd.find((data) => data["@type"] === "BreadcrumbList");
    expect(breadcrumb?.itemListElement?.map((item) => item.name)).toEqual([
      "Home",
      "QR Code Generator",
      "Bulk QR Code Generator",
    ]);
    const app = jsonLd.find((data) => data["@type"] === "WebApplication");
    expect(app?.name).toBe("Bulk QR Code Generator");
    expect(app?.url).toBe("https://ishortn.ink/qr-code-generator/bulk");
  });
});
