import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { checkActiveDomainDns } from "@/server/api/routers/domains/domain-dns-check.service";
import { isInternalRequest } from "@/server/lib/internal-request";

const log = logger.child({ job: "domain-dns-check" });

/**
 * Cron job endpoint that resolves active custom domains and flags the ones whose DNS no longer
 * points at Cloudflare, so the domains page shows the record to set. It also rewrites stored
 * records left over from before the Cloudflare move. Domain status is never changed.
 *
 * Schedule: 0 9 * * * (daily, alongside domain-reminders) - configured in wrangler.jsonc.
 *
 * Usage:
 * GET /api/cron/domain-dns-check
 * Headers: { "Authorization": "Bearer <CRON_SECRET>" }
 * Manual run: `bun run cron domain-dns-check --url https://ishortn.ink`
 */
export async function GET(request: Request) {
  if (!isInternalRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await checkActiveDomainDns();
    log.info(
      {
        domainsChecked: result.domainsChecked,
        issuesFound: result.issuesFound,
        issuesCleared: result.issuesCleared,
        recordsRefreshed: result.recordsRefreshed,
        inconclusive: result.inconclusive,
        errors: result.errors.length,
      },
      "domain DNS check complete",
    );
    return NextResponse.json({ success: true, result });
  } catch (error) {
    log.error({ err: error }, "domain DNS check failed");
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
