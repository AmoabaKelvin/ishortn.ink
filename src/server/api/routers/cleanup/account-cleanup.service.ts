import { clerkClient } from "@clerk/nextjs/server";
import { and, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import { DELETION_GRACE_PERIOD_DAYS, purgeDateFor } from "@/lib/account-deletion/constants";
import { buildCacheKey, deleteFromCache } from "@/lib/core/cache";
import { logger } from "@/lib/logger";
import { db } from "@/server/db";
import {
  accountDeletion,
  accountTransfer,
  audienceFeedback,
  bioBlock,
  bioPage,
  bioPageView,
  bioPageViewDailySummary,
  campaign,
  customDomain,
  feedback,
  flaggedLink,
  folder,
  folderPermission,
  geoRule,
  heldVisit,
  link,
  linkMilestone,
  linkSafetyRecheck,
  linkTag,
  linkVisit,
  linkVisitDailySummary,
  qrcode,
  qrPreset,
  scheduledReport,
  siteSettings,
  subscription,
  tag,
  teamMember,
  token,
  uniqueBioPageView,
  uniqueLinkVisit,
  user,
  userAttribution,
  utmTemplate,
  webhook,
  webhookDelivery,
  weeklySummaryEmail,
} from "@/server/db/schema";
import { reserveLinkAliases } from "@/server/lib/reserved-alias";

import { deleteCustomHostname } from "../domains/cloudflare";

const log = logger.child({ job: "cleanup-accounts" });

// ponytail: caps IN-list size; raise if the purge gets slow.
function chunk<T>(items: T[], size = 500): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export interface AccountCleanupResult {
  accountsDeleted: number;
  linksDeleted: number;
  bioPagesDeleted: number;
  failures: number;
}

async function deleteClerkUser(userId: string): Promise<void> {
  await (await clerkClient()).users.deleteUser(userId);
}

// Personal resources only; team-owned rows and the AccountDeletion survey row stay.
// `deleteAuthUser` is a seam for tests; callers use the default.
export async function cleanupDeletedAccounts(
  deleteAuthUser: (userId: string) => Promise<void> = deleteClerkUser,
): Promise<AccountCleanupResult> {
  const result: AccountCleanupResult = {
    accountsDeleted: 0,
    linksDeleted: 0,
    bioPagesDeleted: 0,
    failures: 0,
  };

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - DELETION_GRACE_PERIOD_DAYS);

  const usersToDelete = await db.query.user.findMany({
    where: and(isNotNull(user.deletedAt), lt(user.deletedAt, cutoffDate)),
    columns: { id: true, email: true },
  });

  for (const record of usersToDelete) {
    try {
      if (await purgeAccount(record.id, result, deleteAuthUser)) result.accountsDeleted += 1;
    } catch (err) {
      result.failures += 1;
      log.error({ err, userId: record.id }, "failed to purge account; will retry next run");
    }
  }

  return result;
}

