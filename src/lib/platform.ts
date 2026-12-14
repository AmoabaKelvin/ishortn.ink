import { getCloudflareContext } from "@opennextjs/cloudflare";

/** Location and network (autonomous system number) of the request, from Cloudflare. */
export function getRequestGeo() {
  const { cf } = getCloudflareContext();
  return { country: cf?.country, city: cf?.city, asn: cf?.asn };
}

export function getClientIp(headers: Headers): string | undefined {
  return (
    headers.get("cf-connecting-ip") ??
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    undefined
  );
}

export function runAfterResponse(promise: Promise<unknown>): void {
  getCloudflareContext().ctx.waitUntil(promise);
}

/** Bindings from the Cloudflare context; null when running off-platform. */
export async function getCloudflareEnv(): Promise<CloudflareEnv | null> {
  try {
    return (await getCloudflareContext({ async: true })).env;
  } catch {
    return null;
  }
}
