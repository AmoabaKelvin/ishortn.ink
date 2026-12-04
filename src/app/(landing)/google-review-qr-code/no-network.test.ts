import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The page promises the review link isn't sent anywhere until the visitor chooses to track it.
// Guard the tool's own source, the shared modules that encode the code and draw the sign, and the
// shared landing modules it pulls in against network calls, storage and server code.
const DIR = import.meta.dir;
const ENTRY_FILES = [
  "google-review-qr-generator.tsx",
  "track-scans-link.tsx",
  "utils.ts",
  "../qr-code-generator/wifi/sign.ts",
  "../qr-code-generator/qr-type-links.tsx",
  // Writes the PDF sign.
  "../../../lib/qr-generator/pdf.ts",
];
const FORBIDDEN = [
  "fetch(",
  "XMLHttpRequest",
  "sendBeacon",
  "WebSocket",
  "EventSource",
  "localStorage",
  "sessionStorage",
  "indexedDB",
  '"use server"',
  'from "@/trpc',
  'from "@/server',
  // No Google API either: the link is parsed, never looked up.
  "googleapis",
  "maps.googleapis",
  // ClerkWarmup downloads Clerk's scripts when a marked field gets focus.
  "data-clerk-warmup",
];

const sharedImports = (file: string, source: string): string[] =>
  [...source.matchAll(/from "((?:\.\.\/)+_lib\/[^"]+)"/g)].map((match) =>
    join(dirname(file), `${match[1]}.ts`),
  );

const files = ENTRY_FILES.map((name) => join(DIR, name));
// Grows while iterating, so shared modules' own shared imports are checked too.
for (const file of files) {
  for (const shared of sharedImports(file, readFileSync(file, "utf8"))) {
    if (!files.includes(shared)) files.push(shared);
  }
}

describe("Google review QR code generator stays in the browser", () => {
  it("checks the shared modules it imports", () => {
    expect(files.some((file) => file.includes("_lib"))).toBe(true);
  });

  it("keeps the review link out of analytics events", () => {
    for (const name of ["google-review-qr-generator.tsx", "track-scans-link.tsx"]) {
      const source = readFileSync(join(DIR, name), "utf8");
      for (const call of source.matchAll(/trackEvent\(([^)]*)\)/g)) {
        expect(call[1]).not.toMatch(/link|value|href|businessName|encoded/i);
      }
    }
    const tool = readFileSync(join(DIR, "google-review-qr-generator.tsx"), "utf8");
    // Autocapture skips the tool's subtree.
    expect(tool).toContain('"ph-no-capture');
  });

  for (const file of files) {
    it(`${file.slice(file.indexOf("src/"))} has no network, storage or server calls`, () => {
      const source = readFileSync(file, "utf8");
      for (const needle of FORBIDDEN) expect(source).not.toContain(needle);
    });
  }
});
