import type { SubmitAcquisitionInput } from "./audience-feedback.input";
import type { Plan } from "@/lib/billing/plans";

// After checkout the question is skipped once it has been dismissed this many times.
export const ACQUISITION_PROMPT_MAX_DISMISSALS = 2;
// A "Not now" this recent also holds after checkout, so a plan change right after dismissing
// (often a second checkout on the same billing screen) doesn't ask again.
export const ACQUISITION_PROMPT_CHECKOUT_QUIET_MS = 24 * 60 * 60 * 1000;
// The dashboard card asks free accounts only if they signed up from this date on, so accounts that
// existed before free accounts were asked don't get it.
export const ACQUISITION_PROMPT_FREE_SINCE = new Date("2026-12-01T00:00:00Z");

type AcquisitionPromptRow = {
  submittedAt: Date | null;
  acquisitionAnsweredAt: Date | null;
  acquisitionDismissedAt: Date | null;
  acquisitionDismissCount: number;
};

export type AcquisitionPromptAccount = {
  plan: Plan;
  createdAt: Date | null;
  hasLinks: boolean;
};

export type AcquisitionPromptState = {
  plan: Plan;
  showOnDashboard: boolean;
  showAfterCheckout: boolean;
};

/** Answered here or in the full survey, which asks the same question. */
const isAnswered = (row: AcquisitionPromptRow | null | undefined) =>
  Boolean(row?.acquisitionAnsweredAt ?? row?.submittedAt);

/**
 * Whether an account still has the question open: never answered and never dismissed. Only an
 * explicit Skip, or closing the dashboard card, dismisses it; closing the link-ready dialog without
 * answering leaves it open for the dashboard card.
 */
export function shouldAskAfterFirstLink(row: AcquisitionPromptRow | null | undefined): boolean {
  return !isAnswered(row) && (row?.acquisitionDismissCount ?? 0) === 0;
}

/**
 * Whether an account should be asked how it found iShortn. The dashboard card is the fallback for
 * accounts that have links but were never asked after their first one: paid accounts, and free
 * ones that signed up on or after ACQUISITION_PROMPT_FREE_SINCE. Any dismissal ends it. Right
 * after checkout a paid account is asked again unless it dismissed within the last day or has
 * dismissed ACQUISITION_PROMPT_MAX_DISMISSALS times.
 */
export function acquisitionPromptState(
  account: AcquisitionPromptAccount,
  row: AcquisitionPromptRow | null | undefined,
  now = new Date(),
): AcquisitionPromptState {
  const { plan } = account;
  const answered = isAnswered(row);
  const dismissCount = row?.acquisitionDismissCount ?? 0;
  const isPaid = plan !== "free";
  const askable =
    isPaid ||
    (account.hasLinks &&
      account.createdAt !== null &&
      account.createdAt >= ACQUISITION_PROMPT_FREE_SINCE);
  const dismissedAt = row?.acquisitionDismissedAt;
  const dismissedAgo = dismissedAt ? now.getTime() - dismissedAt.getTime() : Infinity;

  return {
    plan,
    showOnDashboard: askable && shouldAskAfterFirstLink(row),
    showAfterCheckout:
      isPaid &&
      !answered &&
      dismissCount < ACQUISITION_PROMPT_MAX_DISMISSALS &&
      dismissedAgo >= ACQUISITION_PROMPT_CHECKOUT_QUIET_MS,
  };
}

/**
 * Columns written for an acquisition answer. Only this answer's columns: the full survey's
 * answers and its submit/dismiss state stay as they are. A blank use case keeps any earlier one.
 */
export function acquisitionAnswerValues(input: SubmitAcquisitionInput, plan: Plan, now: Date) {
  return {
    acquisitionChannel: input.acquisitionChannel,
    acquisitionDetail: input.acquisitionDetail || null,
    ...(input.useCase && { useCase: input.useCase }),
    planSnapshot: plan,
    acquisitionAnsweredAt: now,
  };
}
