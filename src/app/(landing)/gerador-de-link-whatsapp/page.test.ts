import { describe, expect, it } from "bun:test";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import nextConfig from "../../../../next.config.js";
import { metadata as enMetadata } from "../whatsapp-link-generator/page";
import { HeroLead, WHATSAPP_HELP_URL } from "./hero-lead";
import { metadata as ptMetadata } from "./page";

// Both language versions of the WhatsApp link generator list the same hreflang set (Google ignores
// alternates that aren't reciprocal), and each one's canonical is itself.
const languages = {
  en: "/whatsapp-link-generator",
  "pt-BR": "/gerador-de-link-whatsapp",
  "x-default": "/whatsapp-link-generator",
};

describe("WhatsApp link generator hreflang", () => {
  it("links the English page to the Portuguese one", () => {
    expect(enMetadata.alternates).toEqual({ canonical: "/whatsapp-link-generator", languages });
  });

  it("links the Portuguese page to the English one", () => {
    expect(ptMetadata.alternates).toEqual({ canonical: "/gerador-de-link-whatsapp", languages });
    expect(ptMetadata.openGraph).toMatchObject({
      url: "/gerador-de-link-whatsapp",
      locale: "pt_BR",
    });
  });
});

describe("WhatsApp link generator Content-Language", () => {
  it("sends pt-BR for the Portuguese page and id for the Indonesian one", async () => {
    const rules = await nextConfig.headers();
    const contentLanguage = rules.filter((rule: { headers: { key: string }[] }) =>
      rule.headers.some((h) => h.key === "Content-Language"),
    );
    expect(contentLanguage).toEqual([
      {
        source: "/gerador-de-link-whatsapp",
        headers: [{ key: "Content-Language", value: "pt-BR" }],
      },
      {
        source: "/pemendek-link",
        headers: [{ key: "Content-Language", value: "id" }],
      },
      {
        source: "/blog/cara-bikin-shortlink-domain-sendiri-affiliate-shopee",
        headers: [{ key: "Content-Language", value: "id" }],
      },
      {
        source: "/blog/cara-membuat-barcode-wa",
        headers: [{ key: "Content-Language", value: "id" }],
      },
      {
        source: "/blog/cara-menambahkan-link-di-bio-tiktok",
        headers: [{ key: "Content-Language", value: "id" }],
      },
    ]);
  });
});

describe("WhatsApp link generator hero lead", () => {
  const html = renderToStaticMarkup(createElement(HeroLead));

  it("defines the wa.me format and names iShortn", () => {
    expect(html).toContain("https://wa.me/55DDDNÚMERO");
    expect(html).toContain("iShortn");
  });

  it("cites the WhatsApp help centre and shows the review date in pt-BR", () => {
    expect(html).toContain(`href="${WHATSAPP_HELP_URL}"`);
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("Central de Ajuda do WhatsApp");
    expect(html).toContain("Revisado em");
    expect(html).toContain("4 de dezembro de 2026");
  });

  it('puts "grátis" in the page title', () => {
    expect(ptMetadata.title).toBe(
      "Gerador de link do WhatsApp grátis: mensagem, QR code e link curto",
    );
  });
});
