import { z } from "zod";

import { normalizeSocialUrl } from "@/components/bio/social-links";
import { BROWSER_USER_AGENT, readCapped } from "@/server/lib/metadata";

import { MAX_IMPORTED_LINKS } from "./bio-page.input";

import type { BioSocialLink } from "@/server/db/schema";

// Import from a public Linktree page. Only linktr.ee is ever fetched: the user's URL is reduced to
// a username and the request URL is rebuilt from it, so no other host can be reached.

const LINKTREE_HOSTS = new Set(["linktr.ee", "www.linktr.ee"]);
// Linktree usernames are letters, digits, underscores and periods.
const USERNAME_RE = /^[A-Za-z0-9_.]{1,64}$/;
const FETCH_TIMEOUT_MS = 5_000;
const MAX_PAGE_BYTES = 1_000_000;
// The cap our avatar upload accepts (storage/image-upload.service.ts).
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_SOCIALS = 20; // bioSocialLinkSchema's array max

export const LINKTREE_ERRORS = {
  invalidUrl: "Paste your Linktree address, like https://linktr.ee/yourname.",
  notFound: "We couldn't find that Linktree page. Check the address and try again.",
  unreadable: "We couldn't read that page; you can add links by hand.",
} as const;

export class LinktreeImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LinktreeImportError";
  }
}

export type ImportedLink = { label: string; url: string };

export type LinktreePage = {
  username: string;
  title: string | null;
  description: string | null;
  avatarUrl: string | null;
  socials: BioSocialLink[];
  socialsFirst: boolean;
  links: ImportedLink[];
  /** Headers, embeds, shop items, locked and non-web items that weren't imported. */
  skipped: number;
};

/** The Linktree username in a pasted profile URL, or null for anything else. */
export function parseLinktreeUsername(input: string): string | null {
  const value = input.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;
  if (!LINKTREE_HOSTS.has(url.hostname)) return null;
  const username = url.pathname.replace(/^\/|\/$/g, "");
  return USERNAME_RE.test(username) ? username : null;
}

const SOCIAL_PLATFORMS = new Map([
  ["INSTAGRAM", "instagram"],
  ["TIKTOK", "tiktok"],
  ["YOUTUBE", "youtube"],
  ["X", "twitter"],
  ["TWITTER", "twitter"],
  ["FACEBOOK", "facebook"],
  ["LINKEDIN", "linkedin"],
  ["GITHUB", "github"],
  ["WHATSAPP", "whatsapp"],
  ["TELEGRAM", "telegram"],
  ["THREADS", "threads"],
  ["TWITCH", "twitch"],
  ["SNAPCHAT", "snapchat"],
  ["EMAIL_ADDRESS", "email"],
]);

const idSchema = z.union([z.string(), z.number()]).transform(String);

const linkItemSchema = z.object({
  id: idSchema,
  type: z.string(),
  title: z.string().nullish(),
  url: z.string().nullish(),
  position: z.number().nullish(),
  locked: z.unknown(),
  parent: z.object({ id: idSchema }).nullish(),
  rules: z
    .object({
      gate: z
        .object({
          activeOrder: z.array(z.unknown()).nullish(),
          age: z.unknown(),
          passcode: z.unknown(),
          password: z.unknown(),
          nft: z.unknown(),
        })
        .nullish(),
    })
    .nullish(),
});

type LinkItem = z.infer<typeof linkItemSchema>;

const socialItemSchema = z.object({ type: z.string(), url: z.string() });

const pagePropsSchema = z.object({
  account: z.object({
    username: z.string(),
    pageTitle: z.string().nullish(),
    description: z.string().nullish(),
    profilePictureUrl: z.string().nullish(),
    socialLinksPosition: z.string().nullish(),
  }),
  links: z.array(z.unknown()),
  socialLinks: z.array(z.unknown()).nullish(),
});

const nextDataSchema = z.object({ props: z.object({ pageProps: pagePropsSchema }) });

const isLocked = (item: LinkItem) => {
  const gate = item.rules?.gate;
  return Boolean(
    item.locked ||
    (gate &&
      ((gate.activeOrder?.length ?? 0) > 0 ||
        gate.age ||
        gate.passcode ||
        gate.password ||
        gate.nft)),
  );
};

const httpUrl = (value: string | null | undefined): string | null => {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
};

// Linktree's UTM setting appends utm_source=linktree to every button; kept, it would credit the
// visits to Linktree after the move. Tags the user set themselves stay.
const withoutLinktreeUtm = (value: string) => {
  const url = new URL(value);
  if (url.searchParams.get("utm_source")?.toLowerCase() !== "linktree") return value;
  const tags = Array.from(url.searchParams.keys()).filter((key) => /^utm_/i.test(key));
  for (const key of tags) url.searchParams.delete(key);
  return url.toString();
};

const byPosition = (a: LinkItem, b: LinkItem) => (a.position ?? 0) - (b.position ?? 0);

const clean = (value: string | null | undefined, max: number) =>
  value?.trim().slice(0, max) || null;

/**
 * The importable parts of a Linktree profile page, read from the page data Next.js embeds in
 * `__NEXT_DATA__`. Throws LinktreeImportError when the page doesn't hold that data.
 */
