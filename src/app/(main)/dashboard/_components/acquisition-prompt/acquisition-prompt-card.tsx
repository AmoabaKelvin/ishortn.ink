"use client";

import { IconSpeakerphone } from "@tabler/icons-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";

import { useCheckoutFollowUpShown } from "../checkout-follow-up-card";
import { AcquisitionChips, isDashboardCardHeld } from "./acquisition-chips";
import { useDismissAcquisition } from "./acquisition-form";

import type { Plan } from "@/lib/billing/plans";

const CARD_EASE = [0.32, 0.72, 0, 1] as const;

/**
 * Fallback for accounts that have links but no answer: never asked after their first link, or they
 * closed the link-ready dialog without answering. Skip dismisses it for good.
 */
export function AcquisitionPromptCard({ plan }: { plan: Plan }) {
  const [held] = useState(isDashboardCardHeld);
  const [isOpen, setIsOpen] = useState(!held);
  const [answered, setAnswered] = useState(false);
  const dismiss = useDismissAcquisition("dashboard", plan);
  // The unpaid-checkout card asks first; this one waits for the next visit.
  const suppressed = useCheckoutFollowUpShown();

  useEffect(() => {
    if (!held && !suppressed) {
      trackEvent(POSTHOG_EVENTS.ACQUISITION_PROMPT_SHOWN, { source: "dashboard", plan });
    }
  }, [held, suppressed, plan]);

  return (
    <AnimatePresence initial={false}>
      {isOpen && !suppressed && (
        <motion.section
          key="acquisition-prompt-card"
          aria-labelledby="acquisition-prompt-title"
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: CARD_EASE }}
          className="overflow-hidden"
        >
          <div className="pb-6">
            <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-border dark:bg-card">
              <div className="mb-4 flex items-start gap-3">
                <div className="shrink-0 rounded-lg bg-neutral-100 p-2 dark:bg-muted">
                  <IconSpeakerphone
                    size={18}
                    stroke={1.5}
                    className="text-neutral-700 dark:text-neutral-300"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h3
                    id="acquisition-prompt-title"
                    className="text-[14px] font-medium text-neutral-900 dark:text-foreground"
                  >
                    How did you find iShortn?
                  </h3>
                  <p className="mt-0.5 text-[13px] text-neutral-500 dark:text-neutral-400">
                    One tap. It tells us where to reach more people like you.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    if (!answered) dismiss();
                    setIsOpen(false);
                  }}
                  className="h-9 shrink-0 text-[13px]"
                >
                  {answered ? "Close" : "Skip"}
                </Button>
              </div>
              <AcquisitionChips
                source="dashboard"
                plan={plan}
                labelledBy="acquisition-prompt-title"
                onAnsweredChange={setAnswered}
              />
            </div>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
