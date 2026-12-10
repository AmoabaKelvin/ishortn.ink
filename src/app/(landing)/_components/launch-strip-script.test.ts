import { describe, expect, test } from "bun:test";

import {
  LAUNCH_STRIP_ATTRIBUTE,
  LAUNCH_STRIP_DISMISS_KEY,
  buildLaunchStripScript,
} from "./launch-strip-script";

const range = { startsAt: "2026-12-15T08:00:00Z", endsAt: "2026-12-16T07:59:59Z" };

// Runs the inline script against a stub clock, storage and <html>; returns whether it marked <html>.
function run(now: string, storage: { getItem: (key: string) => string | null }): boolean {
  const attributes = new Set<string>();
  const html = { setAttribute: (name: string) => attributes.add(name) };
  const clock = { now: () => Date.parse(now) };
  new Function("Date", "localStorage", "document", buildLaunchStripScript(range))(clock, storage, {
    documentElement: html,
  });
  return attributes.has(LAUNCH_STRIP_ATTRIBUTE);
}

const empty = { getItem: () => null };

describe("buildLaunchStripScript", () => {
  test("shows the strip inside the window", () => {
    expect(run("2026-12-15T08:00:00Z", empty)).toBe(true);
    expect(run("2026-12-15T10:00:00Z", empty)).toBe(true);
    expect(run("2026-12-16T07:59:59Z", empty)).toBe(true);
  });

  test("hides the strip outside the window", () => {
    expect(run("2026-12-14T10:00:00Z", empty)).toBe(false);
    expect(run("2026-12-15T07:59:59.999Z", empty)).toBe(false);
    expect(run("2026-12-16T09:00:00Z", empty)).toBe(false);
  });

  test("hides the strip once dismissed", () => {
    const dismissed = {
      getItem: (key: string) => (key === LAUNCH_STRIP_DISMISS_KEY ? "1765792800000" : null),
    };
    expect(run("2026-12-15T10:00:00Z", dismissed)).toBe(false);
  });

  test("shows the strip when storage is unavailable", () => {
    const blocked = {
      getItem: (): string | null => {
        throw new Error("SecurityError");
      },
    };
    expect(run("2026-12-15T10:00:00Z", blocked)).toBe(true);
  });
});
