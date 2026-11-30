import { describe, expect, it } from "bun:test";

import { QRCodeSVG } from "qrcode.react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { serializeVCard } from "@/lib/qr-generator/vcard";

import {
  buildVCard,
  DENSE_VCARD_LENGTH,
  EMPTY_VCARD_FIELDS,
  getVCardSignupHref,
  SAMPLE_VCARD,
} from "./utils";

const filled = {
  ...EMPTY_VCARD_FIELDS,
  firstName: "Ama",
  lastName: "Mensah",
  organization: "Mensah, Owusu & Co.",
  phone: "+233 20 123 4567",
  email: "ama@example.com",
  website: "example.com",
};

describe("buildVCard", () => {
  it("shows the sample while every field is empty", () => {
    const result = buildVCard(EMPTY_VCARD_FIELDS);
    expect(result.kind).toBe("sample");
    if (result.kind !== "sample") return;
    expect(result.encoded).toBe(serializeVCard(SAMPLE_VCARD));
    expect(result.encoded).toContain("FN:Alex Morgan");
    expect(result.encoded).toContain("ORG:Morgan & Co.");
  });

  it("treats whitespace-only fields as empty", () => {
    expect(buildVCard({ ...EMPTY_VCARD_FIELDS, note: "  " }).kind).toBe("sample");
  });

  it("encodes exactly serializeVCard of the parsed card, with none of the sample", () => {
    const result = buildVCard(filled);
    expect(result.kind).toBe("ok");
    if (result.kind !== "ok") return;
    expect(result.encoded).toBe(serializeVCard(result.card));
    expect(result.card.website).toBe("https://example.com");
    expect(result.encoded).toContain("ORG:Mensah\\, Owusu & Co.");
    expect(result.encoded).not.toContain("Alex");
    expect(result.encoded).not.toContain("+14155550100");
  });

  it("returns the schema's own messages for invalid fields", () => {
    const result = buildVCard({ ...EMPTY_VCARD_FIELDS, lastName: "Mensah", email: "ama@" });
    expect(result).toEqual({
      kind: "invalid",
      errors: {
        firstName: "Enter a first name or an organisation",
        email: "Enter a valid email address",
      },
    });
  });

  it("applies the schema's length limits", () => {
    const result = buildVCard({ ...filled, firstName: "a".repeat(101) });
    expect(result.kind === "invalid" && result.errors.firstName).toBe(
      "First name must be 100 characters or fewer",
    );
  });
});

describe("getVCardSignupHref", () => {
  it("sends signed-out visitors to sign-up with the tool's UTM params and nothing typed", () => {
    expect(getVCardSignupHref(false)).toBe(
      "/auth/sign-up?utm_source=ishortn_site&utm_medium=landing&utm_campaign=vcard-qr-generator",
    );
    expect(getVCardSignupHref(null)).toBe(getVCardSignupHref(false));
  });

  it("sends signed-in visitors to the contact card form", () => {
    expect(getVCardSignupHref(true)).toBe("/dashboard/qrcodes/create?type=vcard");
  });
});

describe("density hint", () => {
  it("is needed once a card passes 300 characters", () => {
    const long = buildVCard({ ...filled, address: "12 High Street, ".repeat(10) });
    expect(long.kind === "ok" && long.encoded.length > DENSE_VCARD_LENGTH).toBe(true);
    const short = buildVCard({ ...EMPTY_VCARD_FIELDS, firstName: "Ama" });
    expect(short.kind === "ok" && short.encoded.length > DENSE_VCARD_LENGTH).toBe(false);
  });

  it("encodes a long card into a scannable SVG", () => {
    const long = buildVCard({ ...filled, note: "Available weekdays. ".repeat(20) });
    if (long.kind !== "ok") throw new Error("expected a valid card");
    const svg = renderToStaticMarkup(
      createElement(QRCodeSVG, {
        value: long.encoded,
        size: 1024,
        level: "M",
        includeMargin: true,
      }),
    );
    expect(svg).toStartWith("<svg");
  });
});
