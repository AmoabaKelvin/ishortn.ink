import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { syncInternalAccounts } from "@/server/lib/internal-accounts";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "internal-accounts" });

/**
 * Cron job endpoint that flags team, QA and smoke-test accounts (User.isInternal) and their
 * checkout starts, for rows written before the flag existed or before an email change
 * (src/server/lib/internal-accounts.ts). New accounts are flagged when their row is created.
 *
 * Schedule: 10 * * * * (hourly, shared slot) - configured in wrangler.jsonc
 *
 * Usage:
 * GET /api/cron/internal-accounts
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await syncInternalAccounts();
    log.info(result, "internal accounts synced");
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "internal accounts sync failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
