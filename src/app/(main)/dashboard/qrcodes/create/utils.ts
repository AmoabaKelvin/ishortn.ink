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
