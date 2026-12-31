"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { api } from "@/trpc/react";

import { CheckoutFollowUpView } from "./checkout-follow-up-view";

import type { CheckoutFeedbackAnswer } from "@/lib/billing/checkout-feedback";
import type { CheckoutFollowUp, CheckoutFollowUpState } from "@/server/lib/checkout-follow-up";

const CARD_EASE = [0.32, 0.72, 0, 1] as const;
// Ask again just past the 15-second mark, so the server agrees the checkout is old enough.
const RETRY_SLACK_MS = 500;

// True once the card has shown in this visit, so the other dashboard prompts stay away.
const CheckoutFollowUpShownContext = createContext(false);

export const useCheckoutFollowUpShown = () => useContext(CheckoutFollowUpShownContext);

type CheckoutFollowUpProps = {
  /** Server-loaded state for accounts that can start a checkout; null hides the card. */
  initial: CheckoutFollowUpState | null;
  children: React.ReactNode;
};

/**
 * Asks a Free account why its latest hosted checkout wasn't paid, once per checkout start, on
 * whichever dashboard page it lands. Refetched on window focus because Back from the hosted
 * checkout can restore the page from the back/forward cache.
 */
export function CheckoutFollowUpProvider({ initial, children }: CheckoutFollowUpProps) {
  const successParam = useSearchParams().get("checkout") === "success";
  // Kept for the visit: the order webhook can land after the success page is left.
  const [checkoutSucceeded, setCheckoutSucceeded] = useState(successParam);
  if (successParam && !checkoutSucceeded) setCheckoutSucceeded(true);

  const [answer, setAnswer] = useState<{
    followUp: CheckoutFollowUp;
    reason: CheckoutFeedbackAnswer;
  } | null>(null);
  const [closedId, setClosedId] = useState<number | null>(null);

  const query = api.billing.checkoutFollowUp.useQuery(
    { checkoutSucceeded },
    {
      enabled: initial !== null,
      initialData: checkoutSucceeded || !initial ? undefined : initial,
      staleTime: 30_000,
      refetchOnWindowFocus: true,
    },
  );
  const { refetch } = query;
  const retryInMs = query.data?.retryInMs ?? null;

  useEffect(() => {
    if (retryInMs === null) return;
    const timer = setTimeout(() => void refetch(), retryInMs + RETRY_SLACK_MS);
    return () => clearTimeout(timer);
  }, [retryInMs, refetch]);

  // An answered card stays until closed, though the server no longer offers it.
  const candidate = answer?.followUp ?? (checkoutSucceeded ? null : query.data?.followUp);
  const followUp = candidate && candidate.checkoutStartId !== closedId ? candidate : null;

  return (
    <CheckoutFollowUpShownContext.Provider value={followUp !== null || closedId !== null}>
      <AnimatePresence initial={false}>
        {followUp && (
          <motion.section
            key={followUp.checkoutStartId}
            aria-labelledby="checkout-follow-up-title"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: CARD_EASE }}
            className="overflow-hidden"
          >
            <CheckoutFollowUpCard
              followUp={followUp}
              answer={answer?.followUp === followUp ? answer.reason : null}
              onAnswer={(reason) => setAnswer(reason ? { followUp, reason } : null)}
              onClose={() => setClosedId(followUp.checkoutStartId)}
            />
          </motion.section>
        )}
      </AnimatePresence>
      {children}
    </CheckoutFollowUpShownContext.Provider>
  );
}

type CardProps = {
  followUp: CheckoutFollowUp;
  answer: CheckoutFeedbackAnswer | null;
  /** null when saving the answer failed, so the chips come back. */
  onAnswer: (reason: CheckoutFeedbackAnswer | null) => void;
  onClose: () => void;
};

function CheckoutFollowUpCard({ followUp, answer, onAnswer, onClose }: CardProps) {
  const { checkoutStartId } = followUp;
  const [detail, setDetail] = useState("");
  const [detailSaved, setDetailSaved] = useState(false);
  const shownRef = useRef<number | null>(null);

  useEffect(() => {
    if (shownRef.current === checkoutStartId) return;
    shownRef.current = checkoutStartId;
    trackEvent(POSTHOG_EVENTS.CHECKOUT_FOLLOWUP_SHOWN, {
      plan: followUp.plan,
      interval: followUp.interval,
      source: followUp.source,
      seconds_since_checkout: Math.round((Date.now() - followUp.createdAt.getTime()) / 1000),
    });
  }, [checkoutStartId, followUp]);

  const answerMutation = api.billing.answerCheckoutFollowUp.useMutation({
    onSuccess: (_, input) => {
      if (input.reason === "dismissed") {
        trackEvent(POSTHOG_EVENTS.CHECKOUT_FOLLOWUP_DISMISSED);
      } else {
        trackEvent(POSTHOG_EVENTS.CHECKOUT_FOLLOWUP_ANSWERED, { reason: input.reason });
      }
    },
    onError: (error, input) => {
      if (input.reason === "dismissed") return;
      toast.error(error.message);
      onAnswer(null);
    },
  });

  const detailMutation = api.billing.saveCheckoutFollowUpDetail.useMutation({
    onSuccess: () => setDetailSaved(true),
    onError: (error) => toast.error(error.message),
  });

  const choose = (reason: CheckoutFeedbackAnswer) => {
    onAnswer(reason);
    answerMutation.mutate({ checkoutStartId, reason });
  };

  const close = () => {
    if (!answer) answerMutation.mutate({ checkoutStartId, reason: "dismissed" });
    onClose();
  };

  return (
    <CheckoutFollowUpView
      plan={followUp.plan}
      reopenUrl={followUp.reopenUrl}
      answer={answer}
      onChoose={choose}
      onClose={close}
      detail={detail}
      onDetailChange={setDetail}
      askDetail={answer === "other" && !detailSaved}
      savingDetail={detailMutation.isLoading || answerMutation.isLoading}
      onSaveDetail={() => detailMutation.mutate({ checkoutStartId, detail })}
    />
  );
}
