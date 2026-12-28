"use client";

import { IconCheck } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { ACQUISITION_CHANNEL_OPTIONS } from "@/lib/audience-feedback/options";
import { api } from "@/trpc/react";

import type { AcquisitionPromptSource } from "./acquisition-form";
import type { Plan } from "@/lib/billing/plans";

type Channel = (typeof ACQUISITION_CHANNEL_OPTIONS)[number]["value"];

// Held while the link-ready dialog asks, and kept once it is answered or skipped there, so a
// dashboard card that mounts meanwhile (the dashboard refreshes with the new link) doesn't ask at
// the same time. Closing the dialog without an answer releases it, so the next dashboard visit asks.
let dashboardCardHeld = false;
export const holdDashboardCard = (held: boolean) => {
  dashboardCardHeld = held;
};
export const isDashboardCardHeld = () => dashboardCardHeld;

type AcquisitionChipsProps = {
  source: AcquisitionPromptSource;
  plan: Plan;
  /** id of the element that holds the question, for the chip group's label. */
  labelledBy: string;
  /** true as soon as a chip is tapped; false again if saving it fails. */
  onAnsweredChange?: (answered: boolean) => void;
};

/** One tap answers: each chip saves straight away. "Somewhere else" then offers an optional detail. */
export function AcquisitionChips({
  source,
  plan,
  labelledBy,
  onAnsweredChange,
}: AcquisitionChipsProps) {
  const [answer, setAnswer] = useState<Channel | null>(null);
  const [detail, setDetail] = useState("");
  const [detailSaved, setDetailSaved] = useState(false);

  const submitMutation = api.audienceFeedback.submitAcquisition.useMutation({
    onSuccess: (_, input) => {
      trackEvent(POSTHOG_EVENTS.ACQUISITION_PROMPT_SUBMITTED, {
        source,
        plan,
        channel: input.acquisitionChannel,
        use_case: null,
        has_detail: false,
      });
    },
    onError: (error) => {
      toast.error(error.message);
      setAnswer(null);
      onAnsweredChange?.(false);
    },
  });

  // Saves the same answer again with the detail; not a second submission in analytics.
  const detailMutation = api.audienceFeedback.submitAcquisition.useMutation({
    onSuccess: () => setDetailSaved(true),
    onError: (error) => toast.error(error.message),
  });

  const choose = (channel: Channel) => {
    setAnswer(channel);
    onAnsweredChange?.(true);
    submitMutation.mutate({ acquisitionChannel: channel });
  };

  if (answer === null) {
    return (
      <fieldset aria-labelledby={labelledBy} className="flex min-w-0 flex-wrap gap-2">
        {ACQUISITION_CHANNEL_OPTIONS.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant="outline"
            onClick={() => choose(option.value)}
            className="h-9 rounded-full px-3 text-[12px] font-medium"
          >
            {option.label}
          </Button>
        ))}
      </fieldset>
    );
  }

  const askDetail = answer === "other" && !detailSaved;

  return (
    <div className="space-y-3">
      <output className="flex items-center gap-1.5 text-[13px] text-emerald-600 dark:text-emerald-400">
        <IconCheck size={14} stroke={2} className="shrink-0" />
        Thanks, that helps a lot.
      </output>
      {askDetail && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!detail.trim()) return;
            detailMutation.mutate({ acquisitionChannel: "other", acquisitionDetail: detail });
          }}
          className="flex flex-col gap-2 sm:flex-row"
        >
          <Input
            aria-label="Where did you find iShortn? (optional)"
            placeholder="Where was it? (optional)"
            value={detail}
            maxLength={2000}
            onChange={(event) => setDetail(event.target.value)}
            className="h-9 min-w-0 flex-1 border-neutral-200 bg-white text-[13px] placeholder:text-neutral-400 dark:border-border dark:bg-card"
          />
          <Button
            type="submit"
            variant="outline"
            disabled={!detail.trim() || detailMutation.isLoading || submitMutation.isLoading}
            className="h-9 text-[13px]"
          >
            {detailMutation.isLoading ? "Saving..." : "Save"}
          </Button>
        </form>
      )}
    </div>
  );
}
