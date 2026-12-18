import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import { isPostLive } from "@/lib/blog";

import PemendekLinkPage, { metadata, revalidate } from "./page";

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
    <PemendekLinkPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
const text = main.replace(/<[^>]+>/g, "");

type JsonLdData = {
  "@type": string;
  mainEntity?: { name: string; acceptedAnswer: { text: string } }[];
};
const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as JsonLdData,
);

describe("Indonesian link shortener page", () => {
  it("declares Indonesian and keeps the shared header and footer in English", () => {
    expect(html.startsWith('<div lang="id">')).toBe(true);
    expect(html.match(/<div lang="en" class="contents">/g)).toHaveLength(2);
  });

  it("has Indonesian metadata and a self canonical", () => {
    expect(metadata.title).toBe("Pemendek link dengan domain toko sendiri, gratis untuk mulai");
    expect(metadata.description).toContain("domain toko Anda sendiri");
    expect(metadata.alternates).toEqual({
      canonical: "/pemendek-link",
      languages: { id: "/pemendek-link" },
    });
    expect(metadata.openGraph).toMatchObject({ url: "/pemendek-link", locale: "id_ID" });
  });

  it("states the Pro price from the plan prices with a rupiah guide", () => {
    expect(main).toContain(">Pemendek link dengan domain toko sendiri</h1>");
    expect(text).toContain("Pro mulai $8/bulan (sekitar Rp133 ribu)");
  });

  it("uses the Free plan limits from the plan constants", () => {
    expect(text).toContain("1 bio page dengan 3 blok link");
    expect(text).toContain("5 QR code dinamis");
  });

  it("sends the sign-up and pricing links with the page's source", () => {
    expect(main).toContain('href="/auth/sign-up?source=id_pemendek_link"');
    expect(main).toContain('href="/pricing?source=id_pemendek_link"');
  });

  it("says links are plain redirects and lists the payment methods", () => {
    expect(text).toContain("pengalihan (redirect) biasa");
    expect(text).toContain("QRIS dan dompet digital lokal belum tersedia");
    expect(text).not.toMatch(/judi|gambling|negara/i);
  });

  it("links to the Shopee affiliate guide with Indonesian anchor text", () => {
    expect(main).toContain('href="/blog/cara-bikin-shortlink-domain-sendiri-affiliate-shopee"');
    expect(text).toContain("Cara bikin shortlink dengan domain sendiri untuk affiliate Shopee");
  });

  it("links to the WhatsApp barcode guide only once the post is live", () => {
    // The page reads the real clock, so the expectation follows the post's live state.
    const link = 'href="/blog/cara-membuat-barcode-wa"';
    if (isPostLive("cara-membuat-barcode-wa")) {
      expect(main).toContain(link);
      expect(text).toContain("Cara membuat barcode WA untuk jualan");
    } else {
      expect(main).not.toContain(link);
    }
    expect(isPostLive("cara-membuat-barcode-wa", new Date("2026-12-20T23:59:59Z"))).toBe(false);
    expect(isPostLive("cara-membuat-barcode-wa", new Date("2026-12-21T00:00:00Z"))).toBe(true);
    expect(revalidate).toBe(3600);
  });

  it("links to the TikTok bio guide only once that post is live", () => {
    const live = isPostLive("cara-menambahkan-link-di-bio-tiktok");
    expect(main.includes('href="/blog/cara-menambahkan-link-di-bio-tiktok"')).toBe(live);
    expect(text.includes("Cara menambahkan link di bio TikTok")).toBe(live);
  });

  it("publishes FAQ JSON-LD matching the questions on the page", () => {
    expect(jsonLd.map((data) => data["@type"])).toEqual(["BreadcrumbList", "FAQPage"]);
    const questions = jsonLd[1]?.mainEntity ?? [];
    expect(questions).toHaveLength(6);
    for (const question of questions) {
      expect(text).toContain(question.name);
    }
  });
});
