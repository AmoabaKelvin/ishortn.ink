import { createTRPCRouter, protectedProcedure } from "../../trpc";
import {
  answerCheckoutFollowUpInput,
  checkoutFollowUpInput,
  saveCheckoutFollowUpDetailInput,
} from "./billing.input";
import {
  answerCheckoutFollowUp,
  getCheckoutFollowUp,
  saveCheckoutFollowUpDetail,
} from "./billing.service";

export const billingRouter = createTRPCRouter({
  checkoutFollowUp: protectedProcedure
    .input(checkoutFollowUpInput)
    .query(({ ctx, input }) => getCheckoutFollowUp(ctx, input)),

  answerCheckoutFollowUp: protectedProcedure
    .input(answerCheckoutFollowUpInput)
    .mutation(({ ctx, input }) => answerCheckoutFollowUp(ctx, input)),

  saveCheckoutFollowUpDetail: protectedProcedure
    .input(saveCheckoutFollowUpDetailInput)
    .mutation(({ ctx, input }) => saveCheckoutFollowUpDetail(ctx, input)),
});
