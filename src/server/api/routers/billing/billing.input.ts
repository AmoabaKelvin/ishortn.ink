import { z } from "zod";

import {
  CHECKOUT_FEEDBACK_DETAIL_MAX_LENGTH,
  CHECKOUT_FEEDBACK_REASONS,
} from "@/lib/billing/checkout-feedback";

export const checkoutFollowUpInput = z.object({
  /** The page is the checkout's success redirect (`?checkout=success`). */
  checkoutSucceeded: z.boolean().default(false),
});

export type CheckoutFollowUpInput = z.infer<typeof checkoutFollowUpInput>;

export const answerCheckoutFollowUpInput = z.object({
  checkoutStartId: z.number().int().positive(),
  reason: z.enum(CHECKOUT_FEEDBACK_REASONS),
});

export type AnswerCheckoutFollowUpInput = z.infer<typeof answerCheckoutFollowUpInput>;

export const saveCheckoutFollowUpDetailInput = z.object({
  checkoutStartId: z.number().int().positive(),
  detail: z.string().trim().min(1).max(CHECKOUT_FEEDBACK_DETAIL_MAX_LENGTH),
});

export type SaveCheckoutFollowUpDetailInput = z.infer<typeof saveCheckoutFollowUpDetailInput>;
