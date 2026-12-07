import { and, asc, eq, isNull, or } from "drizzle-orm";
import { alias } from "drizzle-orm/mysql-core";

import { env } from "@/env.mjs";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { customDomain, team, user } from "@/server/db/schema";

import {
  addCustomHostname,
  buildVerificationChallenges,
  getCustomHostname,
  getLiveCustomHostname,
  wwwFallbackActive,
} from "./cloudflare";
import { checkDomainDns } from "./dns-check";
import { dnsNeedsUpdate, domainCanGoLive } from "./domains.service";

import type { DomainDnsState } from "./dns-check";
import type { MySqlColumn } from "drizzle-orm/mysql-core";

const log = logger.child({ component: "domain-dns-check" });

// Least recently checked first, so a backlog beyond one run is picked up next time
const DOMAINS_PER_RUN = 200;
const CONCURRENCY = 10;

export type DomainDnsCheckResult = {
  domainsChecked: number;
  issuesFound: number;
  issuesCleared: number;
  recordsRefreshed: number;
  inconclusive: number;
  errors: Array<{ domain: string; error: string }>;
};

// An unmatched left join reads as null and passes.
function notModerated(account: { restrictedAt: MySqlColumn; banned: MySqlColumn }) {
  return and(isNull(account.restrictedAt), or(isNull(account.banned), eq(account.banned, false)));
}

// The current Cloudflare records for a domain, creating its custom hostname
// when it has none (rows that never made it through the migration).
async function currentRecords(domain: string) {
  let hostname = await getLiveCustomHostname(domain);
  if (!hostname) {
    const added = await addCustomHostname(domain);
    hostname = added.alreadyExists ? await getCustomHostname(domain) : added.hostname;
    log.info({ domain }, "created missing custom hostname");
  }
  return buildVerificationChallenges(domain, hostname);
}

/**
 * Resolves each active custom domain and records whether it still points at
 * Cloudflare. A domain that doesn't gets `dnsIssueDetectedAt`, which the
 * domains page shows as "DNS needs updating" with the record to set. This only
 * reports: `status` stays as it is and links keep being served.
 */
export async function checkActiveDomainDns({
  checkDns = checkDomainDns,
  records = currentRecords,
  wwwFallback = wwwFallbackActive,
}: {
  checkDns?: (domain: string) => Promise<DomainDnsState>;
  records?: typeof currentRecords;
  wwwFallback?: typeof wwwFallbackActive;
} = {}): Promise<DomainDnsCheckResult> {
  const result: DomainDnsCheckResult = {
    domainsChecked: 0,
    issuesFound: 0,
    issuesCleared: 0,
    recordsRefreshed: 0,
    inconclusive: 0,
    errors: [],
  };

  const teamOwner = alias(user, "teamOwner");

  const domains = await db
    .select({
      id: customDomain.id,
      domain: customDomain.domain,
      verificationDetails: customDomain.verificationDetails,
      dnsIssueDetectedAt: customDomain.dnsIssueDetectedAt,
    })
    .from(customDomain)
    .leftJoin(team, eq(customDomain.teamId, team.id))
    .leftJoin(user, eq(customDomain.userId, user.id))
    .leftJoin(teamOwner, eq(team.ownerId, teamOwner.id))
    .where(
      and(
        eq(customDomain.status, "active"),
        domainCanGoLive,
        or(isNull(customDomain.teamId), isNull(team.deletedAt)),
        // Restricting released these hostnames; recreating one here would undo that
        notModerated(user),
        notModerated(teamOwner),
      ),
    )
    // MySQL sorts NULL first, so never-checked rows go first
    .orderBy(asc(customDomain.dnsCheckedAt))
    .limit(DOMAINS_PER_RUN);

  const checkOne = async (row: (typeof domains)[number]) => {
    const domain = row.domain;
    if (!domain) return;

    try {
      const state = await checkDns(domain);
      if (state === "unknown") {
        // Left unchecked so the next run tries it first
        result.inconclusive++;
        return;
      }

      const misconfigured = await dnsNeedsUpdate(domain, state, wwwFallback);

      let verificationDetails;
      if (
        misconfigured ||
        // Rows written before the Cloudflare move still hold the old host's
        // record (or none), which the domains page would tell the owner to keep
        !JSON.stringify(row.verificationDetails ?? null).includes(env.CUSTOM_DOMAIN_CNAME_TARGET)
      ) {
        try {
          verificationDetails = await records(domain);
          result.recordsRefreshed++;
        } catch (error) {
          log.warn({ err: error, domain }, "couldn't refresh domain records");
          result.errors.push({
            domain,
            error: error instanceof Error ? error.message : "Unknown error",
          });
        }
      }

      const now = new Date();
      await db
        .update(customDomain)
        .set({
          dnsCheckedAt: now,
          dnsIssueDetectedAt: misconfigured ? (row.dnsIssueDetectedAt ?? now) : null,
          ...(verificationDetails && { verificationDetails }),
        })
        .where(eq(customDomain.id, row.id));

      if (misconfigured && !row.dnsIssueDetectedAt) {
        result.issuesFound++;
        log.info({ domain, state }, "active domain no longer points at Cloudflare");
      } else if (!misconfigured && row.dnsIssueDetectedAt) {
        result.issuesCleared++;
      }
    } catch (error) {
      log.error({ err: error, domain }, "domain DNS check failed");
      result.errors.push({
        domain,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  };

  for (let i = 0; i < domains.length; i += CONCURRENCY) {
    await Promise.all(domains.slice(i, i + CONCURRENCY).map(checkOne));
  }

  result.domainsChecked = domains.length;
  return result;
}
