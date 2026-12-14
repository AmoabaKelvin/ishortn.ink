import { and, eq, inArray, like, or } from "drizzle-orm";

import {
  configuredInternalEmails,
  INTERNAL_EMAIL_DOMAINS,
  INTERNAL_EMAIL_PREFIXES,
  INTERNAL_EMAILS,
} from "@/lib/analytics/internal-accounts";
import { db } from "@/server/db";
import { checkoutStart, user } from "@/server/db/schema";

import type { DbClient } from "@/server/lib/user-plan";

/**
 * isInternalEmail as SQL. The User table's collation compares case-insensitively, and none of the
 * listed prefixes or domains contain LIKE wildcards.
 */
export function internalEmailCondition() {
  return or(
    inArray(user.email, [...INTERNAL_EMAILS, ...configuredInternalEmails()]),
    ...[...INTERNAL_EMAIL_DOMAINS].map((domain) => like(user.email, `%@${domain}`)),
    ...INTERNAL_EMAIL_PREFIXES.map((prefix) => like(user.email, `${prefix}%`)),
  );
}

/**
 * Flags accounts whose email matches the internal lists (rows that predate User.isInternal, or
 * whose email changed after sign-up), then copies every account's flag to its checkout starts.
 * One-way: a flag set by hand is never cleared.
 */
export async function syncInternalAccounts(dbClient: Pick<DbClient, "update" | "select"> = db) {
  const [users] = await dbClient
    .update(user)
    .set({ isInternal: true })
    .where(and(eq(user.isInternal, false), internalEmailCondition()));
  const [checkouts] = await dbClient
    .update(checkoutStart)
    .set({ isInternal: true })
    .where(
      and(
        eq(checkoutStart.isInternal, false),
        inArray(
          checkoutStart.userId,
          dbClient.select({ id: user.id }).from(user).where(eq(user.isInternal, true)),
        ),
      ),
    );
  return { usersFlagged: users.affectedRows, checkoutsFlagged: checkouts.affectedRows };
}
