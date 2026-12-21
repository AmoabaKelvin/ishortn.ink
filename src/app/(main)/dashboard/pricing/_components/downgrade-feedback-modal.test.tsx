import { describe, expect, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { isCancelFeedbackValid } from "@/lib/billing/cancel-feedback";

import { CancelFeedbackField } from "./downgrade-feedback-modal";

// The modal disables Continue/Confirm with exactly this check (and the tRPC inputs repeat it).
const canContinue = isCancelFeedbackValid;

describe("cancel feedback field", () => {
  test("'Other reason' asks what made them cancel and explains the minimum", () => {
    const html = renderToStaticMarkup(<CancelFeedbackField isOtherReason />);

    expect(html).toContain("What made you cancel?");
    expect(html).not.toContain("optional");
    expect(html).toContain("at least 3 characters");
    expect(html).toContain('aria-describedby="additionalFeedback-hint"');
    expect(html).toContain('aria-required="true"');
  });

  test("a listed reason keeps the field optional with no hint", () => {
    const html = renderToStaticMarkup(<CancelFeedbackField isOtherReason={false} />);

    expect(html).toContain("What could we improve?");
    expect(html).toContain("optional");
    expect(html).not.toContain("What made you cancel?");
    expect(html).not.toContain("additionalFeedback-hint");
  });

  test("shows a field error under the box", () => {
    const html = renderToStaticMarkup(
      <CancelFeedbackField isOtherReason={false} error="Feedback is too long" />,
    );
    expect(html).toContain("Feedback is too long");
  });
});

describe("continue button", () => {
  test("'Other reason' with empty text stays disabled", () => {
    expect(canContinue("other", "")).toBe(false);
    expect(canContinue("other", undefined)).toBe(false);
    expect(canContinue("other", "   ")).toBe(false);
  });

  test("'Other reason' with 2 characters stays disabled", () => {
    expect(canContinue("other", "ab")).toBe(false);
    expect(canContinue("other", " ab ")).toBe(false);
  });

  test("'Other reason' with 3 characters is enabled", () => {
    expect(canContinue("other", "abc")).toBe(true);
  });

  test("another reason with empty text is enabled", () => {
    expect(canContinue("too_expensive", "")).toBe(true);
    expect(canContinue("missing_features", undefined)).toBe(true);
  });
});
