import { describe, expect, test } from "bun:test";

import { buildUpgradeUrl, getUpgradeReason } from "@/lib/billing/upgrade";

import { FIRST_LINK_OWN_DOMAIN_SOURCE, ownDomainOffer } from "./link-ready-offer";

const inPromo = new Date("2026-12-01T00:00:00.500Z");
const outOfPromo = new Date("2026-12-05T10:00:00Z");
const free = {
  plan: "free" as const,
  isTeamWorkspace: false,
  subscriptionMode: "checkout" as const,
  isRestricted: false,
};

describe("ownDomainOffer", () => {
  const company = { ...free, companyEmailDomain: "acme.com" };

  test("offers go.<company domain> with the Pro monthly price on the first link", () => {
    expect(ownDomainOffer({ subscription: company, isFirstLink: true, now: outOfPromo })).toEqual({
      title: "Put this on go.acme.com",
      detail: "Custom domains are on Pro: $8/month.",
      promo: null,
      priceShown: "pro_monthly",
    });
  });

  test("states the first-year promo price while the promo runs", () => {
    const offer = ownDomainOffer({ subscription: company, isFirstLink: true, now: inPromo });
    expect(offer?.detail).toBe(
      "Custom domains are on Pro: $6.40/month for your first 12 months (Launch week, 20% off), then $8/month.",
    );
    expect(offer?.promo?.code).toBe("PRODUCTHUNT20");
  });

  test("is hidden after the first link and for free-mail addresses", () => {
    expect(
      ownDomainOffer({ subscription: company, isFirstLink: false, now: outOfPromo }),
    ).toBeNull();
    const freeMail = { ...free, companyEmailDomain: null };
    expect(
      ownDomainOffer({ subscription: freeMail, isFirstLink: true, now: outOfPromo }),
    ).toBeNull();
  });

  test("is hidden for paying accounts, team workspaces, restricted accounts and until loaded", () => {
    const pro = { ...company, plan: "pro" as const, subscriptionMode: "update" as const };
    const ultra = { ...pro, plan: "ultra" as const };
    const cancelledPro = { ...pro, subscriptionMode: "resume" as const };
    const team = { ...company, plan: "ultra" as const, isTeamWorkspace: true };
    const freeInTeam = { ...company, isTeamWorkspace: true };
    const restricted = { ...company, isRestricted: true };
    for (const subscription of [pro, ultra, cancelledPro, team, freeInTeam, restricted, null]) {
      expect(ownDomainOffer({ subscription, isFirstLink: true, now: outOfPromo })).toBeNull();
    }
  });
});

describe("first_link_own_domain upgrade source", () => {
  test("leads to pricing with Pro highlighted and a reason line", () => {
    expect(buildUpgradeUrl("pro", FIRST_LINK_OWN_DOMAIN_SOURCE)).toBe(
      "/dashboard/pricing?highlight=pro&source=first_link_own_domain",
    );
    expect(getUpgradeReason(FIRST_LINK_OWN_DOMAIN_SOURCE, "pro")).toBe("Custom domains are on Pro");
  });
});