export function parseLinktreePage(html: string): LinktreePage {
  const json = html.match(/<script[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!json) throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  let parsed;
  try {
    parsed = nextDataSchema.safeParse(JSON.parse(json));
  } catch {
    throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  }
  if (!parsed.success) throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  const { account, links: rawLinks, socialLinks } = parsed.data.props.pageProps;

  let skipped = 0;
  const items: LinkItem[] = [];
  for (const raw of rawLinks) {
    const item = linkItemSchema.safeParse(raw);
    if (item.success) items.push(item.data);
    else skipped += 1;
  }

  // Items inside a header group carry the group as `parent`; they're listed after it.
  const children = new Map<string, LinkItem[]>();
  for (const item of items) {
    if (!item.parent) continue;
    const siblings = children.get(item.parent.id) ?? [];
    siblings.push(item);
    children.set(item.parent.id, siblings);
  }
  const ordered: LinkItem[] = [];
  for (const item of items.filter((i) => !i.parent).sort(byPosition)) {
    ordered.push(item, ...(children.get(item.id) ?? []).sort(byPosition));
    children.delete(item.id);
  }
  for (const orphans of children.values()) ordered.push(...orphans.sort(byPosition));

  const links: ImportedLink[] = [];
  for (const item of ordered) {
    const raw = item.type === "CLASSIC" && !isLocked(item) ? httpUrl(item.url) : null;
    const url = raw && withoutLinktreeUtm(raw);
    // 2048 is the longest destination a link block takes.
    if (!url || url.length > 2048 || links.length >= MAX_IMPORTED_LINKS) {
      skipped += 1;
      continue;
    }
    links.push({ label: clean(item.title, 255) ?? new URL(url).hostname, url });
  }

  const socials: BioSocialLink[] = [];
  for (const raw of socialLinks ?? []) {
    const item = socialItemSchema.safeParse(raw);
    if (!item.success || socials.length >= MAX_SOCIALS) continue;
    const platform = SOCIAL_PLATFORMS.get(item.data.type) ?? "website";
    const isMail = platform === "email" && /^mailto:/i.test(item.data.url);
    const url = isMail ? item.data.url : httpUrl(item.data.url);
    const normalized = url ? normalizeSocialUrl(platform, url) : null;
    if (normalized) socials.push({ platform, url: normalized });
  }

  return {
    username: account.username,
    title: clean(account.pageTitle, 255),
    description: clean(account.description, 1000),
    avatarUrl: httpUrl(account.profilePictureUrl),
    socials,
    socialsFirst: account.socialLinksPosition !== "BOTTOM",
    links,
    skipped,
  };
}

/** Splits imported links into the ones a new page can hold and the ones over the plan's limit. */
export function splitByLinkLimit(links: ImportedLink[], limit: number | undefined) {
  if (limit === undefined) return { links, overLimit: [] };
  return { links: links.slice(0, limit), overLimit: links.slice(limit) };
}

type Fetch = (input: string, init: RequestInit) => Promise<Response>;

const fetchOnce = (fetcher: Fetch, url: string, accept: string) =>
  fetcher(url, {
    headers: { "User-Agent": BROWSER_USER_AGENT, Accept: accept },
    // A redirect could lead off linktr.ee; every page we want answers directly.
    redirect: "manual",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

/** Reads at most `max` bytes, or null when the body is larger. */
async function readWithin(response: Response, max: number): Promise<Uint8Array | null> {
  const bytes = await readCapped(response, max + 1);
  return bytes.length > max ? null : bytes;
}

/** Fetches and parses https://linktr.ee/<username>. */
export async function fetchLinktreePage(
  username: string,
  fetcher: Fetch = fetch,
): Promise<LinktreePage> {
  if (!USERNAME_RE.test(username)) throw new LinktreeImportError(LINKTREE_ERRORS.invalidUrl);
  let response: Response;
  try {
    response = await fetchOnce(fetcher, `https://linktr.ee/${username}`, "text/html");
  } catch {
    throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  }
  // Linktree answers an unknown profile with 404 or 406.
  if (response.status === 404 || response.status === 406) {
    await response.body?.cancel().catch(() => {});
    throw new LinktreeImportError(LINKTREE_ERRORS.notFound);
  }
  if (response.status !== 200) {
    await response.body?.cancel().catch(() => {});
    throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  }
  const bytes = await readWithin(response, MAX_PAGE_BYTES).catch(() => null);
  if (!bytes) throw new LinktreeImportError(LINKTREE_ERRORS.unreadable);
  return parseLinktreePage(new TextDecoder().decode(bytes));
}

/** Whether an avatar URL points at Linktree's own image hosting. */
export function isLinktreeImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === "linktr.ee" || url.hostname.endsWith(".linktr.ee"))
    );
  } catch {
    return false;
  }
}

/**
 * The avatar as a data URL for the regular avatar upload, or null. Best effort: a missing or
 * unusual avatar only leaves the new page without one.
 */
export async function fetchLinktreeAvatar(
  url: string | null,
  fetcher: Fetch = fetch,
): Promise<string | null> {
  if (!url || !isLinktreeImageUrl(url)) return null;
  try {
    const response = await fetchOnce(fetcher, url, "image/*");
    const type = response.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
    if (response.status !== 200 || !AVATAR_TYPES.has(type)) {
      await response.body?.cancel().catch(() => {});
      return null;
    }
    const bytes = await readWithin(response, MAX_AVATAR_BYTES);
    if (!bytes || bytes.length === 0) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}
