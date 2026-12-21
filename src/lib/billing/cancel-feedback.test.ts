import { describe, expect, test } from "bun:test";

import { isCancelFeedbackValid } from "./cancel-feedback";

describe("isCancelFeedbackValid", () => {
  test("'Other reason' needs at least 3 characters of trimmed text", () => {
    expect(isCancelFeedbackValid("other", undefined)).toBe(false);
    expect(isCancelFeedbackValid("other", "")).toBe(false);
    expect(isCancelFeedbackValid("other", "ab")).toBe(false);
    expect(isCancelFeedbackValid("other", "  ab   ")).toBe(false);
    expect(isCancelFeedbackValid("other", "abc")).toBe(true);
  });

  test("other reasons keep the text optional", () => {
    expect(isCancelFeedbackValid("too_expensive", undefined)).toBe(true);
    expect(isCancelFeedbackValid("too_expensive", "")).toBe(true);
    expect(isCancelFeedbackValid("missing_features", "x")).toBe(true);
  });

  test("nothing selected yet is left to the reason field", () => {
    expect(isCancelFeedbackValid(undefined, "")).toBe(true);
  });
});
