import { NextResponse } from "next/server";

import { env } from "@/env.mjs";
import { logger } from "@/lib/logger";
import { sendCheckoutReminders } from "@/server/lib/checkout-reminder";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "checkout-reminder" });

/**
 * Cron job endpoint for the checkout reminder: one email to accounts that opened a checkout 2 to
 * 48 hours ago and haven't paid.
 *
 * Schedule: 10 * * * * (hourly, shared slot) - configured in wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/checkout-reminder
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Lifecycle email never goes out from the transactional sender.
  if (!env.EMAIL_FROM_LIFECYCLE) {
    log.warn("checkout reminder skipped: EMAIL_FROM_LIFECYCLE is not set");
    return NextResponse.json({ success: true, result: { skipped: "sender not configured" } });
  }

  try {
    const result = await sendCheckoutReminders();
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "checkout reminder job failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
