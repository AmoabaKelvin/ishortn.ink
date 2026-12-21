import { describe, expect, test } from "bun:test";

import { downgradeWithFeedbackInput, pauseSubscriptionInput } from "./lemonsqueezy.input";

const downgrade = (reason: string, additionalFeedback?: string) =>
  downgradeWithFeedbackInput.safeParse({ targetPlan: "free", reason, additionalFeedback }).success;
const pause = (reason: string, feedback?: string) =>
  pauseSubscriptionInput.safeParse({ months: 1, reason, feedback }).success;

describe("cancel feedback inputs", () => {
  test("'Other reason' is refused without at least 3 characters of text", () => {
    for (const parse of [downgrade, pause]) {
      expect(parse("other")).toBe(false);
      expect(parse("other", "")).toBe(false);
      expect(parse("other", "ok")).toBe(false);
      expect(parse("other", "   ok ")).toBe(false);
      expect(parse("other", "Moving to our own domain tool")).toBe(true);
      expect(parse("other", "abc")).toBe(true);
    }
  });

  test("listed reasons accept empty text", () => {
    for (const parse of [downgrade, pause]) {
      expect(parse("too_expensive")).toBe(true);
      expect(parse("too_expensive", "")).toBe(true);
    }
  });
});
