import { describe, expect, test } from "bun:test";

import { isInternalEmail } from "./internal-accounts";

describe("isInternalEmail", () => {
  test("matches the internal domains in any case", () => {
    expect(isInternalEmail("qa@euploading.com")).toBe(true);
    expect(isInternalEmail("QA+limits@EUploading.com")).toBe(true);
    expect(isInternalEmail("bot@mail.ishortn.ink")).toBe(true);
  });

  test("matches QA and smoke-test prefixes on any domain, and the team's own addresses", () => {
    expect(isInternalEmail("ishortn-qa-limits@example.com")).toBe(true);
    expect(isInternalEmail("ishortn-phqa-20261214@example.com")).toBe(true);
    expect(isInternalEmail("Ishortn-Smoke-1@example.com")).toBe(true);
    expect(isInternalEmail("kelvin@ishortn.ink")).toBe(true);
  });

  test("leaves everyone else, lookalikes and missing emails as external", () => {
    expect(isInternalEmail("ada@example.com")).toBe(false);
    expect(isInternalEmail("ada@ishortn.ink")).toBe(false);
    expect(isInternalEmail("ada@noteuploading.com")).toBe(false);
    expect(isInternalEmail("euploading.com@example.com")).toBe(false);
    expect(isInternalEmail("euploading.com")).toBe(false);
    expect(isInternalEmail("ada.ishortn-qa-1@example.com")).toBe(false);
    expect(isInternalEmail("ishortn-qa@example.com")).toBe(false);
    expect(isInternalEmail("ishortn-phqa-1")).toBe(false);
    expect(isInternalEmail(null)).toBe(false);
    expect(isInternalEmail(undefined)).toBe(false);
  });
});
