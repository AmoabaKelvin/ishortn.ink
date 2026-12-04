import { Paths } from "@/lib/constants/app";
import { PDF_PRINTABLE_TEXT } from "@/lib/qr-generator/pdf";

import { MAX_URL_LENGTH, parseUrl } from "../_lib/parse-url";

import type { SignContent } from "../qr-code-generator/wifi/sign";

export type ReviewLinkError = "empty" | "too_long" | "maps" | "invalid";

export type ReviewLinkResult =
  | { ok: true; link: string }
  | { ok: false; error: ReviewLinkError; message: string };

export const REVIEW_LINK_MESSAGES = {
  empty: "Paste your Google review link or Place ID.",
  too_long: `That link is too long. Keep it under ${MAX_URL_LENGTH.toLocaleString("en-US")} characters.`,
  maps: "This looks like a Maps link, not a review link. Copy the review link from your Business Profile (steps below), or paste your Place ID.",
  invalid: "Paste a review link like https://g.page/r/.../review, or a Place ID.",
} satisfies Record<ReviewLinkError, string>;

// Place IDs and g.page review ids are URL-safe base64-like strings. Place IDs usually start "ChIJ".
const PLACE_ID = /^[A-Za-z0-9_-]{20,}$/;
const G_PAGE_PATH = /^\/r\/([A-Za-z0-9_-]+)(?:\/review)?\/?$/;
// Google hosts whose links we can't turn into a review link without guessing: Maps, Search and
// the maps.app.goo.gl / goo.gl share links.
const GOOGLE_HOST = /(?:^|\.)(?:google\.[a-z.]+|goo\.gl|g\.page|g\.co)$/;

const writeReviewUrl = (placeId: string) =>
  `https://search.google.com/local/writereview?placeid=${placeId}`;

const fail = (error: ReviewLinkError): ReviewLinkResult => ({
  ok: false,
  error,
  message: REVIEW_LINK_MESSAGES[error],
});

/**
 * The review link a QR code should open, from a Business Profile review link
 * (g.page/r/<id>/review), a write-review URL or a bare Place ID. Always https. Maps and other
 * Google links are refused rather than guessed at, since they open a map, not the review form.
 */
export const parseReviewLink = (input: string): ReviewLinkResult => {
  const trimmed = input.trim();
  if (!trimmed) return fail("empty");
  if (trimmed.length > MAX_URL_LENGTH) return fail("too_long");
  if (PLACE_ID.test(trimmed)) {
    const link = writeReviewUrl(trimmed);
    return link.length > MAX_URL_LENGTH ? fail("too_long") : { ok: true, link };
  }

  const parsed = parseUrl(trimmed);
  if (!parsed.ok) return fail("invalid");
  const url = new URL(parsed.url);
  const host = url.hostname.replace(/^www\./, "");

  if (host === "g.page") {
    const id = G_PAGE_PATH.exec(url.pathname)?.[1];
    if (id) return { ok: true, link: `https://g.page/r/${id}/review` };
  }
  if (host === "search.google.com" && url.pathname.replace(/\/$/, "") === "/local/writereview") {
    const placeId = url.searchParams.get("placeid");
    if (placeId && PLACE_ID.test(placeId)) return { ok: true, link: writeReviewUrl(placeId) };
  }
  return fail(GOOGLE_HOST.test(host) ? "maps" : "invalid");
};

// Sign copy. No stars, ratings or incentives: Google's policy forbids rewarding reviews.
export const SIGN_HEADING = "Enjoyed your visit?";
export const SIGN_SUBHEADING = "Scan to leave us a Google review";
export const SIGN_FOOTER = "Made with ishortn.ink";
export const BUSINESS_NAME_MAX_LENGTH = 40;
export const BUSINESS_NAME_ERROR =
  "Use letters, numbers and common punctuation only. The printed sign can't show emoji or non-Latin scripts.";

/** Whether the business name can go on the PDF sign; empty is fine (the line is left out). */
export const isPrintableBusinessName = (name: string): boolean => {
  const normalized = name.trim().normalize("NFC");
  return normalized.length <= BUSINESS_NAME_MAX_LENGTH && PDF_PRINTABLE_TEXT.test(normalized);
};

export const reviewSignContent = (link: string, businessName: string): SignContent => {
  const name = businessName.trim();
  return {
    encoded: link,
    heading: SIGN_HEADING,
    subheading: SIGN_SUBHEADING,
    lines: name ? [{ label: "", value: name }] : [],
    footer: SIGN_FOOTER,
  };
};

const UTM = "utm_source=ishortn&utm_medium=tool&utm_campaign=google-review-qr-code";

/**
 * Where "Track scans of this code" goes: the QR code creator with the review link filled in when
 * signed in, else sign-up with the tool's UTM params only. Signed out, the link rides in the
 * shorten-intent cookie set on click, so it never sits in an href that analytics records.
 */
export const getReviewTrackHref = (link: string | null, signedIn: boolean | null): string => {
  if (!signedIn) return `${Paths.Signup}?${UTM}`;
  return link
    ? `/dashboard/qrcodes/create?url=${encodeURIComponent(link)}`
    : "/dashboard/qrcodes/create";
};

export const CTA_SIGNUP_HREF = `${getReviewTrackHref(null, false)}&utm_content=cta`;
