import { afterEach, describe, expect, test } from "bun:test";

import { env } from "@/env.mjs";

import { configuredInternalEmails, isInternalEmail } from "./internal-accounts";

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

describe("INTERNAL_EMAILS", () => {
  const original = env.INTERNAL_EMAILS;
  afterEach(() => {
    Object.assign(env, { INTERNAL_EMAILS: original });
  });

  test("adds the listed addresses, trimmed and in any case", () => {
    Object.assign(env, { INTERNAL_EMAILS: "a@example.com, B@Example.com ,," });
    expect(configuredInternalEmails()).toEqual(["a@example.com", "b@example.com"]);
    expect(isInternalEmail("a@example.com")).toBe(true);
    expect(isInternalEmail("A@EXAMPLE.COM")).toBe(true);
    expect(isInternalEmail(" b@example.com ")).toBe(true);
    expect(isInternalEmail("c@example.com")).toBe(false);
    expect(isInternalEmail("xa@example.com")).toBe(false);
  });

  test("adds nothing when unset or empty", () => {
    for (const value of [undefined, "", " , "]) {
      Object.assign(env, { INTERNAL_EMAILS: value });
      expect(configuredInternalEmails()).toEqual([]);
      expect(isInternalEmail("a@example.com")).toBe(false);
      expect(isInternalEmail("kelvin@ishortn.ink")).toBe(true);
    }
  });
});
