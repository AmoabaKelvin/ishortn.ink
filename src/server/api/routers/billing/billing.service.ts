import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";

import { checkoutFeedback, checkoutStart } from "@/server/db/schema";
import { getCheckoutFollowUp as loadCheckoutFollowUp } from "@/server/lib/checkout-follow-up";

import type { ProtectedTRPCContext } from "../../trpc";
import type {
  AnswerCheckoutFollowUpInput,
  CheckoutFollowUpInput,
  SaveCheckoutFollowUpDetailInput,
} from "./billing.input";

export const getCheckoutFollowUp = async (
  ctx: ProtectedTRPCContext,
  input: CheckoutFollowUpInput,
) => loadCheckoutFollowUp(ctx.auth.userId, { checkoutSucceeded: input.checkoutSucceeded }, ctx.db);

/** Records the answer or dismissal for one of the user's checkout starts; the first one is kept. */
export const answerCheckoutFollowUp = async (
  ctx: ProtectedTRPCContext,
  input: AnswerCheckoutFollowUpInput,
) => {
  const userId = ctx.auth.userId;
  const start = await ctx.db.query.checkoutStart.findFirst({
    where: and(eq(checkoutStart.id, input.checkoutStartId), eq(checkoutStart.userId, userId)),
    columns: { id: true },
  });
  if (!start) throw new TRPCError({ code: "NOT_FOUND", message: "Checkout not found" });

  await ctx.db
    .insert(checkoutFeedback)
    .values({ userId, checkoutStartId: start.id, reason: input.reason })
    // A repeat (double tap, second tab) leaves the first answer in place.
    .onDuplicateKeyUpdate({ set: { checkoutStartId: sql`${checkoutFeedback.checkoutStartId}` } });

  return { success: true };
};

/** The optional words after "Something else"; only an `other` answer takes them. */
export const saveCheckoutFollowUpDetail = async (
  ctx: ProtectedTRPCContext,
  input: SaveCheckoutFollowUpDetailInput,
) => {
  await ctx.db
    .update(checkoutFeedback)
    .set({ detail: input.detail })
    .where(
      and(
        eq(checkoutFeedback.checkoutStartId, input.checkoutStartId),
        eq(checkoutFeedback.userId, ctx.auth.userId),
        eq(checkoutFeedback.reason, "other"),
      ),
    );

  return { success: true };
};
