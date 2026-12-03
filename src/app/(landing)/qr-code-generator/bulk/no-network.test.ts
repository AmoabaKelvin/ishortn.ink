import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The page promises the list and the logo never leave the browser. Guard the tool's own source,
// the shared modules that parse the list, draw the codes and write the ZIP, and the shared landing
// modules it pulls in against network calls, storage and server code.
const DIR = import.meta.dir;
const ENTRY_FILES = [
  "bulk-qr-generator.tsx",
  "utils.ts",
  "../qr-type-links.tsx",
  // Draws every PNG and SVG and builds the ZIP.
  "../../../../lib/qr-generator/export.ts",
  // Names the files.
  "../../../../lib/qr-generator/file-names.ts",
  // Writes the ZIP archive.
  "../../../../lib/utils/zip.ts",
  // Draws the PNG on a canvas.
  "../../../../lib/qr-generator/generate.ts",
  "../../../../lib/qr-generator/pixels.ts",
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

describe("bulk QR code generator stays in the browser", () => {
  it("checks the shared modules it imports", () => {
    expect(files.some((file) => file.includes("_lib/parse-url"))).toBe(true);
    expect(files.some((file) => file.includes("_lib/qr-logo"))).toBe(true);
  });

  it("keeps the list out of analytics events", () => {
    const source = readFileSync(join(DIR, "bulk-qr-generator.tsx"), "utf8");
    // Autocapture skips the tool's subtree, and the tracked event only names the tool, the action
    // and the number of codes.
    expect(source).toContain('"ph-no-capture');
    const calls = [...source.matchAll(/trackEvent\(([^)]*)\)/g)];
    expect(calls).toHaveLength(1);
    for (const call of calls) {
      expect(call[1]).toContain('action: "download_zip"');
      expect(call[1]).not.toMatch(/content|name|list|csv|logo|text/i);
    }
  });

  // svg.ts reads remote logos with fetch, which the export only reaches for URLs. This tool only
  // passes the data: URI it read with FileReader.
  it("only hands the renderer logos read in the browser", () => {
    expect(readFileSync(join(DIR, "bulk-qr-generator.tsx"), "utf8")).toContain(
      "readLogo(file, LOGO_MAX_EDGE)",
    );
    const source = readFileSync(join(DIR, "../../_lib/qr-logo.ts"), "utf8");
    expect(source).toContain("reader.readAsDataURL(file)");
    expect(source).toContain("canvas.toDataURL(");
  });

  for (const file of files) {
    it(`${file.slice(file.indexOf("src/"))} has no network, storage or server calls`, () => {
      const source = readFileSync(file, "utf8");
      for (const needle of FORBIDDEN) expect(source).not.toContain(needle);
    });
  }
});
