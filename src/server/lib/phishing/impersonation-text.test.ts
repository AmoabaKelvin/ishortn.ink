import { describe, expect, test } from "bun:test";

import { findImpersonationText } from "./impersonation-text";

describe("findImpersonationText", () => {
  test("flags the webmail notice from a banned bio page", () => {
    expect(
      findImpersonationText(["SHAW MAIL SERVICE", "Important Update For All Shaw Email Customer"]),
    ).not.toBeNull();
  });

  test("flags strong account-notice phrases on their own", () => {
    for (const text of [
      "Webmail login",
      "Web-Mail portal",
      "Verify your account",
      "Verify your e-mail account now",
      "Account verification",
      "Your mailbox is full",
      "Email upgrade",
      "Your account has been suspended",
      "Confirm your password",
      "Update your billing information",
    ]) {
      expect(findImpersonationText([text])).not.toBeNull();
    }
  });

  test("flags two different weak signals, also across fields", () => {
    expect(findImpersonationText(["Sign-in required", "Enter your password"])).toBe(
      "sign-in + password",
    );
    expect(findImpersonationText(["Action required", "Log in below"])).not.toBeNull();
  });

  test("passes ordinary creator and business text", () => {
    for (const texts of [
      ["Jane Doe", "Photographer based in Accra. Bookings below."],
      ["Sign in to my course"],
      ["Join my email list", "New videos every week"],
      ["Verified creator", "Shop my favourites"],
      ["Contact", "Email me for collaborations"],
      ["Important update", "My new album is out Friday"],
      [null, undefined, ""],
    ]) {
      expect(findImpersonationText(texts)).toBeNull();
    }
  });

  test("repeating one weak signal is not enough", () => {
    expect(findImpersonationText(["Log in", "Sign in"])).toBeNull();
  });
});
