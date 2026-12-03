import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

// The page promises the logo and the link never leave the browser. Guard the generator's own
// source, the shared modules that draw the code, and the shared landing modules it pulls in against
// network calls, storage and server code.
const DIR = import.meta.dir;
const ENTRY_FILES = [
  "page.tsx",
  "../qr-generator.tsx",
  "../utils.ts",
  "../qr-type-links.tsx",
  "../../_lib/qr-logo.ts",
  // Draws the PNG.
  "../../../../lib/qr-generator/export.ts",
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

const generator = readFileSync(join(DIR, "../qr-generator.tsx"), "utf8");

describe("QR code generator with logo stays in the browser", () => {
  it("checks the shared modules it imports", () => {
    expect(files.some((file) => file.includes("_lib/parse-url"))).toBe(true);
    expect(files.some((file) => file.includes("_lib/qr-export"))).toBe(true);
  });

  it("keeps the URL and the logo out of analytics events", () => {
    // Autocapture skips the generator's subtree, and the tracked events only name the tool, the
    // action, whether a logo was used, the placement and the sign-in state.
    expect(generator).toContain('"ph-no-capture');
    const calls = [...generator.matchAll(/trackEvent\(([^)]*)\)/g)];
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) {
      expect(call[1]).not.toMatch(/url|dataUri|fileName|value|svg|png\b/i);
    }
    expect(generator).toContain("logo: logo !== null");
  });

  // svg.ts reads remote logos with fetch, which the export only reaches for URLs. This generator
  // only passes the data: URI it read with FileReader.
  it("only hands the renderer logos read in the browser", () => {
    expect(generator).toContain("readLogo(file, LOGO_MAX_EDGE)");
    expect(generator).not.toMatch(/toDataUri|toLogoDataUri|buildQrZip/);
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
