import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { isInternalRequest } from "@/server/lib/internal-request";
import { sendProDomainSetupEmails } from "@/server/lib/pro-domain-setup";

const log = logger.child({ job: "pro-domain-setup" });

/**
 * Cron job endpoint for the custom-domain setup email: one email to Pro and Ultra accounts whose
 * subscription is 3+ days old and that haven't added a custom domain.
 *
 * Schedule: 0 9 * * * (daily, shared with domain-dns-check and domain-reminders) - configured in
 * wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/pro-domain-setup
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await sendProDomainSetupEmails();
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "pro domain setup job failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
