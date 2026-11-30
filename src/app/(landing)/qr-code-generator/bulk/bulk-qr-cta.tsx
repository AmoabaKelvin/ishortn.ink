"use client";

import { CTA } from "../../_components/cta";
import { useSignedIn } from "../../_components/header";
import { getBulkQrCtaHref } from "./utils";

/** The page's closing CTA: sign-up with the tool's UTM tags, or the dashboard when signed in. */
export const BulkQrCta = () => (
  <CTA
    title="Need codes you can change after printing?"
    body="Upload your CSV to iShortn and every row gets a short link and a dynamic QR code with scan counts. Start free, then move to Pro when you're ready to import."
    primaryHref={getBulkQrCtaHref(useSignedIn())}
    primaryLabel="Create a free account"
  />
);
