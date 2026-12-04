import { describe, expect, it } from "bun:test";

import { MAX_URL_LENGTH } from "../_lib/parse-url";
import { canPrintPdf, layoutSign } from "../qr-code-generator/wifi/sign";
import {
  CTA_SIGNUP_HREF,
  getReviewTrackHref,
  isPrintableBusinessName,
  parseReviewLink,
  REVIEW_LINK_MESSAGES,
  reviewSignContent,
} from "./utils";

const PLACE_ID = "ChIJN1t_tDeuEmsRUsoyG83frY4";
const WRITE_REVIEW = `https://search.google.com/local/writereview?placeid=${PLACE_ID}`;
const G_PAGE = "https://g.page/r/CQ1a2b3c4d5e6f7gEBM/review";

const link = (input: string) => {
  const result = parseReviewLink(input);
  return result.ok ? result.link : result.error;
};

describe("parseReviewLink", () => {
  it("keeps a Business Profile review link", () => {
    expect(link(G_PAGE)).toBe(G_PAGE);
    expect(link(`${G_PAGE}/`)).toBe(G_PAGE);
  });

  it("appends /review to a g.page/r link without it", () => {
    expect(link("https://g.page/r/CQ1a2b3c4d5e6f7gEBM")).toBe(G_PAGE);
    expect(link("https://g.page/r/CQ1a2b3c4d5e6f7gEBM/")).toBe(G_PAGE);
  });

  it("keeps a write-review URL, dropping other parameters", () => {
    expect(link(WRITE_REVIEW)).toBe(WRITE_REVIEW);
    expect(link(`${WRITE_REVIEW}&hl=en`)).toBe(WRITE_REVIEW);
  });

  it("turns a bare Place ID into a write-review URL", () => {
    expect(link(PLACE_ID)).toBe(WRITE_REVIEW);
  });

  it("trims whitespace", () => {
    expect(link(`  ${PLACE_ID}\n`)).toBe(WRITE_REVIEW);
    expect(link(`\t${G_PAGE} `)).toBe(G_PAGE);
  });

  it("adds a missing https://", () => {
    expect(link("g.page/r/CQ1a2b3c4d5e6f7gEBM/review")).toBe(G_PAGE);
    expect(link(`search.google.com/local/writereview?placeid=${PLACE_ID}`)).toBe(WRITE_REVIEW);
  });

  it("upgrades http to https", () => {
    expect(link("http://g.page/r/CQ1a2b3c4d5e6f7gEBM/review")).toBe(G_PAGE);
    expect(link(`http://search.google.com/local/writereview?placeid=${PLACE_ID}`)).toBe(
      WRITE_REVIEW,
    );
  });

  it("refuses Maps links instead of guessing", () => {
    for (const maps of [
      "https://maps.app.goo.gl/AbCdEfGhIjKlMnOp9",
      "maps.app.goo.gl/AbCdEfGhIjKlMnOp9",
      "https://www.google.com/maps/place/Google+Sydney/@-33.86,151.19,17z",
      "https://goo.gl/maps/AbCdEf",
      "https://g.page/my-business",
      "https://search.google.com/local/writereview",
    ]) {
      expect(link(maps)).toBe("maps");
    }
    const result = parseReviewLink("https://maps.app.goo.gl/AbCdEfGhIjKlMnOp9");
    expect(result.ok ? "" : result.message).toBe(REVIEW_LINK_MESSAGES.maps);
  });

  it("refuses other input", () => {
    expect(link("")).toBe("empty");
    expect(link("   ")).toBe("empty");
    expect(link("ChIJshort")).toBe("invalid");
    expect(link("https://example.com/review")).toBe("invalid");
    expect(link("javascript:alert(1)")).toBe("invalid");
    expect(link(`${PLACE_ID}!`)).toBe("invalid");
  });

  it("refuses input over MAX_URL_LENGTH", () => {
    expect(link(`https://g.page/r/${"A".repeat(MAX_URL_LENGTH)}/review`)).toBe("too_long");
    expect(link(` ${"A".repeat(MAX_URL_LENGTH + 1)} `)).toBe("too_long");
    // A Place ID that fits but makes a write-review URL over the limit.
    expect(link("A".repeat(MAX_URL_LENGTH - 10))).toBe("too_long");
    expect(link("A".repeat(100))).toBe(
      `https://search.google.com/local/writereview?placeid=${"A".repeat(100)}`,
    );
  });
});

describe("reviewSignContent", () => {
  it("puts the ask above the code and the business name under it", () => {
    const content = reviewSignContent(WRITE_REVIEW, "  Cafe Lumen ");
    expect(content).toMatchObject({
      encoded: WRITE_REVIEW,
      heading: "Enjoyed your visit?",
      subheading: "Scan to leave us a Google review",
      lines: [{ label: "", value: "Cafe Lumen" }],
    });
    const layout = layoutSign(content);
    const texts = layout.lines.map((line) => line.parts.map((part) => part.text).join(""));
    expect(texts).toEqual([
      "Enjoyed your visit?",
      "Scan to leave us a Google review",
      "Cafe Lumen",
      "Made with ishortn.ink",
    ]);
    expect(canPrintPdf(content)).toBe(true);
  });

  it("leaves the name line out when there is no name", () => {
    expect(reviewSignContent(WRITE_REVIEW, " ").lines).toEqual([]);
  });

  it("never mentions stars or rewards", () => {
    const content = reviewSignContent(WRITE_REVIEW, "");
    const text = [content.heading, content.subheading, content.footer].join(" ");
    expect(text).not.toMatch(/star|★|discount|free|reward|win/i);
  });
});

describe("isPrintableBusinessName", () => {
  it("accepts Latin-1 names up to 40 characters", () => {
    expect(isPrintableBusinessName("")).toBe(true);
    expect(isPrintableBusinessName("Café & Bar (Downtown)")).toBe(true);
    expect(isPrintableBusinessName("x".repeat(40))).toBe(true);
    expect(isPrintableBusinessName("x".repeat(41))).toBe(false);
  });

  it("refuses text the PDF fonts can't print", () => {
    expect(isPrintableBusinessName("咖啡店")).toBe(false);
    expect(isPrintableBusinessName("Cafe ☕")).toBe(false);
  });
});

describe("getReviewTrackHref", () => {
  it("sends signed-out visitors to sign-up with UTM params only", () => {
    const href = getReviewTrackHref(WRITE_REVIEW, false);
    expect(href).toBe(
      "/auth/sign-up?utm_source=ishortn&utm_medium=tool&utm_campaign=google-review-qr-code",
    );
    expect(href).not.toMatch(/placeid|ChIJ|google\.com/);
    expect(getReviewTrackHref(WRITE_REVIEW, null)).toBe(href);
    expect(CTA_SIGNUP_HREF).toBe(`${href}&utm_content=cta`);
  });

  it("opens the QR code creator with the review link when signed in", () => {
    expect(getReviewTrackHref(WRITE_REVIEW, true)).toBe(
      `/dashboard/qrcodes/create?url=${encodeURIComponent(WRITE_REVIEW)}`,
    );
    expect(getReviewTrackHref(null, true)).toBe("/dashboard/qrcodes/create");
  });
});
