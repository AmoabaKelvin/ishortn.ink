import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

import BulkQrCodeGeneratorPage, { metadata } from "./page";
import { BULK_QR_MAX_FILE_BYTES, BULK_QR_MAX_ROWS, BULK_QR_PNG_SIZE, parseCsvFile } from "./utils";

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
      dateModified?: string;
      mainEntity?: { name: string }[];
      itemListElement?: { name: string }[];
    },
);

describe("bulk QR code generator page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("Free Bulk QR Code Generator: CSV to ZIP, No Sign-Up");
    expect(metadata.description).toStartWith("iShortn's free bulk QR code generator turns a CSV");
    expect(metadata.description).toContain(`up to ${BULK_QR_MAX_ROWS} static QR codes`);
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/bulk");
  });

  it("has the H1", () => {
    expect(main).toMatch(/<h1[^>]*>Free bulk QR code generator<\/h1>/);
  });

  it("opens with an answer-first lead and the updated date", () => {
    expect(text).toContain("iShortn's bulk QR code generator is free and needs no account.");
    expect(text).toContain(`up to ${BULK_QR_MAX_ROWS} links`);
    expect(text).toContain(`a ${BULK_QR_PNG_SIZE} px PNG and an SVG for every row`);
    expect(main).toMatch(
      /Updated <time dateTime="\d{4}-\d{2}-\d{2}">\d{1,2} [A-Z][a-z]+ \d{4}<\/time>/,
    );
  });

  it("shows the CSV format with an example file", () => {
    expect(text).toContain("What the CSV file should look like");
    expect(main).toContain("<pre");
    expect(text).toContain(
      [
        "url,name",
        "https://example.com/menu,table-01",
        "https://example.com/menu?table=2,table-02",
        "https://example.com/products/1042,SKU-1042",
      ].join("\n"),
    );
    expect(text).toContain(`Up to ${BULK_QR_MAX_FILE_BYTES / 1024 / 1024} MB`);
  });

  it("renders the plan numbers from the billing constants", () => {
    const pro = PLAN_CAPS.pro;
    expect(text).toContain(`up to ${BULK_QR_MAX_ROWS} per batch`);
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
    expect(faq?.mainEntity).toHaveLength(10);
    const questions = faq?.mainEntity?.map((entry) => entry.name);
    expect(questions).toContain("Do the codes have a watermark or a scan limit?");
    expect(questions).toContain("What columns does the CSV need?");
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
    expect(app?.dateModified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(main).toContain(`dateTime="${app?.dateModified}"`);
  });

  it("documents a CSV example the generator reads as shown", () => {
    const example = main.match(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/)?.[1] ?? "";
    const batch = parseCsvFile(example);
    expect(batch.skipped).toEqual([]);
    expect(batch.codes.map((code) => code.name)).toEqual(["table-01", "table-02", "SKU-1042"]);
    expect(batch.codes[1]?.content).toBe("https://example.com/menu?table=2");
  });
});
