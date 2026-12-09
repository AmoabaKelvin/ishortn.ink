import { describe, expect, test } from "bun:test";

import {
  proUpgradeSource,
  sidebarUpgradeReason,
  visitsUpgradeReason,
} from "./sidebar-upgrade-reason";

const base = {
  events: { count: 100, limit: 1000 },
  qrCodes: { count: 1, limit: 5 },
  linksAtLimit: false,
  signals: { hiddenClicks: 0, workDomain: null, recentLinks: 3 },
};

describe("sidebarUpgradeReason", () => {
  test("leads with tracked clicks from 60% of the monthly cap", () => {
    expect(sidebarUpgradeReason({ ...base, events: { count: 599, limit: 1000 } }).source).toBe(
      "sidebar_free",
    );
    expect(
      sidebarUpgradeReason({
        ...base,
        events: { count: 600, limit: 1000 },
        qrCodes: { count: 5, limit: 5 },
        signals: { hiddenClicks: 40, workDomain: "acme.com", recentLinks: 3 },
      }),
    ).toEqual({ source: "sidebar_visits_cap", label: "600/1,000 tracked clicks used" });
  });

  test("keeps the paused source and caps the count at the limit while tracking is paused", () => {
    expect(visitsUpgradeReason({ count: 1200, limit: 1000, paused: { dropped: 200 } })).toEqual({
      source: "sidebar_events_paused",
      label: "1,000/1,000 tracked clicks used",
    });
  });

  test("then hidden clicks, pluralised", () => {
    const reason = (hiddenClicks: number) =>
      sidebarUpgradeReason({
        ...base,
        qrCodes: { count: 5, limit: 5 },
        signals: { hiddenClicks, workDomain: "acme.com", recentLinks: 3 },
      });
    expect(reason(1284)).toEqual({
      source: "sidebar_hidden_clicks",
      label: "1,284 older clicks hidden",
      hiddenClicks: 1284,
    });
    expect(reason(1).label).toBe("1 older click hidden");
  });

  test("then the QR code cap", () => {
    expect(
      sidebarUpgradeReason({
        ...base,
        qrCodes: { count: 5, limit: 5 },
        signals: { hiddenClicks: 0, workDomain: "acme.com", recentLinks: 3 },
      }),
    ).toEqual({ source: "sidebar_qr_cap", label: "5/5 QR codes used" });
  });

  test("then a branded domain from a work email, once 3 links were created in 30 days", () => {
    const reason = (recentLinks: number) =>
      sidebarUpgradeReason({
        ...base,
        signals: { hiddenClicks: 0, workDomain: "acme.com", recentLinks },
      });
    expect(reason(3)).toEqual({ source: "sidebar_domain", label: "Use links.acme.com" });
    expect(reason(2)).toEqual({ source: "sidebar_free", label: "Upgrade to Pro" });
    expect(reason(0).source).toBe("sidebar_free");
  });

  test("falls back to the generic button, skipping signal reasons until they arrive", () => {
    expect(sidebarUpgradeReason(base)).toEqual({ source: "sidebar_free", label: "Upgrade to Pro" });
    expect(sidebarUpgradeReason({ ...base, linksAtLimit: true, signals: null }).source).toBe(
      "sidebar_free_at_limit",
    );
    expect(
      sidebarUpgradeReason({ ...base, events: undefined, qrCodes: undefined, signals: null })
        .source,
    ).toBe("sidebar_free");
  });
});

describe("proUpgradeSource", () => {
  const below = {
    events: { count: 7999, limit: 10000 },
    links: { count: 799, limit: 1000 },
    domains: { count: 2, limit: 3 },
  };

  test("shows usage only while every Pro cap is below 80%", () => {
    expect(proUpgradeSource(below)).toBeNull();
    expect(proUpgradeSource({})).toBeNull();
    expect(proUpgradeSource({ events: { count: 9000, limit: null } })).toBeNull();
  });

  test("shows the Ultra link from 80% of any cap", () => {
    expect(proUpgradeSource({ ...below, events: { count: 8000, limit: 10000 } })).toBe(
      "sidebar_pro",
    );
    expect(proUpgradeSource({ ...below, links: { count: 800, limit: 1000 } })).toBe("sidebar_pro");
    expect(proUpgradeSource({ ...below, domains: { count: 3, limit: 3 } })).toBe("sidebar_pro");
  });

  test("keeps the paused source while tracking is paused", () => {
    expect(
      proUpgradeSource({
        ...below,
        events: { count: 10000, limit: 10000, paused: { dropped: 4 } },
      }),
    ).toBe("sidebar_events_paused");
  });
});
