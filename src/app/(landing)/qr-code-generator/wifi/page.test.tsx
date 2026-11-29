import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import WifiQrCodeGeneratorPage, { metadata } from "./page";
import { PasswordField } from "./wifi-qr-generator";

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
    <WifiQrCodeGeneratorPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) =>
    JSON.parse(match[1] ?? "") as {
      "@type": string;
      mainEntity?: { name: string }[];
      itemListElement?: { name: string }[];
    },
);

describe("Wi-Fi QR code generator page", () => {
  it("has its own canonical and title", () => {
    expect(metadata.title).toBe("Free Wi-Fi QR Code Generator with Printable Sign");
    expect(metadata.alternates?.canonical).toBe("/qr-code-generator/wifi");
  });

  it("renders the sample with every download disabled", () => {
    expect(main).toContain("Sample code. Enter your network name and password");
    for (const label of [
      "Download PNG",
      "Download SVG",
      "Download sign \\(PDF\\)",
      "Download sign \\(PNG\\)",
    ]) {
      expect(main).toMatch(new RegExp(`<button[^>]*disabled=""[^>]*>.*?${label}</button>`));
    }
  });

  it("starts with empty fields, so the sample is never the visitor's input", () => {
    expect(main).toMatch(/<input[^>]*name="ssid"[^>]*value=""/);
    expect(main).toMatch(/<input[^>]*name="password"[^>]*value=""/);
    expect(main).toContain('value="Scan to join our Wi-Fi"');
  });

  it("keeps the sample out of the sign-up link", () => {
    const href = /href="([^"]*sign-up\?utm_source=ishortn_site[^"]*)"/.exec(main)?.[1] ?? "";
    expect(href).toContain("utm_campaign=wifi-qr-generator");
    expect(href).not.toMatch(/Cafe|coffee/);
  });

  it("links to the other QR code types", () => {
    expect(main).toContain('href="/qr-code-generator"');
    expect(main).toContain('href="/qr-code-generator/vcard"');
    expect(main).not.toContain('href="/qr-code-generator/wifi"');
  });

  it("puts the visible FAQ into FAQPage JSON-LD", () => {
    const faq = jsonLd.find((data) => data["@type"] === "FAQPage");
    expect(faq?.mainEntity).toHaveLength(8);
    for (const entry of faq?.mainEntity ?? []) {
      expect(main).toContain(entry.name.replaceAll("'", "&#x27;"));
    }
    const breadcrumb = jsonLd.find((data) => data["@type"] === "BreadcrumbList");
    expect(breadcrumb?.itemListElement?.map((item) => item.name)).toEqual([
      "Home",
      "QR Code Generator",
      "Wi-Fi QR Code Generator",
    ]);
    expect(jsonLd.map((data) => data["@type"])).toContain("WebApplication");
  });
});

describe("PasswordField", () => {
  const render = (security: "WPA" | "WEP" | "nopass") =>
    renderToStaticMarkup(<PasswordField id="pw" security={security} value="" onChange={noop} />);

  it("is hidden and disabled for an open network", () => {
    const html = render("nopass");
    expect(html).toMatch(/^<div hidden="">/);
    expect(html).toMatch(/<input[^>]*disabled=""/);
  });

  it("is a masked, enabled field with a labelled show/hide toggle otherwise", () => {
    for (const security of ["WPA", "WEP"] as const) {
      const html = render(security);
      expect(html).not.toContain('hidden=""');
      expect(html).not.toContain('disabled=""');
      expect(html).toMatch(/<input[^>]*type="password"/);
      expect(html).toContain('aria-label="Show password"');
    }
  });
});
