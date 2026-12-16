// Pure link checks shared by the Next redirect page and the worker's cached
// redirect (cached-redirect.ts). No db, logger or env imports: the worker
// entry loads this outside the Next bundle.
import type { Link } from "@/lib/core/cache";

/** True until the owner's scheduled activation instant has passed. */
export function isLinkScheduled(link: Pick<Link, "activateAt">): boolean {
  return !!link.activateAt && new Date() < link.activateAt;
}

/** True once the link's "disable after" date has passed. */
export function isPastDisableDate(link: Pick<Link, "disableLinkAfterDate">): boolean {
  return !!link.disableLinkAfterDate && new Date() >= link.disableLinkAfterDate;
}

export function appendUtmParams(baseUrl: string, utmParams: Link["utmParams"]): string {
  if (!utmParams) return baseUrl;

  try {
    const url = new URL(baseUrl);
    const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"] as const;

    for (const key of keys) {
      const value = utmParams[key];
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, value);
      }
    }

    return url.toString();
  } catch {
    return baseUrl;
  }
}

// Ours, not the destination's: Next's RSC cache-buster and Clerk's handshake
// and dev-browser params (getCachedRedirectTarget sends both to Next).
function isConsumedParam(key: string): boolean {
  return key === "_rsc" || key.startsWith("__clerk");
}

/**
 * Forwards the short URL's query (`?fbclid=…`) to an http(s) destination, so ad
 * click IDs and tracking params reach the landing page. A key the destination
 * already has keeps the destination's value; the fragment stays last. Pairs are
 * copied raw so their encoding reaches the destination unchanged.
 */
export function forwardQueryParams(destination: string, search: string): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  if (!query) return destination;

  try {
    const url = new URL(destination);
    if (url.protocol !== "http:" && url.protocol !== "https:") return destination;

    const taken = new Set(url.searchParams.keys());
    const forwarded = query.split("&").filter((pair) => {
      const key = new URLSearchParams(pair).keys().next().value;
      return !!key && !taken.has(key) && !isConsumedParam(key);
    });
    if (forwarded.length === 0) return destination;

    const extra = forwarded.join("&");
    url.search = url.search ? `${url.search}&${extra}` : extra;
    return url.toString();
  } catch {
    return destination;
  }
}
