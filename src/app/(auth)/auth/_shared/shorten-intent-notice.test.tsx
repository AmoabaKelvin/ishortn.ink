import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { DEFAULT_PLATFORM_DOMAIN } from "@/lib/constants/domains";

import {
  PendingLinkCard,
  ShortenIntentHeading,
  ShortenIntentNotice,
} from "./shorten-intent-notice";

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();

describe("ShortenIntentHeading", () => {
  it("keeps the short-link copy for a link intent", () => {
    const html = text(renderToStaticMarkup(<ShortenIntentHeading target="link" />));
    expect(html).toBe("Get your short link Create a free account and we'll make it right away.");
  });

  it("uses QR copy for a QR intent", () => {
    const html = text(renderToStaticMarkup(<ShortenIntentHeading target="qr" />));
    expect(html).toBe(
      "Get your trackable QR code Create a free account and the QR code creator opens with your page filled in.",
    );
  });
});

describe("PendingLinkCard", () => {
  it("shows the short link's domain for a link intent", () => {
    const html = renderToStaticMarkup(
      <PendingLinkCard target="link" url="example.com/menu" showNote />,
    );
    expect(html).toContain('aria-label="Your link"');
    expect(text(html)).toStartWith("Your link example.com/menu Short link on");
    expect(html).toContain(`${DEFAULT_PLATFORM_DOMAIN}/…`);
    expect(text(html)).toContain("Free account required to create and track it.");
  });

  it("labels the page a QR code opens and omits the domain line for a QR intent", () => {
    const html = renderToStaticMarkup(
      <PendingLinkCard target="qr" url="example.com/menu" showNote />,
    );
    expect(html).toContain('aria-label="Your QR code opens"');
    expect(text(html)).toStartWith("Your QR code opens example.com/menu");
    expect(html).not.toContain("Short link on");
    expect(html).not.toContain(DEFAULT_PLATFORM_DOMAIN);
    expect(text(html)).toContain("Free account required to create and track it.");
  });
});

describe("ShortenIntentNotice", () => {
  it("picks the sign-in lead by target", () => {
    expect(
      text(renderToStaticMarkup(<ShortenIntentNotice target="link" url="example.com/menu" />)),
    ).toBe("Sign in to get your short link for example.com/menu");
    expect(
      text(renderToStaticMarkup(<ShortenIntentNotice target="qr" url="example.com/menu" />)),
    ).toBe("Sign in to make a trackable QR code for example.com/menu");
  });
});
