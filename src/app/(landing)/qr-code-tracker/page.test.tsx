import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import QrCodeTrackerPage, { metadata } from "./page";
import { getQrTrackHref } from "./utils";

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
    <QrCodeTrackerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "");

const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as { "@type": string; applicationCategory?: string },
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=qr-code-tracker";

describe("QR code tracker page", () => {
  it("has its own title and canonical", () => {
    expect(metadata.title).toBe("Free QR Code Tracker: See How Many People Scanned Your Code");
    expect(metadata.alternates?.canonical).toBe("/qr-code-tracker");
    expect(metadata.description).toBe(
      "Make a QR code that counts every scan by day, country, city and device. Free plan: 5 dynamic QR codes and 1,000 tracked scans a month, no card.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">Track scans on any QR code</h1>");
  });

  it("states the Free plan numbers from the plan constants", () => {
    expect(text).toContain(
      "The Free plan covers 5 dynamic QR codes and 1,000 tracked scans a month.",
    );
    expect(main).toMatch(
      /QR codes<\/th><td[^>]*>5 in total<\/td><td[^>]*>Unlimited<\/td><td[^>]*>Unlimited</,
    );
    expect(main).toMatch(
      /Tracked scans and clicks per month<\/th><td[^>]*>1,000<\/td><td[^>]*>10,000<\/td><td[^>]*>Unlimited</,
    );
    expect(main).toMatch(/Scan history in the dashboard<\/th><td[^>]*>Last 7 days</);
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
    expect(text).toContain("counts toward the Free plan&#x27;s 30 links a month.");
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getQrTrackHref("https://example.com/menu", false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=qr-code-tracker",
    );
    expect(href).not.toMatch(/example|menu/);
  });

  it("opens the QR code creator with the URL when signed in", () => {
    expect(getQrTrackHref("https://example.com/menu", true)).toBe(
      "/dashboard/qrcodes/create?url=https%3A%2F%2Fexample.com%2Fmenu",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    const types = jsonLd.map((data) => data["@type"]);
    expect(types).toEqual(["BreadcrumbList", "FAQPage", "WebApplication"]);
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });
});
