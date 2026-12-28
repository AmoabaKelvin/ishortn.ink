"use client";

import { useEffect, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";

import { holdDashboardCard } from "./acquisition-chips";
import { useDismissAcquisition } from "./acquisition-form";

import type { CreatedLink } from "../links/link-ready-dialog";

type Status = "asking" | "answered" | "closed" | "skipped";

/**
 * "How did you find iShortn?" in the link-ready dialog, once, on the first link. Only Skip records
 * a dismissal. Leaving the dialog any other way without an answer (Done, Create another, Edit
 * link, close button, Escape, the overlay) leaves it unanswered, and the dashboard card asks on
 * the next visit.
 */
export function useFirstLinkAcquisition(link: CreatedLink | null, shownLink: CreatedLink | null) {
  const [acquisition, setAcquisition] = useState<{ link: CreatedLink; status: Status } | null>(
    null,
  );
  if (link?.askAcquisition && acquisition?.link !== link) {
    setAcquisition({ link, status: "asking" });
  }
  // Only Free accounts are asked here (askAcquisition needs a Free first link).
  const dismiss = useDismissAcquisition("first_link", "free");
  const acquisitionLink = acquisition?.link;
  useEffect(() => {
    if (!acquisitionLink) return;
    holdDashboardCard(true);
    trackEvent(POSTHOG_EVENTS.ACQUISITION_PROMPT_SHOWN, { source: "first_link", plan: "free" });
  }, [acquisitionLink]);

  const leave = (status: "closed" | "skipped") => {
    if (acquisition?.status !== "asking") return;
    if (status === "skipped") dismiss();
    else holdDashboardCard(false);
    setAcquisition({ ...acquisition, status });
  };

  return {
    show: shownLink !== null && acquisition?.link === shownLink && acquisition.status !== "skipped",
    asking: acquisition?.status === "asking",
    skip: () => leave("skipped"),
    /** Call whenever the dialog closes. */
    close: () => leave("closed"),
    /** For AcquisitionChips' onAnsweredChange. */
    setAnswered: (answered: boolean) =>
      setAcquisition(
        (current) => current && { ...current, status: answered ? "answered" : "asking" },
      ),
  };
}
