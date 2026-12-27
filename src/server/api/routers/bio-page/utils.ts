import { TRPCError } from "@trpc/server";
import { and, count, eq, isNull } from "drizzle-orm";

import { getBioEmbedBlockLimit, getBioLinkBlockLimit, getBioPageLimit } from "@/lib/billing/plans";
import { baseDomain, formatReferrerLabel } from "@/lib/core/analytics/referrer";
import { logger } from "@/lib/logger";
import { bioBlock, bioPage } from "@/server/db/schema";
import { findImpersonationText } from "@/server/lib/phishing/impersonation-text";
import { recordPlanLimitHit } from "@/server/lib/plan-limit-hits";
import { workspaceFilter } from "@/server/lib/workspace";

import type { WorkspaceTRPCContext } from "../../trpc";
import type { PlanLimitKey } from "@/lib/billing/plan-limits";
import type { Plan } from "@/lib/billing/plans";
import type { db } from "@/server/db";
import type { BioPage, BioPageTheme } from "@/server/db/schema";
import type { SQL } from "drizzle-orm";

type TransactionClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

// Handles live at /p/<slug>, but we still exclude every top-level app route name
// defensively (in case bio pages are ever lifted to the root namespace) plus
// common brand/impersonation terms. Uniqueness is also enforced at the DB level.
export const RESERVED_BIO_SLUGS = new Set([
  "p",
  "api",
  "trpc",
  "dashboard",
  "auth",
  "account",
  "teams",
  "team",
  "blocked",
  "expired",
  "cloaked",
  "verified-redirect",
  "verify-password",
  "blog",
  "changelog",
  "privacy",
  "terms",
  "abuse",
  "features",
  "pricing",
  "compare",
  "solutions",
  "qr-code-generator",
  "utm-builder",
  "url-expander",
  "link-tracker",
  "qr-code-tracker",
  "google-review-qr-code",
  "instagram-link-shortener",
  "tiktok-link-shortener",
  "google-drive-link-shortener",
  "youtube-link-shortener",
  "whatsapp-link-generator",
  "gerador-de-link-whatsapp",
  "pemendek-link",
  "admin",
  "settings",
  "login",
  "logout",
  "signup",
  "sign-up",
  "sign-in",
  "signin",
  "new",
  "opengraph-image",
  "favicon",
  "robots",
  "sitemap",
  "www",
  "app",
  "mail",
  "support",
  "help",
  "status",
  "about",
  "contact",
  "ishortn",
  "null",
  "undefined",
]);

export function assertSlugAllowed(slug: string): void {
  if (RESERVED_BIO_SLUGS.has(slug.toLowerCase())) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "That handle is reserved. Please choose another.",
    });
  }
}

/** Enforce the per-plan bio-page count cap for the current workspace. */
export async function checkBioPageLimit(ctx: WorkspaceTRPCContext): Promise<void> {
  const limit = getBioPageLimit(ctx.workspace.plan);
  if (limit === undefined) return; // unlimited (Ultra / team workspaces)

  const [row] = await ctx.db
    .select({ count: count() })
    .from(bioPage)
    .where(workspaceFilter(ctx.workspace, bioPage.userId, bioPage.teamId));

  const current = Number(row?.count ?? 0);
  if (current >= limit) {
    await recordPlanLimitHit({
      userId: ctx.auth.userId,
      limitKey: "bio_pages",
      plan: ctx.workspace.plan,
    });
    throw new TRPCError({
      code: "FORBIDDEN",
      message:
        ctx.workspace.plan === "free"
          ? `You've reached the free plan limit of ${limit} bio page. Upgrade to Pro for more.`
          : `You've reached your plan's limit of ${limit} bio pages. Upgrade to Ultra for unlimited pages.`,
    });
  }
}

// Block types with a per-page cap on some plans. Only those two are counted:
// link blocks are backed by a link row, embeds load third-party players.
const BLOCK_CAPS = {
  link: {
    limit: getBioLinkBlockLimit,
    limitKey: "bio_link_blocks",
    message: (limit: number) =>
      `The free plan allows ${limit} link blocks per bio page. Upgrade to Pro for unlimited link blocks.`,
  },
  embed: {
    limit: getBioEmbedBlockLimit,
    limitKey: "bio_embed_blocks",
    message: (limit: number) =>
      `The free plan allows ${limit} embed ${limit === 1 ? "block" : "blocks"} per bio page. Upgrade to Pro for unlimited embeds.`,
  },
} satisfies Record<
  string,
  {
    limit: (plan: Plan) => number | undefined;
    limitKey: PlanLimitKey;
    message: (limit: number) => string;
  }
>;

export type CappedBioBlockType = keyof typeof BLOCK_CAPS;

