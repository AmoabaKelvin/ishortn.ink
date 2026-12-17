import matter from "gray-matter";
import { remark } from "remark";
import gfm from "remark-gfm";
import html from "remark-html";

import { unlinkHiddenPosts } from "../blog";
import { loadMarkdownSources } from "../markdown-sources";
import { changelogFrontmatterSchema } from "./types";

import type { ChangelogEntry, ChangelogFrontmatter, ChangelogManifest } from "./types";
import type { Root } from "mdast";

const changelogSources = loadMarkdownSources("content/changelogs", () =>
  import.meta.glob("/content/changelogs/*.md", { eager: true, query: "?raw" }),
);

// `next dev` also shows scheduled entries so they can be previewed (and screenshotted for their
// PR) before their date. Production builds and tests keep the date gate.
const previewScheduledEntries = process.env.NODE_ENV === "development";

// Frontmatter dates without an offset are UTC (YAML timestamps already are; quoted strings are
// read the same way so the result doesn't depend on the server's time zone).
function entryTime(date: string): number {
  return Date.parse(/(Z|[+-]\d{2}:?\d{2})$/.test(date) ? date : `${date}Z`);
}

// Entries merge ahead of their `date` and appear on every surface (page, banner, sitemap) once it
// passes, without a deploy. `now` is a parameter so tests can pin the clock.
export function isChangelogEntryLive(
  entry: Pick<ChangelogFrontmatter, "date">,
  now: Date = new Date(),
  previewScheduled: boolean = previewScheduledEntries,
): boolean {
  return previewScheduled || entryTime(entry.date) <= now.getTime();
}

export async function getChangelogEntries(): Promise<ChangelogEntry[]> {
  const live = [...changelogSources].flatMap(([slug, source]) => {
    const { data, content } = matter(source);
    const frontmatter = changelogFrontmatterSchema.parse(data);
    return isChangelogEntryLive(frontmatter) ? [{ slug, content, frontmatter }] : [];
  });

  const entries = await Promise.all(
    live.map(async ({ slug, content, frontmatter }) => {
      // Entries can announce a blog post scheduled for a later day; link it only once it's live.
      const processedContent = await remark()
        .use(gfm)
        .use(() => (tree: Root) => unlinkHiddenPosts(tree))
        .use(html)
        .process(content);
      const htmlContent = processedContent.toString();

      return {
        ...frontmatter,
        slug,
        content,
        htmlContent,
      };
    }),
  );

  return entries.sort((a, b) => entryTime(b.date) - entryTime(a.date));
}

export async function getChangelogManifest(): Promise<ChangelogManifest> {
  const entries = await getChangelogEntries();

  if (entries.length === 0) {
    return {
      entries: [],
      latestVersion: "0.0.0",
      latestDate: new Date().toISOString().slice(0, 10),
    };
  }

  const latestEntry = entries[0]!;
  return {
    entries,
    latestVersion: latestEntry.version,
    latestDate: latestEntry.date,
  };
}

export async function getChangelogEntriesSince(
  lastViewedSlug: string | null,
): Promise<ChangelogEntry[]> {
  const entries = await getChangelogEntries();

  if (!lastViewedSlug) {
    return entries;
  }

  // Find the index of the last viewed entry by slug
  const lastViewedIndex = entries.findIndex((entry) => entry.slug === lastViewedSlug);

  // If the slug is not found, return all entries (edge case: deleted changelog)
  if (lastViewedIndex === -1) {
    return entries;
  }

  // Return all entries that are newer (have a lower index since entries are sorted newest first)
  return entries.slice(0, lastViewedIndex);
}

export async function getLatestChangelog(): Promise<ChangelogEntry | null> {
  const entries = await getChangelogEntries();
  return entries[0] || null;
}

export {
  type ChangelogEntry,
  type ChangelogFrontmatter,
  type ChangelogManifest,
  type ChangelogCategory,
} from "./types";
