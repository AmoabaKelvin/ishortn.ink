import { TRPCError } from "@trpc/server";
import { formatDistanceStrict } from "date-fns";
import { and, count, eq, gte } from "drizzle-orm";

import { linkSafetyReview, user } from "@/server/db/schema";
import { sendSafetyReviewRequestNotification } from "@/server/lib/notifications/discord";

import type { WorkspaceTRPCContext } from "../../trpc";
import type { RequestSafetyReviewInput } from "./link.input";

export const SAFETY_REVIEWS_PER_DAY = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Stores a user's request to review a destination the safety check refused and tells the admin
 * channel. Re-runs no check and allows nothing: an admin approves or rejects it by hand.
 */
export const requestSafetyReview = async (
  ctx: WorkspaceTRPCContext,
  input: RequestSafetyReviewInput,
  notify = sendSafetyReviewRequestNotification,
) => {
  const now = new Date();
  const userId = ctx.auth.userId;

  const [reviewId, account] = await Promise.all([
    ctx.db.transaction(async (tx) => {
      const [recent] = await tx
        .select({ value: count() })
        .from(linkSafetyReview)
        .where(
          and(
            eq(linkSafetyReview.userId, userId),
            gte(linkSafetyReview.createdAt, new Date(now.getTime() - DAY_MS)),
          ),
        );
      if ((recent?.value ?? 0) >= SAFETY_REVIEWS_PER_DAY) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: `You can ask for ${SAFETY_REVIEWS_PER_DAY} reviews a day. Please try again tomorrow.`,
        });
      }
      const [inserted] = await tx
        .insert(linkSafetyReview)
        .values({ userId, url: input.url, outcome: input.outcome });
      return inserted.insertId;
    }),
    ctx.db.query.user.findFirst({ where: eq(user.id, userId), columns: { createdAt: true } }),
  ]);

  const { plan, type } = ctx.workspace;
  await notify({
    reviewId,
    host: new URL(input.url).hostname,
    outcome: input.outcome,
    accountAge: account?.createdAt ? formatDistanceStrict(account.createdAt, now) : "unknown",
    plan: type === "team" ? `${plan} (team)` : plan,
  });
};