/** Throws when a bio page already holds its plan's maximum number of `type` blocks. */
export function assertBioBlockCapacity(
  plan: Plan,
  type: CappedBioBlockType,
  currentBlocks: number,
): void {
  const cap = BLOCK_CAPS[type];
  const limit = cap.limit(plan);
  if (limit === undefined || currentBlocks < limit) return;

  throw new TRPCError({ code: "FORBIDDEN", message: cap.message(limit) });
}

/** Throws when `count` blocks of `type` wouldn't fit on a new, empty bio page. */
export async function assertNewBioPageBlocksFit(
  plan: Plan,
  userId: string,
  type: CappedBioBlockType,
  count: number,
): Promise<void> {
  if (count === 0) return;
  try {
    // The last of `count` blocks is added when the page holds the other count - 1.
    assertBioBlockCapacity(plan, type, count - 1);
  } catch (error) {
    await recordPlanLimitHit({ userId, limitKey: BLOCK_CAPS[type].limitKey, plan });
    throw error;
  }
}

async function assertBioBlockCountUnderCap(
  client: TransactionClient | typeof db,
  plan: Plan,
  bioPageId: number,
  userId: string,
  type: CappedBioBlockType,
): Promise<void> {
  const [row] = await client
    .select({ count: count() })
    .from(bioBlock)
    .where(and(eq(bioBlock.bioPageId, bioPageId), eq(bioBlock.type, type)));

  try {
    assertBioBlockCapacity(plan, type, Number(row?.count ?? 0));
  } catch (error) {
    // Root db, not tx: the transaction rolls back on this throw.
    await recordPlanLimitHit({ userId, limitKey: BLOCK_CAPS[type].limitKey, plan });
    throw error;
  }
}

/**
 * Unlocked early version of lockBioBlockCapacity, for adds that do slow work
 * (a provider request) before their transaction: a page that is already full
 * fails fast. The locked check inside the transaction still decides.
 */
export async function precheckBioBlockCapacity(
  client: typeof db,
  plan: Plan,
  bioPageId: number,
  userId: string,
  type: CappedBioBlockType,
): Promise<void> {
  if (BLOCK_CAPS[type].limit(plan) === undefined) return;
  await assertBioBlockCountUnderCap(client, plan, bioPageId, userId, type);
}

/**
 * Enforce the per-plan cap on `type` blocks for one bio page, inside the
 * transaction that inserts the block. Locking the page row first serializes
 * concurrent adds to the same page, and because the lock is the transaction's
 * first read, the count's snapshot is taken after it and sees every block
 * committed by the add that held the lock before us. Uncapped plans skip both
 * queries.
 */
export async function lockBioBlockCapacity(
  tx: TransactionClient,
  plan: Plan,
  bioPageId: number,
  userId: string,
  type: CappedBioBlockType,
): Promise<void> {
  if (BLOCK_CAPS[type].limit(plan) === undefined) return;

  await tx.select({ id: bioPage.id }).from(bioPage).where(eq(bioPage.id, bioPageId)).for("update");
  await assertBioBlockCountUnderCap(tx, plan, bioPageId, userId, type);
}

/** Public lookups (pages and OG images): published and not taken down by an admin. */
export function servableBioPageWhere(condition: SQL): SQL | undefined {
  return and(condition, eq(bioPage.isPublished, true), isNull(bioPage.blockedAt));
}

// The owner is the page's userId, also for team pages. Read through the `user` relation.
export const PUBLIC_BIO_OWNER_COLUMNS = {
  deletedAt: true,
  banned: true,
  restrictedAt: true,
} as const;

type PublicBioOwner = { deletedAt: Date | null; banned: boolean | null; restrictedAt: Date | null };

/**
 * A deleted, banned or restricted owner's pages 404 without touching isPublished, so lifting the
 * ban or restriction brings them back as they were.
 */
export function isBioOwnerServable(owner: PublicBioOwner | null | undefined): boolean {
  if (!owner) return true;
  return !owner.deletedAt && !owner.banned && !owner.restrictedAt;
}

/** How long a new free account's bio pages stay out of search indexes. */
export const NEW_FREE_BIO_NOINDEX_MS = 14 * 24 * 60 * 60 * 1000;

/**
 * Brand-new free accounts are where link-building spam signs up, so their pages (and any page
 * with nothing to show) are noindexed until the account has some age. Paid and team pages, and
 * free accounts older than the window, stay indexable.
 */
export function shouldNoindexBioPage(input: {
  plan: Plan;
  ownerCreatedAt: Date | null;
  visibleBlockCount: number;
  now?: number;
}): boolean {
  if (input.visibleBlockCount === 0) return true;
  if (input.plan !== "free") return false;
  // A missing signup date can't prove the account is old.
  if (!input.ownerCreatedAt) return true;
  return (input.now ?? Date.now()) - input.ownerCreatedAt.getTime() < NEW_FREE_BIO_NOINDEX_MS;
}

