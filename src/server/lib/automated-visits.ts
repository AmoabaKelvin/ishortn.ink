import { sql } from "drizzle-orm";

import { linkVisit } from "@/server/db/schema";

/**
 * True for a LinkVisit that classifyAutomation labelled automated. Rows written before
 * classification (automated IS NULL) fall back to the stored parsed fields, so ranges that span
 * the change count the same way. Every human-click count uses this; nothing else re-derives it.
 */
export const automatedVisitSql = sql`(${linkVisit.automated} = 1 OR (${linkVisit.automated} IS NULL AND ((${linkVisit.browser} = 'Unknown' AND ${linkVisit.os} = 'Unknown') OR ${linkVisit.browser} = 'Chrome Headless')))`;

/** Automated visits in a grouped select; mysql2 returns SUM as a string. */
export const automatedVisitCount = () =>
  sql<number>`coalesce(sum(${automatedVisitSql}), 0)`.mapWith(Number);

/** The visits human-click counts keep: every LinkVisit automatedVisitSql doesn't label automated. */
export const humanVisitSql = sql`NOT COALESCE(${automatedVisitSql}, 0)`;
