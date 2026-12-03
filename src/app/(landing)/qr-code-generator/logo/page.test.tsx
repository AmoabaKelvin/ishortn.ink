import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";

import { BULK_QR_MAX_ROWS } from "../bulk/utils";
import QrCodeGeneratorWithLogoPage, { metadata } from "./page";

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
    <QrCodeGeneratorWithLogoPage />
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

describe("QR code generator with logo page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("Free QR Code Generator with Logo (No Sign-Up)");
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/logo");
  });

  it("has the H1", () => {
    expect(main).toMatch(/<h1[^>]*>Free QR code generator with logo<\/h1>/);
  });

  it("puts the logo field first", () => {
    const logo = text.indexOf("1. Your logo (PNG or JPEG, up to 2 MB)");
    const url = text.indexOf("2. Website URL");
    expect(logo).toBeGreaterThan(-1);
    expect(url).toBeGreaterThan(logo);
    expect(main).toMatch(/<input[^>]*type="file"[^>]*accept="image\/png,image\/jpeg"/);
  });

  it("renders the plan numbers from the billing constants", () => {
    expect(text).toContain(`${FREE_QR_CODE_LIMIT} QR codes on the Free plan, each with your logo`);
    expect(text).toContain(`the Free plan's ${PLAN_CAPS.free.linksLimit} links a month`);
    expect(text).toContain(`Free includes ${FREE_QR_CODE_LIMIT} QR codes.`);
    expect(text).toContain(`a batch of up to ${BULK_QR_MAX_ROWS}.`);
  });

  it("sends signed-out visitors to sign-up with the page's campaign", () => {
    const params = ["utm_source=ishortn_site", "utm_medium=landing"];
    const href = `href="/auth/sign-up?${params.join("&amp;")}&amp;utm_campaign=qr-code-generator-logo"`;
    expect(main).toContain(href);
    expect(main).toContain(`${href}>Make a dynamic code with your logo, free<`);
    expect(main).not.toContain("utm_campaign=qr-code-generator&");
    expect(main).not.toContain('utm_campaign=qr-code-generator"');
  });

  it("links to the other QR code types", () => {
    expect(main).toContain('href="/qr-code-generator"');
    expect(main).toContain('href="/qr-code-generator/bulk"');
    expect(main).not.toContain('href="/qr-code-generator/logo"');
  });

  it("puts the visible FAQ into FAQPage JSON-LD", () => {
    const faq = jsonLd.find((data) => data["@type"] === "FAQPage");
    expect(faq?.mainEntity).toHaveLength(8);
    for (const entry of faq?.mainEntity ?? []) expect(text).toContain(entry.name);
    const breadcrumb = jsonLd.find((data) => data["@type"] === "BreadcrumbList");
    expect(breadcrumb?.itemListElement?.map((item) => item.name)).toEqual([
      "Home",
      "QR Code Generator",
      "QR Code Generator with Logo",
    ]);
    const app = jsonLd.find((data) => data["@type"] === "WebApplication");
    expect(app?.name).toBe("QR Code Generator with Logo");
    expect(app?.url).toBe("https://ishortn.ink/qr-code-generator/logo");
  });
});
