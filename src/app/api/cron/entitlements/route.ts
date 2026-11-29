import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import {
  clearUnneededOverPlanGraces,
  reconcileEntitlements,
  relinkEndedSubscriptions,
  sendDueGraceEmails,
} from "@/server/lib/entitlements/grace";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "entitlements" });

/**
 * Daily entitlements reconcile: syncs paid and failed-payment subscriptions that
 * their provider (Lemon Squeezy or Paddle) has since expired or cancelled, starts
 * and clears plan grace periods from live subscription status and feature usage,
 * catching missed billing webhooks, and sends the grace emails that are due. It also re-links
 * Lemon Squeezy rows that ended in the last 120 days to a live subscription of the same customer
 * (relinkRecentlyEndedSubscriptions, a bounded number of batches per run).
 * Idempotent, so it is also safe to call by hand (for example right after a deploy).
 *
 * With `?emails=1` it only clears over-plan graces that no longer apply and
 * sends the grace emails that are due. That runs hourly, so reminders and
 * end-of-grace emails go out within an hour of when they are due instead of
 * waiting for the next daily run.
 *
 * With `?relink=1[&after=<id>]` it only re-links Lemon Squeezy rows whose subscription has ended
 * to a live subscription of the same customer (relinkEndedSubscriptions), one batch at a time,
 * returning the re-linked user ids and `nextAfterId` for the next call (null when done). Unlike
 * the daily pass it has no age limit; run it by hand to repair older rows.
 *
 * Schedule: 0 5 * * * (reconcile, daily at 5 AM UTC) and 25 * * * * (emails) -
 * configured in wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/entitlements[?emails=1 | ?relink=1[&after=<id>]]
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const startTime = Date.now();
    const params = new URL(request.url).searchParams;
    const result =
      params.get("relink") === "1"
        ? await relinkEndedSubscriptions({ afterId: Number(params.get("after")) || 0 })
        : params.get("emails") === "1"
          ? {
              overPlanCleared: await clearUnneededOverPlanGraces(),
              emailsSent: await sendDueGraceEmails({}),
            }
          : await reconcileEntitlements();
    const durationMs = Date.now() - startTime;
    log.info({ durationMs, ...result }, "entitlements reconcile complete");

    return NextResponse.json({ success: true, result, duration: `${durationMs}ms` });
  } catch (error) {
    log.error({ err: error }, "entitlements reconcile failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
