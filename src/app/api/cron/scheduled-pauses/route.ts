import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { applyDueScheduledPauses } from "@/server/lib/billing/scheduled-pause";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "scheduled-pauses" });

/**
 * Cron job endpoint that starts Lemon Squeezy pauses at the end of the paid period
 * (src/server/lib/billing/scheduled-pause.ts). Lemon Squeezy can't schedule a pause, so the
 * request is stored when the customer pauses and sent just before renewal.
 *
 * Schedule: 5,20,35,50 * * * * (every 15 minutes, shared with webhook retries) - configured in
 * wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/scheduled-pauses
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await applyDueScheduledPauses(db);
    log.info(result, "scheduled pauses complete");
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "scheduled pauses job failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
