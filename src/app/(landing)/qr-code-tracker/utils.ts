import { Paths } from "@/lib/constants/app";

const UTM = "utm_source=ishortn&utm_medium=tool&utm_campaign=qr-code-tracker";

/**
 * Where "Make a trackable QR code" goes: the QR code creator with the URL filled in when signed
 * in, else sign-up with the tool's UTM params only. The URL rides in the shorten-intent cookie set
 * on click, so it never sits in an href that analytics records.
 */
export const getQrTrackHref = (url: string | null, signedIn: boolean | null): string => {
  if (!signedIn) return `${Paths.Signup}?${UTM}`;
  return url
    ? `/dashboard/qrcodes/create?url=${encodeURIComponent(url)}`
    : "/dashboard/qrcodes/create";
};

export const CTA_SIGNUP_HREF = `${getQrTrackHref(null, false)}&utm_content=cta`;
