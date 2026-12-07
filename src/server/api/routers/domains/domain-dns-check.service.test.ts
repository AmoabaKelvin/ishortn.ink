import { afterAll, beforeEach, describe, expect, test } from "bun:test";

import { inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import * as schema from "@/server/db/schema";

import { checkActiveDomainDns } from "./domain-dns-check.service";

import type { CustomHostnameChallenge } from "./cloudflare";
import type { DomainDnsState } from "./dns-check";

// Exercises the cron against a real MySQL. Set TEST_DATABASE_URL to run it;
// see CONTRIBUTING.md, "Database tests".
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)("domain DNS check cron (MySQL)", () => {
  const pool = mysql.createPool({ uri: testDatabaseUrl ?? "", connectionLimit: 5 });
  const db = drizzle(pool, { schema, mode: "default" });

  const GOOD = "dns_check_test_good";
  const RESTRICTED = "dns_check_test_restricted";
  const USERS = [GOOD, RESTRICTED];

  const CURRENT = "links.dns-ok.test";
  const LEGACY_RECORDS = "qr.dns-legacy.test";
  const OLD_HOST = "qr.dns-old-host.test";
  const NO_RECORD = "go.dns-missing.test";
  const FIXED = "go.dns-fixed.test";
  const PENDING = "new.dns-pending.test";
  const RESTRICTED_DOMAIN = "qr.dns-restricted.test";
  const TEST_DOMAINS = [
    CURRENT,
    LEGACY_RECORDS,
    OLD_HOST,
    NO_RECORD,
    FIXED,
    PENDING,
    RESTRICTED_DOMAIN,
  ];

  const DNS = new Map<string, DomainDnsState>([
    [CURRENT, "ok"],
    [LEGACY_RECORDS, "ok"],
    [OLD_HOST, "elsewhere"],
    [NO_RECORD, "missing"],
    [FIXED, "ok"],
    [PENDING, "elsewhere"],
    [RESTRICTED_DOMAIN, "elsewhere"],
  ]);

  const legacyRecords = [{ type: "CNAME", domain: "qr", value: "cname.vercel-dns.com" }];
  const cnameRecord = (domain: string): CustomHostnameChallenge => ({
    type: "CNAME",
    domain: domain.split(".")[0] ?? "",
    fqdn: domain,
    value: "cname.ishortn.ink",
  });
  const flaggedAt = new Date("2026-12-01T09:00:00Z");
  const HOOK_TIMEOUT_MS = 30_000;

  async function cleanup() {
    await db.delete(schema.customDomain).where(inArray(schema.customDomain.userId, USERS));
    await db.delete(schema.user).where(inArray(schema.user.id, USERS));
  }

  beforeEach(async () => {
    await cleanup();
    await db.insert(schema.user).values([
      { id: GOOD, email: "good@dns-check.test" },
      {
        id: RESTRICTED,
        email: "restricted@dns-check.test",
        restrictedAt: new Date(),
        restrictedReason: "test",
      },
    ]);
    await db.insert(schema.customDomain).values([
      {
        userId: GOOD,
        domain: CURRENT,
        status: "active",
        verificationDetails: [cnameRecord(CURRENT)],
      },
      {
        userId: GOOD,
        domain: LEGACY_RECORDS,
        status: "active",
        verificationDetails: legacyRecords,
      },
      { userId: GOOD, domain: OLD_HOST, status: "active", verificationDetails: legacyRecords },
      { userId: GOOD, domain: NO_RECORD, status: "active", verificationDetails: [] },
      {
        userId: GOOD,
        domain: FIXED,
        status: "active",
        verificationDetails: [cnameRecord(FIXED)],
        dnsIssueDetectedAt: flaggedAt,
      },
      { userId: GOOD, domain: PENDING, status: "pending" },
      { userId: RESTRICTED, domain: RESTRICTED_DOMAIN, status: "active" },
    ]);
  }, HOOK_TIMEOUT_MS);

  afterAll(async () => {
    await cleanup();
    await pool.end();
  });

  async function run() {
    const checked: string[] = [];
    const refreshed: string[] = [];
    await checkActiveDomainDns({
      // Rows other suites left behind read as a failed lookup, which writes nothing
      checkDns: async (domain) => {
        checked.push(domain);
        return DNS.get(domain) ?? "unknown";
      },
      records: async (domain) => {
        refreshed.push(domain);
        return [cnameRecord(domain)];
      },
      wwwFallback: async () => false,
    });
    const rows = await db.query.customDomain.findMany({
      where: inArray(schema.customDomain.domain, TEST_DOMAINS),
    });
    return {
      checked,
      refreshed,
      row: (domain: string) => {
        const row = rows.find((r) => r.domain === domain);
        if (!row) throw new Error(`${domain} not seeded`);
        return row;
      },
    };
  }

  test("flags active domains that point at the old host or nowhere, with the record to set", async () => {
    const { row } = await run();

    for (const domain of [OLD_HOST, NO_RECORD]) {
      expect(row(domain).dnsIssueDetectedAt).toBeInstanceOf(Date);
      expect(row(domain).verificationDetails).toEqual([cnameRecord(domain)]);
      // Reports only: the domain keeps serving
      expect(row(domain).status).toBe("active");
    }
  });

  test("rewrites pre-Cloudflare records on a domain that already points at us", async () => {
    const { row } = await run();

    expect(row(LEGACY_RECORDS).dnsIssueDetectedAt).toBeNull();
    expect(row(LEGACY_RECORDS).verificationDetails).toEqual([cnameRecord(LEGACY_RECORDS)]);
  });

  test("leaves correctly pointed domains as they are and clears a fixed one", async () => {
    const { row, refreshed } = await run();

    expect(row(CURRENT).dnsIssueDetectedAt).toBeNull();
    expect(row(CURRENT).verificationDetails).toEqual([cnameRecord(CURRENT)]);
    expect(row(CURRENT).dnsCheckedAt).toBeInstanceOf(Date);
    expect(row(FIXED).dnsIssueDetectedAt).toBeNull();
    expect(refreshed).not.toContain(CURRENT);
    expect(refreshed).not.toContain(FIXED);
  });

  test("keeps the first detection time on later runs", async () => {
    await db
      .update(schema.customDomain)
      .set({ dnsIssueDetectedAt: flaggedAt })
      .where(inArray(schema.customDomain.domain, [OLD_HOST]));

    const { row } = await run();

    expect(row(OLD_HOST).dnsIssueDetectedAt?.getTime()).toBe(flaggedAt.getTime());
  });

  test("skips pending domains and domains of restricted accounts", async () => {
    const { checked, row } = await run();

    expect(checked).not.toContain(PENDING);
    expect(checked).not.toContain(RESTRICTED_DOMAIN);
    expect(row(RESTRICTED_DOMAIN).dnsIssueDetectedAt).toBeNull();
    expect(row(RESTRICTED_DOMAIN).dnsCheckedAt).toBeNull();
  });
});
