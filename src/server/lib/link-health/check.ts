import { resolve4, resolve6 } from "node:dns/promises";

import { isPlatformDomain } from "@/lib/constants/domains";
import { getCachedRedirectTarget } from "@/lib/routing/short-link-request";
import { isPastDisableDate } from "@/middlewares/link-policy";
import { checkHttpUrl } from "@/server/lib/ssrf";

import type { LinkHealthError } from "@/lib/link-health";
import type { Link } from "@/server/db/schema";

export const LINK_CHECK_USER_AGENT = "iShortnLinkCheck/1.0 (+https://ishortn.ink/abuse)";
export const LINK_CHECK_TIMEOUT_MS = 10_000;
/**
 * The confirming request after a timeout, dropped connection or 5xx: a GET with a browser's
 * User-Agent and more time, since some servers stall or reset requests that look like bots.
 */
export const LINK_CHECK_CONFIRM_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export const LINK_CHECK_CONFIRM_TIMEOUT_MS = 20_000;
export const LINK_CHECK_MAX_REDIRECTS = 5;

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

/**
 * One destination check. `ok` clears a link's failure streak, `failure` extends it, and
 * `inconclusive` (auth walls, rate limits, bot challenges, addresses we refuse to fetch) leaves
 * the link's state as it was: the page may well work for people.
 */
export type CheckResult =
  | { kind: "ok"; status: number }
  | { kind: "failure"; status: number | null; error: LinkHealthError | null }
  | { kind: "inconclusive" };

/** The fields of one of our short links that decide what its visitors get. */
export type OwnLink = Pick<Link, "url" | "blocked" | "disabled" | "disableLinkAfterDate">;

/**
 * Lookups for destinations on our own short domains, which are resolved in the database instead
 * of fetched: a Worker fetching its own zone can hang.
 */
export type OwnLinks = {
  /** Whether `hostname` (without "www.") is an active custom domain. */
  isCustomDomain: (hostname: string) => Promise<boolean>;
  /** The link answering on domain/alias, or null when there is none. */
  find: (domain: string, alias: string) => Promise<OwnLink | null>;
};

export type CheckDeps = {
  fetch?: typeof fetch;
  /** Without it, destinations on our own domains are fetched like any other. */
  ownLinks?: OwnLinks;
  /** Returns no addresses for a name that doesn't exist; throws when the lookup itself failed. */
  resolve?: (hostname: string) => Promise<string[]>;
  timeoutMs?: number;
  confirmTimeoutMs?: number;
  /** Called once per outbound request (DNS lookups and fetches), for the run's budget. */
  onSubrequest?: (count: number) => void;
};

// Answers that say the name has no address. Anything else (ETIMEOUT, ESERVFAIL, workerd's
// BADRESP/BADQUERY when its DoH request fails or is rate limited) says nothing about the site.
const NAME_NOT_FOUND_CODES = new Set(["ENOTFOUND", "ENODATA"]);

/** Thrown when a lookup failed without the name being shown not to exist. */
export class DnsLookupFailed extends Error {
  override name = "DnsLookupFailed";
}

const saysNoAddress = (result: PromiseSettledResult<string[]>) =>
  result.status === "fulfilled" ||
  (result.reason instanceof Error &&
    "code" in result.reason &&
    NAME_NOT_FOUND_CODES.has(String(result.reason.code)));

/**
 * A resolver for `checkHttpUrl` that, unlike the default one, keeps resolver errors apart from
 * a missing name: it returns no addresses only when every lookup said the name has none, and
 * throws DnsLookupFailed otherwise.
 */
export function createCheckResolver(lookup = { resolve4, resolve6 }) {
  return async (hostname: string): Promise<string[]> => {
    const results = await Promise.allSettled([
      lookup.resolve4(hostname),
      lookup.resolve6(hostname),
    ]);
    const addresses = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    if (addresses.length) return addresses;
    if (!results.every(saysNoAddress)) {
      throw new DnsLookupFailed(`DNS lookup for ${hostname} failed`);
    }
    return [];
  };
}

const checkResolver = createCheckResolver();

/**
 * Requests one check can make at most: a DNS pair, HEAD, GET and a confirming GET per hop, for
 * the destination and for the destination of a short link of ours it points at.
 */
export const MAX_SUBREQUESTS_PER_CHECK = (LINK_CHECK_MAX_REDIRECTS + 1) * 5 * 2;

export function classifyStatus(status: number, headers: Headers): CheckResult {
  // Cloudflare marks its bot challenges, whatever status they come with.
  if (headers.get("cf-mitigated") === "challenge") return { kind: "inconclusive" };
  if (status >= 200 && status < 400) return { kind: "ok", status };
  if (status === 404 || status === 410 || (status >= 500 && status < 600)) {
    return { kind: "failure", status, error: null };
  }
  // 401/403/429 and non-standard codes (LinkedIn's 999) say the server is up but won't serve a
  // bot; other 4xx are as likely to be about the request as the page.
  return { kind: "inconclusive" };
}

export function classifyFetchError(error: Error): LinkHealthError {
  if (error.name === "TimeoutError" || error.name === "AbortError") return "timeout";
  // Node puts the system error (ENOTFOUND, CERT_HAS_EXPIRED…) in `cause`; workerd only has a message.
  const cause = error.cause instanceof Error ? error.cause : null;
  const source = cause ?? error;
  const code = "code" in source ? String(source.code) : "";
  const text = `${error.message} ${code} ${cause?.message ?? ""}`;
  if (/ENOTFOUND|EAI_AGAIN|getaddrinfo|dns/i.test(text)) return "dns_failure";
  if (/cert|tls|ssl|handshake/i.test(text)) return "tls_error";
  return "connection_failed";
}

