import { Paths } from "@/lib/constants/app";
import { serializeVCard, vcardPayloadSchema } from "@/lib/qr-generator/vcard";

import type { VCardPayload } from "@/lib/qr-generator/vcard";

export type VCardFields = Omit<VCardPayload, "type">;
export type VCardField = keyof VCardFields;

export const EMPTY_VCARD_FIELDS: VCardFields = {
  firstName: "",
  lastName: "",
  organization: "",
  jobTitle: "",
  phone: "",
  phone2: "",
  email: "",
  website: "",
  address: "",
  note: "",
};

// SAFETY: Object.keys of a VCardFields literal returns exactly its keys.
const FIELD_NAMES = Object.keys(EMPTY_VCARD_FIELDS) as VCardField[];

// Shown before any input so the preview isn't blank. Never downloaded or carried into sign-up.
export const SAMPLE_VCARD: VCardPayload = {
  ...EMPTY_VCARD_FIELDS,
  type: "vcard",
  firstName: "Alex",
  lastName: "Morgan",
  organization: "Morgan & Co.",
  phone: "+14155550100",
  email: "alex@example.com",
};

// Past this, a code printed small on a card gets hard to scan (same threshold as the WhatsApp tool).
export const DENSE_VCARD_LENGTH = 300;

export type VCardResult =
  | { kind: "sample"; card: VCardPayload; encoded: string }
  | { kind: "ok"; card: VCardPayload; encoded: string }
  | { kind: "invalid"; errors: Partial<Record<VCardField, string>> };

/**
 * What the preview encodes: the sample while every field is empty, else the visitor's card once
 * it passes the same schema as the dashboard's contact card codes (with its error messages).
 */
export const buildVCard = (fields: VCardFields): VCardResult => {
  if (Object.values(fields).every((value) => value.trim() === "")) {
    return { kind: "sample", card: SAMPLE_VCARD, encoded: serializeVCard(SAMPLE_VCARD) };
  }
  const parsed = vcardPayloadSchema.safeParse({ ...fields, type: "vcard" });
  if (parsed.success) {
    return { kind: "ok", card: parsed.data, encoded: serializeVCard(parsed.data) };
  }
  const fieldErrors = parsed.error.flatten().fieldErrors;
  const errors: Partial<Record<VCardField, string>> = {};
  for (const field of FIELD_NAMES) {
    const message = fieldErrors[field]?.[0];
    if (message) errors[field] = message;
  }
  return { kind: "invalid", errors };
};

const VCARD_TOOL_UTM = "utm_source=ishortn_site&utm_medium=landing&utm_campaign=vcard-qr-generator";

/**
 * The editable contact card CTA: the dashboard's QR form on the vCard type when signed in, else
 * sign-up with the tool's UTM params only. Nothing typed on the page goes into the link.
 */
export const getVCardSignupHref = (signedIn: boolean | null): string =>
  signedIn ? "/dashboard/qrcodes/create?type=vcard" : `${Paths.Signup}?${VCARD_TOOL_UTM}`;
