import { afterEach, describe, expect, it, setSystemTime } from "bun:test";

import {
  getChangelogEntries,
  getChangelogEntriesSince,
  getChangelogManifest,
  getLatestChangelog,
  isChangelogEntryLive,
} from ".";

// Dated 2026-12-15T08:00:00 (UTC) in content/changelogs.
const SCHEDULED_SLUG = "2026-12-15-november-recap-product-hunt";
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
