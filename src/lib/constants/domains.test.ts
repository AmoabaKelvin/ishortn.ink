import { describe, expect, test } from "bun:test";

import {
  DEFAULT_PLATFORM_DOMAIN,
  PLATFORM_DOMAINS,
  extractPlatformSubdomain,
  isAppHost,
  isNonAppPlatformSubdomain,
  isPlatformDomain,
  platformSubdomainRedirectUrl,
} from "./domains";

describe("platform domains", () => {
  test("isht.app is the default for new links and the older domains stay valid", () => {
    expect(PLATFORM_DOMAINS).toEqual(["isht.app", "isht.ink", "ishortn.ink"]);
    expect(DEFAULT_PLATFORM_DOMAIN).toBe("isht.app");
    for (const domain of PLATFORM_DOMAINS) expect(isPlatformDomain(domain)).toBe(true);
    expect(isPlatformDomain("go.customer.com")).toBe(false);
    expect(isPlatformDomain("acme.isht.app")).toBe(false);
  });
});

describe("extractPlatformSubdomain", () => {
  test("reads team subdomains on every platform domain", () => {
    expect(extractPlatformSubdomain("acme.isht.app")).toBe("acme");
    expect(extractPlatformSubdomain("Acme.ISHT.app.")).toBe("acme");
    expect(extractPlatformSubdomain("acme.isht.ink")).toBe("acme");
    expect(extractPlatformSubdomain("ACME.ishortn.ink.")).toBe("acme");
  });

  test("ignores bare platform hosts and deeper or foreign hosts", () => {
    for (const host of [
      "isht.app",
      "isht.ink",
      "ishortn.ink",
      "a.b.isht.ink",
      "a.b.isht.app",
      "acme.example.com",
    ]) {
      expect(extractPlatformSubdomain(host)).toBeNull();
    }
  });
});

describe("isAppHost", () => {
  test("accepts the app domain, local dev and previews", () => {
    for (const host of [
      "ishortn.ink",
      "ISHORTN.INK",
      "ishortn.ink.",
      "localhost:3000",
      "app.acme.workers.dev",
    ]) {
      expect(isAppHost(host)).toBe(true);
    }
  });

  test("rejects short-link, team and custom domains", () => {
    for (const host of [
      "isht.app",
      "isht.ink",
      "www.ishortn.ink",
      "acme.ishortn.ink",
      "go.customer.com",
      "ishortn.ink.evil.com",
    ]) {
      expect(isAppHost(host)).toBe(false);
    }
  });
});

describe("isNonAppPlatformSubdomain", () => {
  test("flags any subdomain of a short-link domain", () => {
    for (const host of [
      "microsoft-login.isht.ink",
      "acme.isht.app",
      "Paypal-Verify.ISHT.app.",
      "a.b.isht.ink",
      "www.acme.isht.app",
      "acme.isht.ink:443",
    ]) {
      expect(isNonAppPlatformSubdomain(host)).toBe(true);
    }
  });

  test("leaves bare, www, app-domain, team and foreign hosts alone", () => {
    for (const host of [
      "isht.ink",
      "isht.app",
      "www.isht.ink",
      "www.isht.app",
      "ishortn.ink",
      "www.ishortn.ink",
      "acme.ishortn.ink",
      "go.customer.com",
      "isht.ink.evil.com",
      "localhost:3000",
      "app.acme.workers.dev",
    ]) {
      expect(isNonAppPlatformSubdomain(host)).toBe(false);
    }
  });

  test("works when the app domain is not a platform domain", () => {
    const platformDomains = ["sho.rt", "example.com"];
    expect(isNonAppPlatformSubdomain("acme.sho.rt", platformDomains, "links.app")).toBe(true);
    expect(isNonAppPlatformSubdomain("sho.rt", platformDomains, "links.app")).toBe(false);
    expect(isNonAppPlatformSubdomain("acme.links.app", platformDomains, "links.app")).toBe(false);
    // An app domain nested under a platform domain keeps serving the app.
    expect(isNonAppPlatformSubdomain("app.example.com", platformDomains, "app.example.com")).toBe(
      false,
    );
    expect(isNonAppPlatformSubdomain("x.example.com", platformDomains, "app.example.com")).toBe(
      true,
    );
  });
});

describe("platformSubdomainRedirectUrl", () => {
  test("sends short-link subdomains to the same path on the app domain", () => {
    expect(platformSubdomainRedirectUrl("microsoft-login.isht.ink", "/", "")).toBe(
      "https://ishortn.ink/",
    );
    expect(platformSubdomainRedirectUrl("acme.isht.app", "/auth/sign-in", "?x=1")).toBe(
      "https://ishortn.ink/auth/sign-in?x=1",
    );
  });

  test("keeps short links, www and team subdomains as they are", () => {
    expect(platformSubdomainRedirectUrl("isht.ink", "/abc123", "")).toBeNull();
    expect(platformSubdomainRedirectUrl("www.isht.ink", "/abc123", "")).toBeNull();
    expect(platformSubdomainRedirectUrl("acme.ishortn.ink", "/dashboard", "")).toBeNull();
  });
});
