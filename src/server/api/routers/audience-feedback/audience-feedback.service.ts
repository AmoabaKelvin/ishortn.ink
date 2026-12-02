import { eq, sql } from "drizzle-orm";

import { resolvePlan } from "@/lib/billing/plans";
import { audienceFeedback, link } from "@/server/db/schema";

import { acquisitionAnswerValues, acquisitionPromptState } from "./utils";

import type { ProtectedTRPCContext } from "../../trpc";
import type { SubmitAcquisitionInput } from "./audience-feedback.input";

// The account's own plan: acquisition is asked per person, whichever workspace is open.
const getUserAccount = async (ctx: ProtectedTRPCContext) => {
  const userRecord = await ctx.db.query.user.findFirst({
    where: (table, { eq }) => eq(table.id, ctx.auth.userId),
    columns: { createdAt: true },
    with: { subscriptions: true },
  });
  return {
    plan: resolvePlan(userRecord?.subscriptions ?? null),
    createdAt: userRecord?.createdAt ?? null,
  };
};

export const getAcquisitionPrompt = async (ctx: ProtectedTRPCContext) => {
  const [account, ownLinks, row] = await Promise.all([
    getUserAccount(ctx),
    // Any link the person created, in any workspace; uses userId_idx.
    ctx.db.select({ id: link.id }).from(link).where(eq(link.userId, ctx.auth.userId)).limit(1),
    ctx.db.query.audienceFeedback.findFirst({
      where: eq(audienceFeedback.userId, ctx.auth.userId),
      columns: {
        submittedAt: true,
        acquisitionAnsweredAt: true,
        acquisitionDismissedAt: true,
        acquisitionDismissCount: true,
      },
    }),
  ]);
  return acquisitionPromptState({ ...account, hasLinks: ownLinks.length > 0 }, row);
};

export const submitAcquisition = async (
  ctx: ProtectedTRPCContext,
  input: SubmitAcquisitionInput,
  now = new Date(),
) => {
  const { plan } = await getUserAccount(ctx);
  const values = acquisitionAnswerValues(input, plan, now);
  await ctx.db
    .insert(audienceFeedback)
    .values({ userId: ctx.auth.userId, ...values })
    .onDuplicateKeyUpdate({ set: values });

  return { success: true, plan };
};

export const dismissAcquisition = async (ctx: ProtectedTRPCContext, now = new Date()) => {
  await ctx.db
    .insert(audienceFeedback)
    .values({
      userId: ctx.auth.userId,
      acquisitionDismissedAt: now,
      acquisitionDismissCount: 1,
    })
    .onDuplicateKeyUpdate({
      set: {
        acquisitionDismissedAt: now,
        acquisitionDismissCount: sql`${audienceFeedback.acquisitionDismissCount} + 1`,
      },
    });

  return { success: true };
};
