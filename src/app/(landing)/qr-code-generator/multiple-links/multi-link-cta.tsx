"use client";

import { CTA } from "../../_components/cta";
import { useSignedIn } from "../../_components/header";
import { getMultiLinkHref, MULTI_LINK_CTA_SIGNUP_HREF } from "./utils";

/** The page's closing CTA: sign-up returning to Bio Pages, or Bio Pages when signed in. */
export const MultiLinkCta = () => (
  <CTA
    title="Make your multi-link QR code"
    body="A free page with your links and one QR code that opens it. Change the links whenever you like."
    primaryHref={getMultiLinkHref(useSignedIn(), MULTI_LINK_CTA_SIGNUP_HREF)}
    primaryLabel="Create a free account"
  />
);
