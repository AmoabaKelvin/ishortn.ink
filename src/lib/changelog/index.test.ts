import { afterEach, describe, expect, it, setSystemTime } from "bun:test";

import {
  getChangelogEntries,
  getChangelogEntriesSince,
  getChangelogManifest,
  getLatestChangelog,
  isChangelogEntryLive,
} from ".";

// Dated 2026-12-15T08:00:00 (UTC) in content/changelogs.
const SCHEDULED_SLUG = "2026-12-15-november-recap";
const beforeRecap = new Date("2026-12-15T07:59:59Z");
const afterRecap = new Date("2026-12-15T08:00:00Z");

afterEach(() => {
  setSystemTime();
});

describe("isChangelogEntryLive", () => {
  it("treats dates without an offset as UTC", () => {
    const entry = { date: "2026-12-15T08:00:00" };
    expect(isChangelogEntryLive(entry, beforeRecap, false)).toBe(false);
    expect(isChangelogEntryLive(entry, afterRecap, false)).toBe(true);
    expect(isChangelogEntryLive({ date: "2026-12-15T08:00:00.000Z" }, afterRecap, false)).toBe(
      true,
    );
  });

  it("shows scheduled entries in preview mode", () => {
    expect(isChangelogEntryLive({ date: "2099-01-01T00:00:00" }, beforeRecap, true)).toBe(true);
  });
});

describe("scheduled changelog entries", () => {
  it("are left out of every reader before their date", async () => {
    setSystemTime(beforeRecap);

    const slugs = (await getChangelogEntries()).map((entry) => entry.slug);
    expect(slugs).not.toContain(SCHEDULED_SLUG);
    expect((await getLatestChangelog())?.slug).toBe(slugs[0]);
    expect(await getChangelogEntriesSince(slugs[0] ?? null)).toEqual([]);
    expect((await getChangelogEntriesSince(null)).map((entry) => entry.slug)).toEqual(slugs);
    expect((await getChangelogManifest()).latestVersion).not.toBe("2.32.0");
  }, 30_000);

  it("appear once the clock passes their date", async () => {
    setSystemTime(beforeRecap);
    const lastSeenBefore = (await getLatestChangelog())?.slug ?? null;

    setSystemTime(afterRecap);
    expect((await getChangelogEntries()).map((entry) => entry.slug)).toContain(SCHEDULED_SLUG);
    expect((await getChangelogEntriesSince(lastSeenBefore)).map((entry) => entry.slug)).toContain(
      SCHEDULED_SLUG,
    );
  }, 30_000);

  it("show in the order of their date", async () => {
    setSystemTime(new Date("2026-12-15T09:00:00Z"));

    expect((await getLatestChangelog())?.slug).toBe(SCHEDULED_SLUG);
    expect((await getChangelogManifest()).latestVersion).toBe("2.32.0");
  }, 30_000);
});

describe("changelog links to scheduled blog posts", () => {
  // The 2026-12-17 entry links to a post dated 2026-12-19 in content/blog.
  const ENTRY_SLUG = "2026-12-17-query-parameters-forwarded";
  const POST_HREF = 'href="/blog/link-clicks-vs-landing-page-views"';

  async function entryHtml(): Promise<string | undefined> {
    const entries = await getChangelogEntries();
    return entries.find((entry) => entry.slug === ENTRY_SLUG)?.htmlContent;
  }

  it("render as text until the post is live", async () => {
    setSystemTime(new Date("2026-12-18T12:00:00Z"));
    const html = await entryHtml();
    expect(html).toContain("link clicks vs landing page views");
    expect(html).not.toContain(POST_HREF);
    expect(html).toContain('href="/docs/short-links"');
  }, 30_000);

  it("link once the post is live", async () => {
    setSystemTime(new Date("2026-12-19T00:00:00Z"));
    expect(await entryHtml()).toContain(POST_HREF);
  }, 30_000);
});
