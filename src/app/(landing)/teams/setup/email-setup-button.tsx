"use client";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";

import { buttonClass } from "../../_components/site-primitives";
import { TEAM_SETUP_MAILTO } from "./utils";

import type { TeamSetupContactPosition } from "./utils";

/** "Email us about setup": opens a pre-filled email. Tracks only where on the page it was clicked. */
export const EmailSetupButton = ({ position }: { position: TeamSetupContactPosition }) => (
  <a
    href={TEAM_SETUP_MAILTO}
    onClick={() => trackEvent(POSTHOG_EVENTS.TEAM_SETUP_CONTACT_CLICKED, { position })}
    className={buttonClass({ size: "lg" })}
  >
    Email us about setup
  </a>
);
