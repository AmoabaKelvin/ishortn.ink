import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { sendEventsPausedReminders } from "@/server/lib/events-paused-reminder";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "events-paused-reminder" });

/**
 * Cron job endpoint for the paused-tracking reminder: one email a month to each Free account
 * whose tracking has been paused for 72 hours with 100+ clicks dropped.
 *
 * Schedule: 10 * * * * (hourly, shared with promo-paused-notice and upgrade-nudge) - configured in wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/events-paused-reminder
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await sendEventsPausedReminders();
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "events paused reminder job failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
