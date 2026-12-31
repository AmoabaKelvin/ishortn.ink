/** Answers to the in-app "what got in the way?" card shown after an unpaid checkout, in display order. */
export const CHECKOUT_FEEDBACK_OPTIONS = [
  { value: "price", label: "The price" },
  { value: "tax_total", label: "The total with tax" },
  { value: "payment_method", label: "My payment method wasn't offered" },
  { value: "card_declined", label: "My card was declined" },
  { value: "try_first", label: "I wanted to try it first" },
  { value: "just_looking", label: "Just looking" },
  { value: "other", label: "Something else" },
] as const;

export type CheckoutFeedbackAnswer = (typeof CHECKOUT_FEEDBACK_OPTIONS)[number]["value"];

/** Stored `CheckoutFeedback.reason` values: an answer, or `dismissed` when closed without one. */
export const CHECKOUT_FEEDBACK_REASONS = [
  "price",
  "tax_total",
  "payment_method",
  "card_declined",
  "try_first",
  "just_looking",
  "other",
  "dismissed",
] as const satisfies readonly (CheckoutFeedbackAnswer | "dismissed")[];

export type CheckoutFeedbackReason = (typeof CHECKOUT_FEEDBACK_REASONS)[number];

export const CHECKOUT_FEEDBACK_DETAIL_MAX_LENGTH = 300;
