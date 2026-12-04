import { getShortenHref } from "../whatsapp-link-generator/utils";

export const CAMPAIGN = "instagram-link-shortener";

/**
 * Where "Shorten for Instagram" goes: the link editor with the URL filled in when signed in, else
 * sign-up with the tool's UTM params only. The URL rides in the shorten-intent cookie set on click,
 * so it never sits in an href that analytics records.
 */
export const getInstagramShortenHref = (url: string | null, signedIn: boolean | null): string =>
  getShortenHref(url, signedIn, CAMPAIGN);

export const CTA_SIGNUP_HREF = `${getInstagramShortenHref(null, false)}&utm_content=cta`;
