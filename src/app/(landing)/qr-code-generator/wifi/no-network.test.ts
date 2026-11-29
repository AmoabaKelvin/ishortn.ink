import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The page promises the Wi-Fi password never leaves the browser. Guard the tool's own source,
// the shared modules that encode the code and draw the sign, and the shared landing modules it
// pulls in against network calls, storage and server code.
const DIR = import.meta.dir;
const ENTRY_FILES = [
  "wifi-qr-generator.tsx",
  "utils.ts",
  "sign.ts",
  "../qr-type-links.tsx",
  // Encodes the WIFI: payload with the dashboard's schema.
  "../../../../lib/qr-generator/payload.ts",
  // Writes the PDF sign.
  "../../../../lib/qr-generator/pdf.ts",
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

describe("Wi-Fi QR code generator stays in the browser", () => {
  it("checks the shared modules it imports", () => {
    expect(files.some((file) => file.includes("_lib"))).toBe(true);
  });

  it("keeps the password out of analytics events", () => {
    const source = readFileSync(join(DIR, "wifi-qr-generator.tsx"), "utf8");
    // Autocapture skips the tool's subtree, and tracked events only name the tool and action.
    expect(source).toContain('"ph-no-capture');
    for (const call of source.matchAll(/trackEvent\(([^)]*)\)/g)) {
      expect(call[1]).not.toMatch(/ssid|password|network|fields|encoded|heading/i);
    }
  });

  for (const file of files) {
    it(`${file.slice(file.indexOf("src/"))} has no network, storage or server calls`, () => {
      const source = readFileSync(file, "utf8");
      for (const needle of FORBIDDEN) expect(source).not.toContain(needle);
    });
  }
});
