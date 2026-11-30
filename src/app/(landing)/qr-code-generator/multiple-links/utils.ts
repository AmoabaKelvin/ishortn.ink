import { Paths } from "@/lib/constants/app";

export const BIO_PAGES_PATH = "/dashboard/bio-pages";

const SIGNUP_QUERY = `next=${encodeURIComponent(BIO_PAGES_PATH)}&utm_source=ishortn_site&utm_medium=landing&utm_campaign=multi-link-qr`;

// Sign-up returns to Bio Pages, where the saved draft opens the create dialog.
export const MULTI_LINK_SIGNUP_HREF = `${Paths.Signup}?${SIGNUP_QUERY}`;
export const MULTI_LINK_CTA_SIGNUP_HREF = `${MULTI_LINK_SIGNUP_HREF}&utm_content=cta`;

export const getMultiLinkHref = (signedIn: boolean | null, signupHref = MULTI_LINK_SIGNUP_HREF) =>
  signedIn ? BIO_PAGES_PATH : signupHref;
