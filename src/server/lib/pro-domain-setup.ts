import { and, asc, eq, exists, gt, inArray, isNull, lte, or } from "drizzle-orm";

import { resolvePlan, type Plan } from "@/lib/billing/plans";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import { customDomain, subscription, team, user } from "@/server/db/schema";

import {
  sendProDomainSetupEmail,
  type SendProDomainSetupInput,
} from "./notifications/pro-domain-setup";
import { isSuppressedSql } from "./notifications/suppression";

const log = logger.child({ component: "pro-domain-setup" });

const DAY_MS = 24 * 60 * 60 * 1000;
export const PRO_DOMAIN_SETUP_MIN_SUBSCRIPTION_AGE_MS = 3 * DAY_MS;
/** Subscription statuses that get the email; cancelled, expired, unpaid and past_due don't. */
export const PRO_DOMAIN_SETUP_STATUSES = ["active", "on_trial"];
const PRO_DOMAIN_SETUP_MAX_SENDS = 50;
const BATCH_SIZE = 100;

// mysql2 returns `exists (...)` as 0 or 1.
const isTrue = (value: number | string) => Number(value) === 1;

export type ProDomainSetupCandidate = {
  email: string | null;
  plan: Plan;
  subscriptionStatus: string | null;
  subscriptionCreatedAt: Date | null;
  banned: boolean | null;
  restrictedAt: Date | null;
  deletedAt: Date | null;
  productEmailsEnabled: boolean;
  domainSetupNudgeSentAt: Date | null;
  /** Any CustomDomain row in the personal workspace or a team the account owns, in any state. */
  hasDomain: boolean;
  /** The address has an active hard bounce or complaint. */
  emailSuppressed: boolean;
};

/**
 * Whether an account is due its one custom-domain setup email at `now`: an active or trialling
 * Pro or Ultra subscription at least 3 days old, no custom domain anywhere it owns, can be
 * emailed, and hasn't had the email before.
 */
export function isProDomainSetupDue(candidate: ProDomainSetupCandidate, now: Date): boolean {
  if (!candidate.email || !candidate.subscriptionCreatedAt) return false;
  if (!PRO_DOMAIN_SETUP_STATUSES.includes(candidate.subscriptionStatus ?? "")) return false;
  const age = now.getTime() - candidate.subscriptionCreatedAt.getTime();
  if (age < PRO_DOMAIN_SETUP_MIN_SUBSCRIPTION_AGE_MS) return false;
  return (
    candidate.plan !== "free" &&
    !candidate.hasDomain &&
    !candidate.domainSetupNudgeSentAt &&
    !candidate.banned &&
    !candidate.restrictedAt &&
    !candidate.deletedAt &&
    candidate.productEmailsEnabled &&
    !candidate.emailSuppressed
  );
}

type SendSetupEmail = (input: SendProDomainSetupInput) => Promise<boolean>;

/**
 * Emails every paying account that is due the custom-domain setup email, up to 50 per run. Each
 * account is claimed (`domainSetupNudgeSentAt` set while still null) before its email goes out,
 * so overlapping runs can't both send; the claim is released only when the send is rejected, so
 * the next daily run retries it.
 */
export async function sendProDomainSetupEmails({
  now = new Date(),
  send = sendProDomainSetupEmail,
  maxSends = PRO_DOMAIN_SETUP_MAX_SENDS,
}: { now?: Date; send?: SendSetupEmail; maxSends?: number } = {}) {
  const counts = { checked: 0, sent: 0, skipped: 0, failed: 0 };
  const subscribedBefore = new Date(now.getTime() - PRO_DOMAIN_SETUP_MIN_SUBSCRIPTION_AGE_MS);
  let cursor = 0;

  while (counts.sent < maxSends) {
    // Live subscriptions are a small table, so the scan starts there; the rest of the rules are
    // applied by isProDomainSetupDue so they live in one place.
    const rows = await db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        banned: user.banned,
        restrictedAt: user.restrictedAt,
        deletedAt: user.deletedAt,
        productEmailsEnabled: user.productEmailsEnabled,
        domainSetupNudgeSentAt: user.domainSetupNudgeSentAt,
        subscription,
        hasDomain: exists(
          db
            .select({ id: customDomain.id })
            .from(customDomain)
            .where(
              or(
                eq(customDomain.userId, user.id),
                inArray(
                  customDomain.teamId,
                  db.select({ id: team.id }).from(team).where(eq(team.ownerId, user.id)),
                ),
              ),
            ),
        ).mapWith(isTrue),
        emailSuppressed: isSuppressedSql(user.email).mapWith(isTrue),
      })
      .from(subscription)
      .innerJoin(user, eq(user.id, subscription.userId))
      .where(
        and(
          gt(subscription.id, cursor),
          inArray(subscription.status, PRO_DOMAIN_SETUP_STATUSES),
          lte(subscription.createdAt, subscribedBefore),
          isNull(user.domainSetupNudgeSentAt),
        ),
      )
      .orderBy(asc(subscription.id))
      .limit(BATCH_SIZE);
    if (!rows.length) break;
    cursor = rows[rows.length - 1]!.subscription.id;

    for (const row of rows) {
      if (counts.sent >= maxSends) break;
      counts.checked++;
      const plan = resolvePlan(row.subscription, now.getTime());
      const candidate = {
        ...row,
        plan,
        subscriptionStatus: row.subscription.status,
        subscriptionCreatedAt: row.subscription.createdAt,
      };
      if (!row.email || plan === "free" || !isProDomainSetupDue(candidate, now)) {
        counts.skipped++;
        continue;
      }

      const [claim] = await db
        .update(user)
        .set({ domainSetupNudgeSentAt: now })
        .where(and(eq(user.id, row.id), isNull(user.domainSetupNudgeSentAt)));
      if (claim.affectedRows !== 1) {
        counts.skipped++;
        continue;
      }

      if (await send({ userId: row.id, email: row.email, name: row.name, plan })) {
        counts.sent++;
      } else {
        counts.failed++;
        await db.update(user).set({ domainSetupNudgeSentAt: null }).where(eq(user.id, row.id));
      }
    }

    if (rows.length < BATCH_SIZE) break;
  }

  log.info(counts, "pro domain setup emails processed");
  return counts;
}
