import { describe, expect, test } from "bun:test";

import {
  analyticsHash,
  createBioPageHash,
  parseAnalyticsHash,
  parseCreateBioPageHash,
  parseQrPdfHash,
  parseReportHash,
  qrPdfHash,
  reportHash,
} from "./try-this";

describe("reportHash", () => {
  test("round-trips the link id", () => {
    expect(reportHash(42)).toBe("#report=42");
    expect(parseReportHash(reportHash(42))).toBe(42);
    expect(parseReportHash("report=7")).toBe(7);
  });

  test("ignores anything but a positive integer id", () => {
    for (const hash of [
      "",
      "#",
      "#report",
      "#report=",
      "#report=0",
      "#report=-3",
      "#report=4.5",
      "#report=abc",
      "#report=12abc",
      "#report=99999999999999999999",
      "#report=1&report=2",
      "#edit=42",
      "#pdf=42",
    ]) {
      expect(parseReportHash(hash)).toBeNull();
    }
  });
});

describe("analyticsHash", () => {
  test("round-trips the link id and ignores other fragments", () => {
    expect(analyticsHash(42)).toBe("#analytics=42");
    expect(parseAnalyticsHash(analyticsHash(42))).toBe(42);
    for (const hash of ["", "#analytics", "#analytics=0", "#analytics=4.5", "#report=42"]) {
      expect(parseAnalyticsHash(hash)).toBeNull();
    }
    expect(parseReportHash(analyticsHash(42))).toBeNull();
  });
});

describe("qrPdfHash", () => {
  test("round-trips the QR code id", () => {
    expect(qrPdfHash(9)).toBe("#pdf=9");
    expect(parseQrPdfHash(qrPdfHash(9))).toBe(9);
  });

  test("ignores anything but a positive integer id", () => {
    for (const hash of ["", "#pdf=", "#pdf=0", "#pdf=-1", "#pdf=1e3", "#pdf= 3", "#report=3"]) {
      expect(parseQrPdfHash(hash)).toBeNull();
    }
  });
});

describe("createBioPageHash", () => {
  test("round-trips both variants", () => {
    expect(createBioPageHash(false)).toBe("#create");
    expect(createBioPageHash(true)).toBe("#create=linktree");
    expect(parseCreateBioPageHash(createBioPageHash(false))).toEqual({ linktree: false });
    expect(parseCreateBioPageHash(createBioPageHash(true))).toEqual({ linktree: true });
  });

  test("accepts only the exact values", () => {
    for (const hash of [
      "",
      "#",
      "#create=",
      "#create=Linktree",
      "#create=linktree&x=1",
      "#create=instagram",
      "#created",
      "#notifications",
    ]) {
      expect(parseCreateBioPageHash(hash)).toBeNull();
    }
  });
});
