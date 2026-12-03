import { describe, expect, test } from "bun:test";

import {
  CLERK_PASSWORD_RESET_SENDER,
  CLERK_VERIFICATION_SENDER,
  clerkLocalization,
} from "./clerk-localization";

const spamHint = "Not there? Check Spam or Promotions.";

describe("clerkLocalization verification copy", () => {
  test.each([
    ["sign-up email link", clerkLocalization.signUp.emailLink.formSubtitle],
    ["sign-up email code", clerkLocalization.signUp.emailCode.subtitle],
    ["sign-in email code", clerkLocalization.signIn.emailCode.subtitle],
    ["sign-in second factor email code", clerkLocalization.signIn.emailCodeMfa.subtitle],
  ])("%s names the notifications sender and the spam folder", (_, copy) => {
    expect(copy).toContain(CLERK_VERIFICATION_SENDER);
    expect(copy).not.toContain(CLERK_PASSWORD_RESET_SENDER);
    expect(copy).toContain(spamHint);
  });

  test("password reset names the noreply sender and the spam folder", () => {
    const copy = clerkLocalization.signIn.forgotPassword.subtitle_email;
    expect(copy).toContain(CLERK_PASSWORD_RESET_SENDER);
    expect(copy).not.toContain(CLERK_VERIFICATION_SENDER);
    expect(copy).toContain(spamHint);
  });

  test("sign-in code screens keep the application name placeholder", () => {
    expect(clerkLocalization.signIn.emailCode.subtitle).toContain("{{applicationName}}");
    expect(clerkLocalization.signIn.emailCodeMfa.subtitle).toContain("{{applicationName}}");
  });

  test("start steps are unchanged", () => {
    expect(clerkLocalization.signIn.start).toEqual({
      title: "Welcome back",
      subtitle: "Sign in to continue",
    });
    expect(clerkLocalization.signUp.start).toEqual({
      title: "Create your account",
      subtitle: "Start shortening in seconds",
    });
  });
});
