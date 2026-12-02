import { z } from "zod";

import { PLAN_CAPS } from "@/lib/billing/plans";

import { parseUrl } from "../../_lib/parse-url";

// The multi-link builder hands its page to the dashboard through localStorage, so the labels and
// URLs never travel in an href or query string (analytics record both).
export const DRAFT_STORAGE_KEY = "ishortn:multi-link-draft";
export const DRAFT_MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const TITLE_MAX_LENGTH = 60;
export const LABEL_MAX_LENGTH = 40;
// The free page's link-block cap; the fallback only bounds the builder should Free ever lift it.
export const MAX_DRAFT_LINKS = PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 10;

export const INVALID_LINK_URL_MESSAGE = "Enter a full web address, like https://example.com/page.";
export const MISSING_LABEL_MESSAGE = "Add a label for this button.";

export type DraftLink = { label: string; url: string };
export type MultiLinkDraft = { v: 1; title: string; links: DraftLink[]; savedAt: number };

/** Shown greyed out in the preview while every field is empty; never saved. */
export const SAMPLE_PAGE = {
  title: "Rosa's Bakery",
  labels: ["Order online", "See the menu", "Leave us a review"],
};

export type RowErrors = { label?: string; url?: string };

export type RowResult =
  | { kind: "empty" }
  | { kind: "ok"; link: DraftLink }
  | { kind: "invalid"; errors: RowErrors };

/** Checks one builder row: a URL needs a label, a label needs a URL. */
export const checkRow = (row: DraftLink): RowResult => {
  const label = row.label.trim();
  const url = row.url.trim();
  if (!label && !url) return { kind: "empty" };

  const errors: RowErrors = {};
  const parsed = parseUrl(url);
  if (!parsed.ok) errors.url = INVALID_LINK_URL_MESSAGE;
  if (!label) errors.label = MISSING_LABEL_MESSAGE;
  else if (label.length > LABEL_MAX_LENGTH) {
    errors.label = `Keep the label under ${LABEL_MAX_LENGTH} characters.`;
  }
  if (!parsed.ok || errors.label) return { kind: "invalid", errors };
  return { kind: "ok", link: { label, url: parsed.url } };
};

/** The draft for what the visitor typed, holding only valid rows; null when none is valid. */
export const buildDraft = (
  title: string,
  rows: DraftLink[],
  now: number = Date.now(),
): MultiLinkDraft | null => {
  const links = rows.flatMap((row) => {
    const result = checkRow(row);
    return result.kind === "ok" ? [result.link] : [];
  });
  if (links.length === 0 || links.length > MAX_DRAFT_LINKS) return null;
  return { v: 1, title: title.trim().slice(0, TITLE_MAX_LENGTH), links, savedAt: now };
};

const storedDraftSchema = z.object({
  v: z.literal(1),
  title: z.string().max(TITLE_MAX_LENGTH),
  links: z
    .array(z.object({ label: z.string(), url: z.string() }))
    .min(1)
    .max(MAX_DRAFT_LINKS),
  savedAt: z.number().finite(),
});

/** The stored draft's JSON as a current, well-formed draft, or null. */
export const parseDraft = (raw: string | null, now: number = Date.now()): MultiLinkDraft | null => {
  if (raw === null) return null;
  let result;
  try {
    result = storedDraftSchema.safeParse(JSON.parse(raw));
  } catch {
    return null;
  }
  if (!result.success) return null;
  const { title, links, savedAt } = result.data;
  // A savedAt in the future is as untrustworthy as an old one.
  if (Math.abs(now - savedAt) > DRAFT_MAX_AGE_MS) return null;

  const parsed: DraftLink[] = [];
  for (const link of links) {
    const row = checkRow(link);
    if (row.kind !== "ok") return null;
    parsed.push(row.link);
  }
  return { v: 1, title, links: parsed, savedAt };
};

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** The stored draft's JSON, or null when there is none or storage is unavailable. */
export const readStoredDraft = (storage: DraftStorage): string | null => {
  try {
    return storage.getItem(DRAFT_STORAGE_KEY);
  } catch {
    // Storage can throw when it's disabled (private modes, blocked cookies).
    return null;
  }
};

/** The saved draft, if any; an expired or malformed one is removed. */
export const readDraft = (
  storage: DraftStorage,
  now: number = Date.now(),
): MultiLinkDraft | null => {
  const raw = readStoredDraft(storage);
  const draft = parseDraft(raw, now);
  if (raw !== null && !draft) clearDraft(storage);
  return draft;
};

/** Saves the draft; false when the browser refuses storage. */
export const writeDraft = (storage: DraftStorage, draft: MultiLinkDraft): boolean => {
  try {
    storage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
};

export const clearDraft = (storage: DraftStorage) => {
  try {
    storage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Nothing to clear when storage is unavailable.
  }
};
