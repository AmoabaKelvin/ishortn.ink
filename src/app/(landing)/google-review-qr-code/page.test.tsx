import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import GoogleReviewQrCodePage, { metadata, revalidate } from "./page";
import { getReviewTrackHref } from "./utils";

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
    <GoogleReviewQrCodePage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) =>
    JSON.parse(match[1] ?? "") as {
      "@type": string;
      applicationCategory?: string;
      offers?: { price: string };
      mainEntity?: { name: string }[];
    },
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=google-review-qr-code";
const REVIEW_LINK =
  "https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4";

describe("Google review QR code page", () => {
  it("has its own title, description and canonical", () => {
    expect(metadata.title).toBe("Free Google Review QR Code and Link Generator (No Sign-Up)");
    expect(metadata.alternates?.canonical).toBe("/google-review-qr-code");
    expect(metadata.description).toBe(
      "Paste your Google review link or Place ID. Get a QR code (PNG or SVG) and a printable counter sign, free and without an account. Count scans with a free iShortn account: 5 dynamic QR codes, 1,000 tracked scans a month.",
    );
    expect(revalidate).toBe(3600);
  });

  it("renders the H1 and the lead as one text node", () => {
    expect(main).toContain(">Google review QR code and link generator</h1>");
    expect(main).toContain(
      ">iShortn&#x27;s free Google review QR code generator turns your review link or Place ID into a QR code and a printable counter sign. No account needed. To see how many customers scan it, make it a dynamic code on iShortn&#x27;s Free plan: 5 dynamic QR codes and 1,000 tracked scans a month, no card.</p>",
    );
  });

  it("states the Free plan numbers from the plan constants", () => {
    expect(text).toContain(
      "The Free plan includes 5 dynamic QR codes and 1,000 tracked scans a month. See pricing for more.",
    );
    expect(text).toContain("Free plan: 5 dynamic QR codes, 1,000 tracked scans a month, no card.");
  });

  it("renders the tool, the link steps anchor and the FAQ in the HTML", () => {
    expect(main).toContain("Your Google review link or Place ID");
    expect(main).toContain('id="how-to-get-your-link"');
    expect(main).toContain('href="https://support.google.com/business/answer/16816815"');
    expect(text).toContain("Can I offer a discount for a review?");
    expect(main).toContain('href="/docs/short-links#your-links-stay-yours"');
  });

  it("sends signed-out visitors to sign-up without the entered link", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=comparison"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getReviewTrackHref(REVIEW_LINK, false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=google-review-qr-code",
    );
    expect(href).not.toMatch(/placeid|ChIJ|search\.google/);
  });

  it("opens the QR code creator with the review link when signed in", () => {
    expect(getReviewTrackHref(REVIEW_LINK, true)).toBe(
      "/dashboard/qrcodes/create?url=https%3A%2F%2Fsearch.google.com%2Flocal%2Fwritereview%3Fplaceid%3DChIJN1t_tDeuEmsRUsoyG83frY4",
    );
  });

  it("publishes breadcrumb, FAQ and free web application JSON-LD", () => {
    const types = jsonLd.map((data) => data["@type"]);
    expect(types).toEqual(["BreadcrumbList", "FAQPage", "WebApplication"]);
    expect(jsonLd[1]?.mainEntity).toHaveLength(7);
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
    expect(jsonLd[2]?.offers?.price).toBe("0");
  });
});
