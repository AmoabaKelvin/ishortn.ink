import { describe, expect, it } from "bun:test";

import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { renderToStaticMarkup } from "react-dom/server";

import GoogleDriveLinkShortenerPage, { metadata } from "./page";
import { getGoogleDriveShortenHref } from "./utils";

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
    <GoogleDriveLinkShortenerPage />
  </AppRouterContext.Provider>,
);
const main = html.slice(html.indexOf("<main"), html.indexOf("<footer"));
const text = main.replace(/<[^>]+>/g, "").replaceAll("&#x27;", "'");

type JsonLdData = {
  "@type": string;
  name?: string;
  applicationCategory?: string;
  mainEntity?: { acceptedAnswer: { text: string } }[];
};
const jsonLd = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/g)].map(
  // SAFETY: the page writes these scripts from structured-data objects.
  (match) => JSON.parse(match[1] ?? "") as JsonLdData,
);

const SIGNUP =
  "/auth/sign-up?utm_source=ishortn&amp;utm_medium=tool&amp;utm_campaign=google-drive-link-shortener";

describe("Google Drive link shortener page", () => {
  it("has its own title, description and canonical", () => {
    expect(metadata.title).toBe("Free Google Drive Link Shortener for Files and Docs");
    expect(metadata.alternates?.canonical).toBe("/google-drive-link-shortener");
    expect(metadata.description).toBe(
      "Turn a long Google Drive, Docs, Sheets or Slides link into a short one you can read out, print or put in a QR code. See every click, and swap the file without changing the link.",
    );
  });

  it("renders the H1", () => {
    expect(main).toContain(">Google Drive link shortener</h1>");
  });

  it("states plan numbers from the plan constants", () => {
    expect(text).toContain("The Free plan covers 30 new links and 1,000 tracked clicks a month.");
    expect(text).toContain("The Free plan includes 5 QR codes.");
    expect(main).toMatch(/QR codes<\/th><td[^>]*>5<\/td>/);
    expect(main).toMatch(/Password on a link<\/th><td[^>]*>No<\/td><td[^>]*>Yes</);
    expect(main).toMatch(
      /Price<\/th><td[^>]*>\$0<\/td><td[^>]*>\$8 a month<\/td><td[^>]*>\$15 a month</,
    );
  });

  it("cites Google Drive Help on sharing", () => {
    expect(main).toContain('href="https://support.google.com/drive/answer/2494822"');
  });

  it("sends signed-out visitors to sign-up without the entered URL", () => {
    expect(main).toContain(`href="${SIGNUP}"`);
    expect(main).toContain(`href="${SIGNUP}&amp;utm_content=cta"`);

    const href = getGoogleDriveShortenHref(
      "https://drive.google.com/file/d/example/view?usp=sharing",
      false,
    );
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=google-drive-link-shortener",
    );
    expect(href).not.toMatch(/drive\.google|example/);
  });

  it("opens the link editor with the URL when signed in", () => {
    expect(getGoogleDriveShortenHref("https://drive.google.com/file/d/example/view", true)).toBe(
      "/dashboard/link/new?url=https%3A%2F%2Fdrive.google.com%2Ffile%2Fd%2Fexample%2Fview",
    );
  });

  it("publishes breadcrumb, FAQ and web application JSON-LD", () => {
    expect(jsonLd.map((data) => data["@type"])).toEqual([
      "BreadcrumbList",
      "FAQPage",
      "WebApplication",
    ]);
    expect(jsonLd[1]?.mainEntity).toHaveLength(7);
    expect(jsonLd[1]?.mainEntity?.[6]?.acceptedAnswer.text).toContain(
      "30 new short links, 1,000 tracked clicks and 5 QR codes",
    );
    expect(jsonLd[2]?.name).toBe("iShortn Google Drive Link Shortener");
    expect(jsonLd[2]?.applicationCategory).toBe("BusinessApplication");
  });
});
