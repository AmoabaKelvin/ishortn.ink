import { describe, expect, it } from "bun:test";

import {
  canPrintPdf,
  layoutSign,
  qrModules,
  SIGN_HEIGHT_MM,
  SIGN_QR_SIZE_MM,
  SIGN_WIDTH_MM,
  signPdf,
  signSvg,
} from "./sign";

import type { SignContent } from "./sign";

const content: SignContent = {
  encoded: "WIFI:T:WPA;S:Cafe Guest;P:coffee2026;H:false;;",
  heading: "Scan to join our Wi-Fi",
  lines: [
    { label: "Network: ", value: "Cafe Guest" },
    { label: "Password: ", value: "coffee2026" },
  ],
  footer: "Made with ishortn.ink",
};
const pdfText = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);

describe("layoutSign", () => {
  it("puts a code at least 8 cm wide in the middle of an A5 page", () => {
    const layout = layoutSign(content);
    expect(layout.qr.size).toBeGreaterThanOrEqual(80);
    expect(layout.qr.x * 2 + layout.qr.size).toBeCloseTo(SIGN_WIDTH_MM);
    expect(layout.qr.y + layout.qr.size).toBeLessThan(SIGN_HEIGHT_MM);
    expect(layout.modules).toEqual(qrModules(content.encoded));
  });

  it("keeps a 4-module quiet zone between the code and the text", () => {
    const layout = layoutSign(content);
    const moduleMm = SIGN_QR_SIZE_MM / layout.modules.length;
    const [heading, network] = layout.lines;
    expect(layout.qr.y - heading!.baseline).toBeGreaterThan(4 * moduleMm);
    // Cap height is under 0.75 em.
    expect(
      network!.baseline - network!.size * 0.75 - (layout.qr.y + layout.qr.size),
    ).toBeGreaterThan(4 * moduleMm);
  });

  it("shrinks long lines to fit the page", () => {
    const long = layoutSign({
      ...content,
      lines: [{ label: "Password: ", value: "W".repeat(63) }],
    });
    const short = layoutSign(content);
    expect(long.lines[1]!.size).toBeLessThan(short.lines[1]!.size);
  });

  it("leaves out an empty heading", () => {
    expect(layoutSign({ ...content, heading: "  " }).lines).toHaveLength(3);
  });
});

describe("signSvg", () => {
  it("draws the text escaped, at A5 proportions", () => {
    const svg = signSvg(
      layoutSign({ ...content, lines: [{ label: "Network: ", value: "A&B <x>" }] }),
    );
    expect(svg).toContain('viewBox="0 0 148 210"');
    expect(svg).toContain('width="1748" height="2480"');
    expect(svg).toContain("A&amp;B &lt;x&gt;");
    expect(svg).toContain(">Scan to join our Wi-Fi<");
  });
});

describe("signPdf", () => {
  it("writes an A5 page with the sign's text in the standard fonts", () => {
    const text = pdfText(signPdf(layoutSign(content)));
    expect(text.startsWith("%PDF-1.4")).toBe(true);
    expect(text).toContain("/MediaBox [0 0 419.5276 595.2756]");
    expect(text).toContain("/BaseFont /Helvetica ");
    expect(text).toContain("/BaseFont /Helvetica-Bold ");
    for (const part of [
      "(Scan to join our Wi-Fi)",
      "(Network: )",
      "(Cafe Guest)",
      "(coffee2026)",
    ]) {
      expect(text).toContain(part);
    }
    expect(text.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("escapes PDF string delimiters and writes Latin-1 as octal", () => {
    const text = pdfText(
      signPdf(layoutSign({ ...content, lines: [{ label: "Network: ", value: "Café (2)" }] })),
    );
    expect(text).toContain("(Caf\\351 \\(2\\))");
  });
});

describe("canPrintPdf", () => {
  it("refuses text the standard fonts can't print", () => {
    expect(canPrintPdf(content)).toBe(true);
    expect(canPrintPdf({ ...content, lines: [{ label: "Network: ", value: "Café" }] })).toBe(true);
    expect(canPrintPdf({ ...content, lines: [{ label: "Network: ", value: "咖啡店" }] })).toBe(
      false,
    );
    expect(canPrintPdf({ ...content, heading: "Wi-Fi 📶" })).toBe(false);
  });
});
