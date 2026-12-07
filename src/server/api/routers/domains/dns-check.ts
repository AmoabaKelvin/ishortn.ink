import { resolve4, resolve6 } from "node:dns/promises";
import net from "node:net";

// Cloudflare's published edge ranges (https://www.cloudflare.com/ips/). A
// customer who proxies the record through their own Cloudflare zone, or
// flattens it at the apex, answers with these addresses instead of our CNAME.
const CLOUDFLARE_RANGES = new net.BlockList();
for (const [prefix, bits] of [
  ["173.245.48.0", 20],
  ["103.21.244.0", 22],
  ["103.22.200.0", 22],
  ["103.31.4.0", 22],
  ["141.101.64.0", 18],
  ["108.162.192.0", 18],
  ["190.93.240.0", 20],
  ["188.114.96.0", 20],
  ["197.234.240.0", 22],
  ["198.41.128.0", 17],
  ["162.158.0.0", 15],
  ["104.16.0.0", 13],
  ["104.24.0.0", 14],
  ["172.64.0.0", 13],
  ["131.0.72.0", 22],
] as const) {
  CLOUDFLARE_RANGES.addSubnet(prefix, bits, "ipv4");
}
for (const [prefix, bits] of [
  ["2400:cb00::", 32],
  ["2606:4700::", 32],
  ["2803:f800::", 32],
  ["2405:b500::", 32],
  ["2405:8100::", 32],
  ["2a06:98c0::", 29],
  ["2c0f:f248::", 32],
] as const) {
  CLOUDFLARE_RANGES.addSubnet(prefix, bits, "ipv6");
}

export function isCloudflareAddress(address: string): boolean {
  const version = net.isIP(address);
  if (version === 0) return false;
  return CLOUDFLARE_RANGES.check(address, version === 4 ? "ipv4" : "ipv6");
}

/**
 * - `ok`: the name answers with Cloudflare addresses, as it does when it CNAMEs
 *   to CUSTOM_DOMAIN_CNAME_TARGET (or proxies/flattens through Cloudflare)
 * - `elsewhere`: the name answers, but with another host (the pre-Cloudflare one, say)
 * - `missing`: the name has no address records at all
 * - `unknown`: a lookup failed, which says nothing about the domain
 */
export type DomainDnsState = "ok" | "elsewhere" | "missing" | "unknown";

export type DnsLookup = {
  resolve4: (hostname: string) => Promise<string[]>;
  resolve6: (hostname: string) => Promise<string[]>;
};

// Answers that say the record doesn't exist; anything else (timeouts,
// workerd's BADRESP when its DoH request fails) is a failed lookup.
const NO_RECORD_CODES = new Set(["ENOTFOUND", "ENODATA"]);

const answeredOrNoRecord = (result: PromiseSettledResult<string[]>) =>
  result.status === "fulfilled" ||
  (result.reason instanceof Error &&
    "code" in result.reason &&
    NO_RECORD_CODES.has(String(result.reason.code)));

export async function checkDomainDns(
  domain: string,
  lookup: DnsLookup = { resolve4, resolve6 },
): Promise<DomainDnsState> {
  const results = await Promise.allSettled([lookup.resolve4(domain), lookup.resolve6(domain)]);

  const addresses = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  if (addresses.some(isCloudflareAddress)) return "ok";

  // A failed lookup could have hidden a Cloudflare answer
  if (!results.every(answeredOrNoRecord)) {
    return "unknown";
  }

  return addresses.length > 0 ? "elsewhere" : "missing";
}
