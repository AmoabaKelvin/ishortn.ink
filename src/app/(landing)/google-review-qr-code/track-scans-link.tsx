"use client";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";

import { useSignedIn } from "../_components/header";
import { ButtonLink } from "../_components/site-primitives";
import { getReviewTrackHref } from "./utils";

/**
 * The comparison card's button: the QR code creator when signed in, else sign-up with the tool's
 * UTM params. The tool above carries the visitor's link; this one never does.
 */
export const TrackScansLink = () => {
  const signedIn = useSignedIn();
  const href = signedIn
    ? getReviewTrackHref(null, true)
    : `${getReviewTrackHref(null, false)}&utm_content=comparison`;
  return (
    <ButtonLink
      href={href}
      prefetch={false}
      onClick={() =>
        trackEvent(POSTHOG_EVENTS.FREE_TOOL_SIGNUP_CLICKED, {
          tool: "google_review_qr_code",
          placement: "comparison",
          signed_in: signedIn === true,
        })
      }
      className="mt-6 min-h-11 whitespace-normal sm:min-h-0"
    >
      Track scans of this code, free
    </ButtonLink>
  );
};
