import { z } from "zod";

import { ATTRIBUTION_VALUE_MAX_LENGTH } from "@/lib/billing/attribution";
import {
  isCancelFeedbackValid,
  OTHER_REASON_FEEDBACK_MESSAGE,
} from "@/lib/billing/cancel-feedback";
import { PAUSE_MONTH_OPTIONS } from "@/lib/billing/plans";

const attributionValue = z.string().max(ATTRIBUTION_VALUE_MAX_LENGTH).optional();

export const createCheckoutOrUpdateInput = z.object({
  plan: z.enum(["pro", "ultra"]),
  interval: z.enum(["monthly", "annual"]).default("monthly"),
  /**
   * The `billingPlanMode` the screen rendered with. When it no longer matches the stored
   * subscription the change is refused with CONFLICT, so a screen still showing Free (or an old
   * plan) never changes a live subscription without the confirm step.
   */
  displayedPlanMode: z.enum(["free", "pro", "ultra"]).optional(),
  /**
   * Start a new checkout even though an `unpaid` subscription could be restored with a card
   * update (which is otherwise where the request is sent).
   */
  newSubscription: z.boolean().optional(),
  /** Where the checkout was started from, logged to `CheckoutStart`. */
  source: attributionValue,
  /** Campaign tags carried from the pricing page, passed to the checkout's custom data. */
  utm: z
    .object({
      utm_source: attributionValue,
      utm_medium: attributionValue,
      utm_campaign: attributionValue,
      utm_term: attributionValue,
      utm_content: attributionValue,
    })
    .optional(),
});

export type CreateCheckoutOrUpdateInput = z.infer<typeof createCheckoutOrUpdateInput>;

export const previewPlanChangeInput = createCheckoutOrUpdateInput.pick({
  plan: true,
  interval: true,
});

export const DOWNGRADE_REASONS = [
  "too_expensive",
  "not_using_features",
  "switching_to_competitor",
  "temporary_pause",
  "missing_features",
  "other",
] as const;

export const downgradeReasonLabels = {
  too_expensive: "Too expensive for my needs",
  not_using_features: "Not using the premium features",
  switching_to_competitor: "Switching to a different service",
  temporary_pause: "Taking a temporary break",
  missing_features: "Missing features I need",
  other: "Other reason",
} satisfies Record<(typeof DOWNGRADE_REASONS)[number], string>;

export const downgradeWithFeedbackInput = z
  .object({
    targetPlan: z.enum(["pro", "free"]),
    reason: z.enum(DOWNGRADE_REASONS),
    additionalFeedback: z.string().max(1000).optional(),
  })
  .refine((input) => isCancelFeedbackValid(input.reason, input.additionalFeedback), {
    message: OTHER_REASON_FEEDBACK_MESSAGE,
    path: ["additionalFeedback"],
  });

export type DowngradeWithFeedbackInput = z.infer<typeof downgradeWithFeedbackInput>;

export const pauseSubscriptionInput = z
  .object({
    months: z
      .number()
      .int()
      .refine((months) => PAUSE_MONTH_OPTIONS.some((option) => option === months), {
        message: "Choose a pause of 1 to 3 months",
      }),
    reason: z.enum(DOWNGRADE_REASONS),
    feedback: z.string().max(1000).optional(),
  })
  .refine((input) => isCancelFeedbackValid(input.reason, input.feedback), {
    message: OTHER_REASON_FEEDBACK_MESSAGE,
    path: ["feedback"],
  });

export type PauseSubscriptionInput = z.infer<typeof pauseSubscriptionInput>;

export const subscriptionInvoicesInput = z.object({
  /** Page number, from the previous page's `nextCursor`. */
  cursor: z.number().int().min(1).max(1000).optional(),
});

export type SubscriptionInvoicesInput = z.infer<typeof subscriptionInvoicesInput>;
