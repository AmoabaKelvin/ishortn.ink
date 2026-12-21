import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { sendFirstClickEmails } from "@/server/lib/first-click-email";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "first-click-email" });

/**
 * Cron job endpoint for the first-click email: one email to Free accounts up to 30 days old once
 * their links get their first human click.
 *
 * Schedule: 10 * * * * (hourly, shared with first-link-nudge) - configured in wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/first-click-email
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await sendFirstClickEmails();
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "first click email job failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
