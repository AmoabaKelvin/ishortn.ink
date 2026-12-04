"use client";

import { IconCheck } from "@tabler/icons-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { api } from "@/trpc/react";

import type { SafetyOutcome, SafetyRejectionOutcome } from "@/server/lib/phishing/safety-error";

/** The error data a create mutation's failure carries (see `errorFormatter`). */
type CreateErrorData = { code?: string; safetyOutcome?: SafetyOutcome | null } | null | undefined;

export type SafetyRejection = { url: string; outcome: SafetyRejectionOutcome };

/** The safety outcome when the phishing filter refused the destination; null for anything else. */
export function safetyRejectionOutcome(data: CreateErrorData): SafetyRejectionOutcome | null {
  const outcome = data?.safetyOutcome;
  // An unparseable URL is a typo, which a review can't help with.
  return outcome && outcome !== "invalid-url" ? outcome : null;
}

/** `link_create_failed` for the create funnel: where the request died, never the URL or host. */
export function trackLinkCreateFailed(
  source: "editor" | "quick" | "qr" | "intent",
  data: CreateErrorData,
) {
  const outcome = data?.safetyOutcome ?? null;
  trackEvent(POSTHOG_EVENTS.LINK_CREATE_FAILED, {
    source,
    step: outcome ? "safety" : null,
    code: data?.code ?? null,
    outcome,
  });
}

type SafetyReviewRequestProps = SafetyRejection & {
  /** For the field's `aria-describedby`. */
  id: string;
};

/** Shown under a destination field the phishing filter refused, with a way to ask for a review. */
export function SafetyReviewRequest({ id, url, outcome }: SafetyReviewRequestProps) {
  const request = api.link.requestSafetyReview.useMutation({
    onError: (error) => toast.error(error.message),
  });

  return (
    <div id={id} className="mt-1.5 space-y-2 text-left">
      <p role="alert" className="break-words text-[12px] text-red-500">
        We couldn&apos;t shorten this link because our phishing filter flagged it. If it&apos;s
        yours or you trust it, ask us to review it and we&apos;ll email you.
      </p>
      {request.isSuccess ? (
        <output className="flex items-center gap-1.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          <IconCheck size={14} stroke={1.5} className="shrink-0" />
          Thanks, we&apos;ll email you at the address on your account.
        </output>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 rounded-lg text-[12px]"
          disabled={request.isLoading}
          onClick={() => request.mutate({ url, outcome })}
        >
          {request.isLoading ? "Sending..." : "Ask for a review"}
        </Button>
      )}
    </div>
  );
}
