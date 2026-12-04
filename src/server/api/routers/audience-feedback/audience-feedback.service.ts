import { eq, sql } from "drizzle-orm";

import { resolvePlan } from "@/lib/billing/plans";
import { logger } from "@/lib/logger";
import { audienceFeedback, link } from "@/server/db/schema";

import { acquisitionAnswerValues, acquisitionPromptState, shouldAskAfterFirstLink } from "./utils";

import type { ProtectedTRPCContext } from "../../trpc";
import type { SubmitAcquisitionInput } from "./audience-feedback.input";

const log = logger.child({ component: "audience-feedback.service" });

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
      columns: acquisitionRowColumns,
    }),
  ]);
  return acquisitionPromptState({ ...account, hasLinks: ownLinks.length > 0 }, row);
};

const acquisitionRowColumns = {
  submittedAt: true,
  acquisitionAnsweredAt: true,
  acquisitionDismissedAt: true,
  acquisitionDismissCount: true,
} as const;

/**
 * Whether the link-ready dialog asks the question after this person's first link. Called by link
 * creation only for a Free account's first link; a failed lookup just skips the question.
 */
export const askAcquisitionAfterFirstLink = async (ctx: ProtectedTRPCContext) => {
  const row = await ctx.db.query.audienceFeedback
    .findFirst({
      where: eq(audienceFeedback.userId, ctx.auth.userId),
      columns: acquisitionRowColumns,
    })
    .catch((err) => {
      log.warn({ err }, "acquisition lookup after first link failed");
      return null;
    });
  return row !== null && shouldAskAfterFirstLink(row);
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
