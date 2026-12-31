import { IconCheck, IconCreditCard, IconX } from "@tabler/icons-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CHECKOUT_FEEDBACK_DETAIL_MAX_LENGTH,
  CHECKOUT_FEEDBACK_OPTIONS,
} from "@/lib/billing/checkout-feedback";
import { PLAN_NAMES } from "@/lib/billing/entitlements";

import type { CheckoutFeedbackAnswer } from "@/lib/billing/checkout-feedback";
import type { UpgradePlan } from "@/lib/billing/upgrade";

type CheckoutFollowUpViewProps = {
  plan: UpgradePlan;
  reopenUrl: string;
  /** The chip tapped; null shows the chips. */
  answer: CheckoutFeedbackAnswer | null;
  onChoose: (reason: CheckoutFeedbackAnswer) => void;
  onClose: () => void;
  /** The optional text field after "Something else". */
  askDetail: boolean;
  detail: string;
  onDetailChange: (detail: string) => void;
  savingDetail: boolean;
  onSaveDetail: () => void;
};

/** The unpaid-checkout card's markup; state and saving live in checkout-follow-up-card.tsx. */
export function CheckoutFollowUpView({
  plan,
  reopenUrl,
  answer,
  onChoose,
  onClose,
  askDetail,
  detail,
  onDetailChange,
  savingDetail,
  onSaveDetail,
}: CheckoutFollowUpViewProps) {
  return (
    <div className="pb-6">
      <div className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-border dark:bg-card">
        <div className="mb-4 flex items-start gap-3">
          <div className="shrink-0 rounded-lg bg-neutral-100 p-2 dark:bg-muted">
            <IconCreditCard
              size={18}
              stroke={1.5}
              className="text-neutral-700 dark:text-neutral-300"
            />
          </div>
          <div className="min-w-0 flex-1">
            <h3
              id="checkout-follow-up-title"
              className="text-[14px] font-medium text-neutral-900 dark:text-foreground"
            >
              Your {PLAN_NAMES[plan]} checkout didn&apos;t go through
            </h3>
            <p className="mt-0.5 text-[13px] text-neutral-500 dark:text-neutral-400">
              What got in the way? One tap helps us fix it.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-mr-1 shrink-0 rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-muted-foreground dark:hover:bg-accent dark:hover:text-foreground"
          >
            <IconX size={16} stroke={1.5} />
          </button>
        </div>

        {answer === null ? (
          <fieldset
            aria-labelledby="checkout-follow-up-title"
            className="flex min-w-0 flex-wrap gap-2"
          >
            {CHECKOUT_FEEDBACK_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                onClick={() => onChoose(option.value)}
                className="h-9 rounded-full px-3 text-[12px] font-medium"
              >
                {option.label}
              </Button>
            ))}
          </fieldset>
        ) : (
          <div className="space-y-3">
            {askDetail && (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (detail.trim()) onSaveDetail();
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <Input
                  name="detail"
                  aria-label="What got in the way? (optional)"
                  placeholder="What got in the way? (optional)"
                  value={detail}
                  maxLength={CHECKOUT_FEEDBACK_DETAIL_MAX_LENGTH}
                  onChange={(event) => onDetailChange(event.target.value)}
                  className="h-9 min-w-0 flex-1 border-neutral-200 bg-white text-[13px] placeholder:text-neutral-400 dark:border-border dark:bg-card"
                />
                <Button
                  type="submit"
                  variant="outline"
                  disabled={!detail.trim() || savingDetail}
                  className="h-9 text-[13px]"
                >
                  {savingDetail ? "Saving..." : "Save"}
                </Button>
              </form>
            )}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <output className="flex items-center gap-1.5 text-[13px] text-emerald-600 dark:text-emerald-400">
                <IconCheck size={14} stroke={2} className="shrink-0" />
                Thanks. Your checkout is still a click away.
              </output>
              <Button
                asChild
                className="h-9 rounded-lg bg-blue-600 text-[13px] font-medium text-white hover:bg-blue-700 sm:shrink-0"
              >
                <Link href={reopenUrl}>Reopen checkout</Link>
              </Button>
            </div>
            <p className="text-[12px] text-neutral-400 dark:text-muted-foreground">
              Questions? Reply to any iShortn email.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
