import { z } from "zod";

import { PLATFORM_DOMAINS } from "@/lib/constants/domains";
import { normalizeDestinationUrl } from "@/lib/utils/destination-url";

// Bounds what a crafted link can put in the field; real page URLs are far shorter.
const MAX_PREFILL_LENGTH = 2048;

/**
 * The `?url=` value to prefill the link code's destination with: only a web address the form
 * accepts, so a crafted link can't drop a `javascript:` or other scheme into the field.
 */
export function destinationFromSearch(value: string | null): string | null {
  if (!value || value.length > MAX_PREFILL_LENGTH) return null;
  const normalized = normalizeDestinationUrl(value);
  if (!normalized) return null;
  const { protocol } = new URL(normalized);
  return protocol === "http:" || protocol === "https:" ? normalized : null;
}

export function isValidUrlAndNotIshortn(url: string) {
  const urlSchema = z.string().url();
  const result = urlSchema.safeParse(url);
  if (!result.success) return false;
  try {
    const host = new URL(result.data).hostname.toLowerCase();
    return !PLATFORM_DOMAINS.some((platform) => host === platform || host.endsWith(`.${platform}`));
  } catch {
    return false;
  }
}

/**
 * The steps after the server created a code. `save` draws the code and saves the file, returning
 * what `upload` stores; the file is saved first so the user doesn't wait on the upload request.
 * If `save` fails the record is rolled back. Once the file is saved the record is kept even if
 * the upload fails (after one retry): its tracking link works and the user already has the code,
 * and the dashboard redraws a code that has no stored image.
 */
export async function saveThenUpload<T, U, R>({
  save,
  upload,
  rollback,
}: {
  save: () => Promise<T>;
  upload: (saved: T) => Promise<U>;
  rollback: () => Promise<R>;
}): Promise<{ uploaded: boolean }> {
  let saved: T;
  try {
    saved = await save();
  } catch (err) {
    await rollback().catch(() => {});
    throw err;
  }
  try {
    await upload(saved).catch(() => upload(saved));
    return { uploaded: true };
  } catch {
    return { uploaded: false };
  }
}