export const BIO_TEXT_REJECTED_MESSAGE =
  "This text reads like an account or sign-in notice, which bio pages can't show. If this is a mistake, please contact support.";

const textCheckLog = logger.child({ component: "bio-page.text-check" });

/** New-content check for the text a bio page shows (titles, headings, text blocks). */
export function assertBioTextAllowed(
  ctx: Pick<WorkspaceTRPCContext, "auth">,
  texts: (string | null | undefined)[],
): void {
  const match = findImpersonationText(texts);
  if (!match) return;
  textCheckLog.warn({ userId: ctx.auth.userId, match }, "bio page text rejected");
  throw new TRPCError({ code: "BAD_REQUEST", message: BIO_TEXT_REJECTED_MESSAGE });
}

/** In-memory ownership check mirroring workspaceFilter (for already-loaded rows). */
export function pageBelongsToWorkspace(
  ctx: WorkspaceTRPCContext,
  page: Pick<BioPage, "userId" | "teamId">,
): boolean {
  if (ctx.workspace.type === "team") {
    return page.teamId === ctx.workspace.teamId;
  }
  return page.teamId === null && page.userId === ctx.workspace.userId;
}

/** Translate a MySQL unique-constraint violation into a friendly CONFLICT. */
export function rethrowBioDuplicate(error: Error): never {
  // drizzle-orm >= 0.44 wraps driver errors in DrizzleQueryError; the original
  // mysql2 error (with the constraint name) lives at error.cause.
  const message =
    error.cause instanceof Error ? `${error.message} ${error.cause.message}` : error.message;
  if (/bio_slug_unique/.test(message)) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "That handle is already taken. Please choose another.",
    });
  }
  if (/bio_custom_domain_unique/.test(message)) {
    throw new TRPCError({
      code: "CONFLICT",
      message: "That custom domain is already used by another bio page.",
    });
  }
  throw error;
}

/**
 * Whether a theme the editor resends matches the stored one. MySQL JSON
 * columns don't keep key order, so fields are compared one by one.
 */
export function sameBioTheme(a: BioPageTheme, b: BioPageTheme | null): boolean {
  if (!b) return false;
  const bgA = a.background;
  const bgB = b.background;
  const sameBackground =
    bgA === undefined || bgB === undefined
      ? bgA === bgB
      : bgA.type === bgB.type &&
        bgA.color === bgB.color &&
        bgA.from === bgB.from &&
        bgA.to === bgB.to;
  return (
    sameBackground &&
    a.preset === b.preset &&
    a.accentColor === b.accentColor &&
    a.buttonStyle === b.buttonStyle &&
    a.font === b.font
  );
}

// `clicks` is the row's count (clicks or views); it matches BarList's record shape.
export type BreakdownRow = { name: string; clicks: number };

const BREAKDOWN_LIMIT = 10;

export const countryLabel = (value: string) => value.trim() || "Unknown";

// ua-parser-js reports "mobile"/"tablet" while the fallback writes "Mobile"/"Desktop".
export const deviceLabel = (value: string) => {
  const trimmed = value.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "Unknown";
};

// New rows already hold the registrable domain (`parseReferrer`), but older rows
// may hold a full URL, so subdomains like l.instagram.com still need folding.
export const referrerHostLabel = (value: string) => {
  const label = formatReferrerLabel(value);
  return label.includes(".") ? baseDomain(label) : label;
};

/**
 * Turn grouped visit counts into the top rows of a breakdown. Several stored
 * values can share a label (null and "" are both Unknown, "null" and "direct"
 * are both Direct), so labels are merged before the cut, and the remainder is
 * folded into "Other" so the rows always sum to the total.
 */
export function buildBreakdown(
  rows: { value: string | null; count: number }[],
  label: (value: string) => string,
): BreakdownRow[] {
  const merged = new Map<string, number>();
  for (const row of rows) {
    const name = label(row.value ?? "");
    merged.set(name, (merged.get(name) ?? 0) + Number(row.count));
  }
  const sorted = [...merged]
    .map(([name, clicks]) => ({ name, clicks }))
    .filter((r) => r.clicks > 0)
    .sort((a, b) => b.clicks - a.clicks || a.name.localeCompare(b.name));
  if (sorted.length <= BREAKDOWN_LIMIT) return sorted;

  const top = sorted.slice(0, BREAKDOWN_LIMIT);
  const rest = sorted.slice(BREAKDOWN_LIMIT).reduce((sum, r) => sum + r.clicks, 0);
  const other = top.find((r) => r.name === "Other");
  if (other) {
    other.clicks += rest;
    return top.sort((a, b) => b.clicks - a.clicks || a.name.localeCompare(b.name));
  }
  return [...top, { name: "Other", clicks: rest }];
}
