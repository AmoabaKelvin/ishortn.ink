import { describe, expect, it } from "bun:test";

import { PLAN_CAPS } from "@/lib/billing/plans";

import {
  buildDraft,
  checkRow,
  clearDraft,
  DRAFT_MAX_AGE_MS,
  DRAFT_STORAGE_KEY,
  INVALID_LINK_URL_MESSAGE,
  MAX_DRAFT_LINKS,
  MISSING_LABEL_MESSAGE,
  readDraft,
  SAMPLE_PAGE,
  writeDraft,
} from "./draft";

const NOW = Date.UTC(2026, 10, 29, 12);
const HOUR = 60 * 60 * 1000;

const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

const rows = [
  { label: "Order online", url: "rosas.example/order" },
  { label: "", url: "" },
  { label: "Menu", url: "https://rosas.example/menu" },
];

describe("checkRow", () => {
  it("ignores an empty row and adds https:// when the scheme is missing", () => {
    expect(checkRow({ label: " ", url: "" })).toEqual({ kind: "empty" });
    expect(checkRow({ label: " Shop ", url: "shop.example" })).toEqual({
      kind: "ok",
      link: { label: "Shop", url: "https://shop.example" },
    });
  });

  it("rejects non-web addresses and a URL without a label", () => {
    for (const url of ["javascript:alert(1)", "mailto:a@b.example", "notaurl", "x".repeat(2001)]) {
      expect(checkRow({ label: "Bad", url })).toEqual({
        kind: "invalid",
        errors: { url: INVALID_LINK_URL_MESSAGE },
      });
    }
    expect(checkRow({ label: "", url: "https://a.example" })).toEqual({
      kind: "invalid",
      errors: { label: MISSING_LABEL_MESSAGE },
    });
  });
});

describe("draft storage", () => {
  it("round-trips a draft of the valid rows, in order", () => {
    const storage = memoryStorage();
    const draft = buildDraft(" Rosa's ", rows, NOW);
    expect(draft).toEqual({
      v: 1,
      title: "Rosa's",
      links: [
        { label: "Order online", url: "https://rosas.example/order" },
        { label: "Menu", url: "https://rosas.example/menu" },
      ],
      savedAt: NOW,
    });
    expect(draft && writeDraft(storage, draft)).toBe(true);
    expect(readDraft(storage, NOW + HOUR)).toEqual(draft);
    clearDraft(storage);
    expect(storage.items.has(DRAFT_STORAGE_KEY)).toBe(false);
  });

  it("ignores and removes a draft older than 24 hours", () => {
    const storage = memoryStorage();
    const draft = buildDraft("", rows, NOW);
    if (draft) writeDraft(storage, draft);
    expect(readDraft(storage, NOW + DRAFT_MAX_AGE_MS)).not.toBeNull();
    expect(readDraft(storage, NOW + 25 * HOUR)).toBeNull();
    expect(storage.items.has(DRAFT_STORAGE_KEY)).toBe(false);
  });

  it("removes a draft that fails parsing", () => {
    const link = { label: "Menu", url: "https://rosas.example/menu" };
    const bad = [
      "not json",
      JSON.stringify({ v: 2, title: "", links: [link], savedAt: NOW }),
      JSON.stringify({
        v: 1,
        title: "",
        links: [{ ...link, url: "javascript:alert(1)" }],
        savedAt: NOW,
      }),
      JSON.stringify({
        v: 1,
        title: "",
        links: Array.from({ length: MAX_DRAFT_LINKS + 1 }, () => link),
        savedAt: NOW,
      }),
      JSON.stringify({ v: 1, title: "", links: [], savedAt: NOW }),
    ];
    for (const raw of bad) {
      const storage = memoryStorage();
      storage.setItem(DRAFT_STORAGE_KEY, raw);
      expect(readDraft(storage, NOW)).toBeNull();
      expect(storage.items.has(DRAFT_STORAGE_KEY)).toBe(false);
    }
  });

  it("caps rows at the free page's link-block limit", () => {
    expect(MAX_DRAFT_LINKS).toBe(PLAN_CAPS.free.bioLinkBlocksPerPageLimit ?? 10);
    const many = Array.from({ length: MAX_DRAFT_LINKS + 1 }, (_, i) => ({
      label: `Link ${i}`,
      url: `https://a.example/${i}`,
    }));
    expect(buildDraft("", many, NOW)).toBeNull();
  });

  it("never saves the sample: empty fields build no draft", () => {
    expect(
      buildDraft(
        "",
        [
          { label: "", url: "" },
          { label: "", url: "" },
        ],
        NOW,
      ),
    ).toBeNull();
    const draft = buildDraft("", rows, NOW);
    expect(JSON.stringify(draft)).not.toContain(SAMPLE_PAGE.title);
  });

  it("returns null when storage throws", () => {
    const throwing = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(readDraft(throwing, NOW)).toBeNull();
    const draft = buildDraft("", rows, NOW);
    expect(draft && writeDraft(throwing, draft)).toBe(false);
  });
});
