import { getShortenHref } from "../whatsapp-link-generator/utils";

export const CAMPAIGN = "google-drive-link-shortener";

/**
 * Where "Shorten for Google Drive" goes: the link editor with the URL filled in when signed in,
 * else sign-up with the tool's UTM params only. The URL rides in the shorten-intent cookie set on
 * click, so it never sits in an href that analytics records.
 */
export const getGoogleDriveShortenHref = (url: string | null, signedIn: boolean | null): string =>
  getShortenHref(url, signedIn, CAMPAIGN);

export const CTA_SIGNUP_HREF = `${getGoogleDriveShortenHref(null, false)}&utm_content=cta`;
