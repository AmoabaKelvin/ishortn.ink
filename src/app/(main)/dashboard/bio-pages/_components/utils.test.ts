import { describe, expect, test } from "bun:test";

import { draftHandle, isHandleError, MAX_SLUG_LENGTH } from "./utils";

describe("draftHandle", () => {
  test("turns a draft title into a handle", () => {
    expect(draftHandle("Rosa's Bakery")).toBe("rosa-s-bakery");
  });

  test("collapses repeated dashes and trims them from the ends", () => {
    expect(draftHandle("  -- Café & Co. --  ")).toBe("caf-co");
    expect(draftHandle("Mike's  Gym!!")).toBe("mike-s-gym");
  });

  test("keeps underscores and digits", () => {
    expect(draftHandle("Shop_24 7")).toBe("shop_24-7");
  });

  test("is empty when the result is under 3 characters", () => {
    expect(draftHandle("A")).toBe("");
    expect(draftHandle("Ab")).toBe("");
    expect(draftHandle("!!!")).toBe("");
    expect(draftHandle("")).toBe("");
    expect(draftHandle("日本語")).toBe("");
  });

  test("is capped at the handle length limit without a trailing dash", () => {
    const handle = draftHandle(`${"a".repeat(MAX_SLUG_LENGTH - 1)} b`);
    expect(handle).toBe("a".repeat(MAX_SLUG_LENGTH - 1));
    expect(draftHandle("b".repeat(MAX_SLUG_LENGTH + 20))).toHaveLength(MAX_SLUG_LENGTH);
  });
});

describe("isHandleError", () => {
  test("a taken handle", () => {
    expect(
      isHandleError({
        message: "That handle is already taken. Please choose another.",
        data: { code: "CONFLICT" },
      }),
    ).toBe(true);
  });

  test("a reserved handle", () => {
    expect(
      isHandleError({
        message: "That handle is reserved. Please choose another.",
        data: { code: "BAD_REQUEST" },
      }),
    ).toBe(true);
  });

  test("plan limits and other failures are not about the handle", () => {
    expect(
      isHandleError({
        message: "You've reached your bio page limit.",
        data: { code: "FORBIDDEN" },
      }),
    ).toBe(false);
    expect(isHandleError({ message: "Something went wrong", data: null })).toBe(false);
  });
});