const isOwnHost = async (hostname: string, ownLinks: OwnLinks) => {
  const bare = hostname.replace(/^www\./, "");
  return isPlatformDomain(bare) || (await ownLinks.isCustomDomain(bare));
};

/**
 * A destination on one of our own domains, judged from the database like the redirect would
 * answer it. The target link's destination is checked one level deep; a short link of ours
 * found there counts as working if it exists and isn't blocked or disabled.
 */
async function checkOwnLink(
  url: URL,
  deps: CheckDeps,
  ownLinks: OwnLinks,
  nested: boolean,
): Promise<CheckResult> {
  // Paths the redirect page doesn't answer (the app, docs, bio pages) aren't judged.
  const address = getCachedRedirectTarget(new Request(url));
  if (!address) return { kind: "inconclusive" };
  const target = await ownLinks.find(address.domain, address.alias);
  if (!target) return { kind: "failure", status: 404, error: null };
  // Visitors get 403 for a blocked link (inconclusive, like any 403) and 410 for an expired one.
  if (target.blocked) return { kind: "inconclusive" };
  if (target.disabled || isPastDisableDate(target)) {
    return { kind: "failure", status: 410, error: null };
  }
  if (!target.url) return { kind: "inconclusive" };
  if (nested) return { kind: "ok", status: 307 };
  return checkHops(target.url, deps, true);
}

const isTransientError = (error: LinkHealthError) =>
  error === "timeout" || error === "connection_failed" || error === "tls_error";

/**
 * Checks whether `url` still serves a page: HEAD (GET when the server refuses HEAD), following
 * up to 5 redirects, each hop re-validated as a public address like `safeFetch` does. A
 * timeout, dropped connection or 5xx is retried once per hop as a browser-like GET with a longer
 * timeout; only a failed retry counts as a failure. Hops on our own short domains are resolved
 * in the database instead (see checkOwnLink). Response bodies are never read.
 */
export async function checkDestination(url: string, deps: CheckDeps = {}): Promise<CheckResult> {
  return checkHops(url, deps, false);
}

async function checkHops(url: string, deps: CheckDeps, nested: boolean): Promise<CheckResult> {
  const doFetch = deps.fetch ?? fetch;
  const timeoutMs = deps.timeoutMs ?? LINK_CHECK_TIMEOUT_MS;
  const confirmTimeoutMs = deps.confirmTimeoutMs ?? LINK_CHECK_CONFIRM_TIMEOUT_MS;
  let current = url;

  const request = async (
    method: "HEAD" | "GET",
    userAgent: string,
    timeout: number,
  ): Promise<Response | LinkHealthError> => {
    deps.onSubrequest?.(1);
    try {
      const response = await doFetch(current, {
        method,
        redirect: "manual",
        headers: { "User-Agent": userAgent, Accept: "*/*" },
        signal: AbortSignal.timeout(timeout),
      });
      // Free the connection: only the status and headers matter.
      await response.body?.cancel().catch(() => undefined);
      return response;
    } catch (error) {
      return classifyFetchError(error instanceof Error ? error : new Error(String(error)));
    }
  };

  for (let hop = 0; hop <= LINK_CHECK_MAX_REDIRECTS; hop++) {
    let parsed: URL;
    try {
      parsed = new URL(current);
    } catch {
      return { kind: "inconclusive" };
    }
    if (deps.ownLinks) {
      try {
        if (await isOwnHost(parsed.hostname, deps.ownLinks)) {
          return await checkOwnLink(parsed, deps, deps.ownLinks, nested);
        }
      } catch {
        // A failed database lookup says nothing about the link.
        return { kind: "inconclusive" };
      }
    }

    deps.onSubrequest?.(2);
    let address: Awaited<ReturnType<typeof checkHttpUrl>>;
    try {
      address = await checkHttpUrl(current, deps.resolve ?? checkResolver);
    } catch {
      // The resolver failed (timeout, SERVFAIL, rate limit): the site may be fine.
      return { kind: "inconclusive" };
    }
    if (address === "unresolved") return { kind: "failure", status: null, error: "dns_failure" };
    if (address !== "public") return { kind: "inconclusive" };

    let response = await request("HEAD", LINK_CHECK_USER_AGENT, timeoutMs);
    if (response instanceof Response && (response.status === 405 || response.status === 501)) {
      response = await request("GET", LINK_CHECK_USER_AGENT, timeoutMs);
    }
    const transient =
      response instanceof Response ? response.status >= 500 : isTransientError(response);
    if (transient) {
      response = await request("GET", LINK_CHECK_CONFIRM_USER_AGENT, confirmTimeoutMs);
    }
    if (!(response instanceof Response)) {
      return { kind: "failure", status: null, error: response };
    }

    const location = response.headers.get("location");
    if (!REDIRECT_STATUSES.has(response.status) || !location) {
      return classifyStatus(response.status, response.headers);
    }
    try {
      current = new URL(location, current).toString();
    } catch {
      return { kind: "inconclusive" };
    }
  }

  return { kind: "failure", status: null, error: "too_many_redirects" };
}