async function purgeAccount(
  userId: string,
  result: AccountCleanupResult,
  deleteAuthUser: (userId: string) => Promise<void>,
): Promise<boolean> {
  const [links, bioPages, domains, folders, webhooks] = await Promise.all([
    db
      .select({ id: link.id, alias: link.alias, domain: link.domain })
      .from(link)
      .where(and(eq(link.userId, userId), isNull(link.teamId))),
    db
      .select({ id: bioPage.id })
      .from(bioPage)
      .where(and(eq(bioPage.userId, userId), isNull(bioPage.teamId))),
    db
      .select({ domain: customDomain.domain })
      .from(customDomain)
      .where(and(eq(customDomain.userId, userId), isNull(customDomain.teamId))),
    db
      .select({ id: folder.id })
      .from(folder)
      .where(and(eq(folder.userId, userId), isNull(folder.teamId))),
    db
      .select({ id: webhook.id })
      .from(webhook)
      .where(and(eq(webhook.userId, userId), isNull(webhook.teamId))),
  ]);

  const linkIds = links.map((l) => l.id);
  const bioPageIds = bioPages.map((p) => p.id);
  const folderIds = folders.map((f) => f.id);
  const webhookIds = webhooks.map((w) => w.id);

  const purged = await db.transaction(async (tx) => {
    // Row lock: a restore racing this purge either lands first (and we skip) or
    // waits until the account is gone.
    const [current] = await tx
      .select({ deletedAt: user.deletedAt })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");

    if (!current?.deletedAt || purgeDateFor(current.deletedAt) > new Date()) return false;

    // Clerk first, so nobody signs in mid-purge. Failure aborts; next run retries.
    try {
      await deleteAuthUser(userId);
    } catch (err) {
      // SAFETY: Clerk's backend SDK throws errors carrying a numeric `status`;
      // reading it off an unknown shape yields undefined, which we rethrow. A 404
      // means the identity is already gone, which is not a failure.
      const status = (err as { status?: number }).status;
      if (status !== 404) throw err;
    }

    // Before the customDomain rows go, or a failed hostname can't be found again.
    await Promise.all(domains.map((d) => (d.domain ? deleteCustomHostname(d.domain) : undefined)));

    for (const ids of chunk(linkIds)) {
      await tx.delete(linkVisit).where(inArray(linkVisit.linkId, ids));
      await tx.delete(heldVisit).where(inArray(heldVisit.linkId, ids));
      await tx.delete(uniqueLinkVisit).where(inArray(uniqueLinkVisit.linkId, ids));
      await tx.delete(linkVisitDailySummary).where(inArray(linkVisitDailySummary.linkId, ids));
      await tx.delete(linkTag).where(inArray(linkTag.linkId, ids));
      await tx.delete(linkMilestone).where(inArray(linkMilestone.linkId, ids));
      await tx.delete(geoRule).where(inArray(geoRule.linkId, ids));
      await tx.delete(flaggedLink).where(inArray(flaggedLink.linkId, ids));
      await tx.delete(linkSafetyRecheck).where(inArray(linkSafetyRecheck.linkId, ids));
    }

    for (const ids of chunk(bioPageIds)) {
      await tx.delete(bioBlock).where(inArray(bioBlock.bioPageId, ids));
      await tx.delete(bioPageView).where(inArray(bioPageView.bioPageId, ids));
      await tx.delete(heldVisit).where(inArray(heldVisit.bioPageId, ids));
      await tx.delete(uniqueBioPageView).where(inArray(uniqueBioPageView.bioPageId, ids));
      await tx
        .delete(bioPageViewDailySummary)
        .where(inArray(bioPageViewDailySummary.bioPageId, ids));
    }

    for (const ids of chunk(folderIds)) {
      await tx.delete(folderPermission).where(inArray(folderPermission.folderId, ids));
    }

    for (const ids of chunk(webhookIds)) {
      await tx.delete(webhookDelivery).where(inArray(webhookDelivery.webhookId, ids));
    }

    const ownedLinks = and(eq(link.userId, userId), isNull(link.teamId));
    await reserveLinkAliases(tx, ownedLinks, "purged");
    const deletedLinks = await tx.delete(link).where(ownedLinks);
    result.linksDeleted += deletedLinks[0].affectedRows;

    const deletedBioPages = await tx
      .delete(bioPage)
      .where(and(eq(bioPage.userId, userId), isNull(bioPage.teamId)));
    result.bioPagesDeleted += deletedBioPages[0].affectedRows;

    await tx.delete(qrcode).where(and(eq(qrcode.userId, userId), isNull(qrcode.teamId)));
    await tx.delete(qrPreset).where(and(eq(qrPreset.userId, userId), isNull(qrPreset.teamId)));
    await tx.delete(folder).where(and(eq(folder.userId, userId), isNull(folder.teamId)));
    await tx.delete(folderPermission).where(eq(folderPermission.userId, userId));
    await tx.delete(tag).where(and(eq(tag.userId, userId), isNull(tag.teamId)));
    await tx
      .delete(utmTemplate)
      .where(and(eq(utmTemplate.userId, userId), isNull(utmTemplate.teamId)));
    // Holds recipients' email addresses; team schedules go with their team.
    await tx
      .delete(scheduledReport)
      .where(and(eq(scheduledReport.userId, userId), isNull(scheduledReport.teamId)));
    // Holds signing secrets; team endpoints go with their team.
    await tx.delete(webhook).where(and(eq(webhook.userId, userId), isNull(webhook.teamId)));
    await tx.delete(campaign).where(and(eq(campaign.userId, userId), isNull(campaign.teamId)));
    await tx
      .delete(customDomain)
      .where(and(eq(customDomain.userId, userId), isNull(customDomain.teamId)));
    await tx
      .delete(siteSettings)
      .where(and(eq(siteSettings.userId, userId), isNull(siteSettings.teamId)));
    // Team keys belong to their team and keep working without their creator.
    await tx.delete(token).where(and(eq(token.userId, userId), isNull(token.teamId)));
    await tx.delete(subscription).where(eq(subscription.userId, userId));
    await tx.delete(audienceFeedback).where(eq(audienceFeedback.userId, userId));
    await tx.delete(userAttribution).where(eq(userAttribution.userId, userId));
    await tx.delete(weeklySummaryEmail).where(eq(weeklySummaryEmail.userId, userId));
    await tx.delete(feedback).where(eq(feedback.userId, userId));
    await tx.delete(teamMember).where(eq(teamMember.userId, userId));
    await tx
      .delete(accountTransfer)
      .where(or(eq(accountTransfer.fromUserId, userId), eq(accountTransfer.toUserId, userId)));

    await tx.delete(user).where(eq(user.id, userId));

    await tx
      .update(accountDeletion)
      .set({ purgedAt: sql`CURRENT_TIMESTAMP` })
      .where(eq(accountDeletion.userId, userId));

    return true;
  });

  if (!purged) {
    log.info({ userId }, "account no longer eligible for purge; skipping");
    return false;
  }

  await Promise.allSettled(
    links.flatMap((l) => (l.alias ? [deleteFromCache(buildCacheKey(l.domain, l.alias))] : [])),
  );

  log.info({ userId, links: linkIds.length, bioPages: bioPageIds.length }, "account purged");
  return true;
}
