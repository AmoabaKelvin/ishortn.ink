import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { serializeVCard } from "@/lib/qr-generator/vcard";

import VCardQrCodeGeneratorPage, { metadata } from "./page";
import { SAMPLE_VCARD } from "./utils";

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
    <VCardQrCodeGeneratorPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as { "@type": string; mainEntity?: { name: string }[] },
);

describe("vCard QR code generator page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("Free vCard QR Code Generator (No Sign-up)");
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/vcard");
  });

  it("renders the sample preview with its density line and disabled downloads", () => {
    const length = serializeVCard(SAMPLE_VCARD).length;
    expect(main).toContain(`This code holds ${length.toLocaleString()} characters.`);
    expect(main).not.toContain("Print it at least 2.5 cm");
    for (const label of ["Download PNG", "Download SVG", "Download .vcf"]) {
      expect(main).toMatch(new RegExp(`<button[^>]*disabled=""[^>]*>.*?${label}</button>`));
    }
  });

  it("keeps the sample out of the sign-up link", () => {
    const href = /href="([^"]*sign-up\?utm_source=ishortn_site[^"]*)"/.exec(main)?.[1] ?? "";
    expect(href).toContain("utm_campaign=vcard-qr-generator");
    expect(href).not.toMatch(/Alex|Morgan|example\.com|4155550100/);
  });

  it("reads the Pro price from the plan constants", () => {
    expect(main).toContain("Contact card codes are on Pro ($8 a month) and Ultra.");
  });

  it("links to the other QR code types", () => {
    expect(main).toContain('href="/qr-code-generator"');
    expect(main).toContain('href="/whatsapp-link-generator"');
  });

  it("puts the visible FAQ into FAQPage JSON-LD", () => {
    const faq = jsonLd.find((data) => data["@type"] === "FAQPage");
    expect(faq?.mainEntity).toHaveLength(8);
    for (const entry of faq?.mainEntity ?? []) {
      expect(main).toContain(entry.name.replaceAll("'", "&#x27;"));
    }
    expect(jsonLd.map((data) => data["@type"])).toContain("BreadcrumbList");
  });
});
