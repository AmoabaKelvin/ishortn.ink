import { describe, expect, test } from "bun:test";

import { NextRequest } from "next/server";

import { SHORTEN_INTENT_COOKIE } from "./shorten-intent";
import { signedInAuthRedirect } from "./signed-in-redirect";

const checkout = "/dashboard/pricing?plan=pro&interval=monthly&source=pricing_public";

function request(path: string, cookie?: string) {
  return new NextRequest(`https://ishortn.ink${path}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

function location(path: string, cookie?: string) {
  const response = signedInAuthRedirect(request(path, cookie));
  expect(response?.status).toBe(307);
  return response?.headers.get("location");
}

describe("signedInAuthRedirect", () => {
  test("sends sign-up and sign-in straight to a same-origin next, query intact", () => {
    const next = encodeURIComponent(checkout);
    expect(location(`/auth/sign-up?next=${next}`)).toBe(`https://ishortn.ink${checkout}`);
    expect(location(`/auth/sign-in/?next=${next}&utm_source=x`)).toBe(
      `https://ishortn.ink${checkout}`,
    );
  });

  test("falls back to the dashboard for a missing or off-site next", () => {
    expect(location("/auth/sign-up")).toBe("https://ishortn.ink/dashboard");
    for (const next of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\t/evil.example",
      "javascript:alert(1)",
    ]) {
      expect(location(`/auth/sign-up?next=${encodeURIComponent(next)}`)).toBe(
        "https://ishortn.ink/dashboard",
      );
    }
  });

  test("follows a same-origin redirect_url and a pending shorten intent like the auth page", () => {
    expect(
      location(
        `/auth/sign-in?redirect_url=${encodeURIComponent("https://ishortn.ink/dashboard/links")}`,
      ),
    ).toBe("https://ishortn.ink/dashboard/links");
    expect(
      location(`/auth/sign-in?redirect_url=${encodeURIComponent("https://evil.example/x")}`),
    ).toBe("https://ishortn.ink/dashboard");
    expect(location("/auth/sign-up", `${SHORTEN_INTENT_COOKIE}=https%3A%2F%2Fexample.com`)).toBe(
      "https://ishortn.ink/dashboard/link/new?url=https%3A%2F%2Fexample.com&from=intent",
    );
  });

  test("leaves Clerk's later steps and other pages alone", () => {
    for (const path of [
      "/auth/sign-up/verify-email-address",
      "/auth/sign-in/sso-callback",
      "/auth/sign-upx",
      "/pricing",
      "/dashboard",
    ]) {
      expect(signedInAuthRedirect(request(path))).toBeNull();
    }
  });
});
