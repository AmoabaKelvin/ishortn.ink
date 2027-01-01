import { describe, expect, setSystemTime, test } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import {
  FreeUpgradeButton,
  SidebarStats,
} from "@/app/(main)/dashboard/_components/navigation/sidebar-stats";
import { TrackingPausedNotice } from "@/app/(main)/dashboard/_components/tracking-paused-banner";
import {
  PromoOfferSuffix,
  UpgradeOfferProvider,
} from "@/app/(main)/dashboard/_components/upgrade-offer";
import {
  LockedRangeNotice,
  RangeSelector,
} from "@/app/(main)/dashboard/analytics/[alias]/_components/range-selector";
import {
  HeldClicksNotice,
  LimitedAnalyticsNotice,
} from "@/app/(main)/dashboard/analytics/_components/limited-analytics-notice";
import { WeeklySummaryUpgradeCard } from "@/app/(main)/dashboard/analytics/overview/_components/weekly-summary-upgrade-card";
import { EmptyStateFree } from "@/app/(main)/dashboard/folders/_components/empty-state-free";
import UpgradeText from "@/app/(main)/dashboard/qrcodes/_components/upgrade-text";
import {
  ApiKeySunsetNotice,
  ApiProGate,
} from "@/app/(main)/dashboard/settings/tokens/_components/api-access-notice";
import { ACTIVE_PROMO } from "@/lib/billing/promo";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { TRPCReactProvider } from "@/trpc/react";

import { UpgradeCta } from "./upgrade-cta";

import type { Promo } from "@/lib/billing/promo";
import type { ReactNode } from "react";

// ACTIVE_PROMO's window is a placeholder while no campaign is scheduled; copy is checked against a
// real launch-week window.
const launchWeek = {
  ...ACTIVE_PROMO,
  startsAt: "2026-12-15T08:00:00Z",
  endsAt: "2026-12-17T07:59:59Z",
};

// Static render: hooks resolve against the real provider, effects (and so the
// recordView mutation) never run.
const render = (node: ReactNode) =>
  renderToStaticMarkup(<TRPCReactProvider>{node}</TRPCReactProvider>);

const hrefs = (html: string) =>
  [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]!.replaceAll("&amp;", "&"));

describe("UpgradeCta", () => {
  test("links to pricing with the required plan and source", () => {
    const html = render(
      <UpgradeCta requiredPlan="ultra" source="teams" className="x">
        Upgrade
      </UpgradeCta>,
    );
    expect(hrefs(html)).toEqual(["/dashboard/pricing?highlight=ultra&source=teams"]);
    expect(html).toContain('class="x"');
  });
});

describe("plan gates render the shared CTA", () => {
  test("folders empty state", () => {
    expect(hrefs(render(<EmptyStateFree />))).toEqual([
      "/dashboard/pricing?highlight=pro&source=folders",
    ]);
  });

  test("API access gate and sunset notice", () => {
    expect(hrefs(render(<ApiProGate />))).toEqual([
      "/dashboard/pricing?highlight=pro&source=api_access",
    ]);
    expect(
      hrefs(
        render(
          <ApiKeySunsetNotice
            access={{ status: "revoked", deprecatedAt: new Date(), sunsetAt: new Date() }}
          />,
        ),
      ),
    ).toEqual(["/dashboard/pricing?highlight=pro&source=api_access"]);
  });

  test("inline upgrade text", () => {
    expect(hrefs(render(<UpgradeText text="Upgrade" source="qr_create_limit" />))).toEqual([
      "/dashboard/pricing?highlight=pro&source=qr_create_limit",
    ]);
  });

  test("analytics range picker keeps the locked-range notice closed until a locked range is picked", () => {
    const free = render(<RangeSelector isProPlan={false} value="7d" onRangeChange={() => {}} />);
    expect(hrefs(free)).toEqual([]);
    const pro = render(<RangeSelector isProPlan value="30d" onRangeChange={() => {}} />);
    expect(hrefs(pro)).toEqual([]);
  });
});

describe("limit-moment prompts", () => {
  const text = (html: string) =>
    html
      .replace(/<[^>]+>/g, "")
      .replaceAll("&amp;", "&")
      .replaceAll("&#x27;", "'");
  const free = (node: ReactNode, promo: Promo | null = null) =>
    render(
      <UpgradeOfferProvider promo={promo} directCheckout>
        {node}
      </UpgradeOfferProvider>,
    );
  const proPrice = `$${PLAN_PRICES_USD.pro}/month`;
  const checkout = (source: string) =>
    `/dashboard/pricing?plan=pro&interval=monthly&source=${source}`;
  const compare = (source: string) => `/dashboard/pricing?highlight=pro&source=${source}`;
  const pause = {
    pausedAt: new Date("2026-11-12T09:00:00Z"),
    heldSince: new Date("2026-11-12T09:00:00Z"),
    resetsAt: new Date("2026-12-01T00:00:00Z"),
    held: 0,
    dropped: 4210,
  };

  test("the paused banner quotes the Pro price and checks out directly for Free accounts", () => {
    const html = free(
      <TrackingPausedNotice
        pause={pause}
        target={{ plan: "pro", label: "Upgrade to Pro" }}
        promo={null}
        onDismiss={() => {}}
      />,
    );
    expect(text(html)).toContain(
      "Tracking paused on Nov 12: 4,210 clicks on your links weren't recorded, and new clicks won't be until Dec 1. Pro records up to 10,000 clicks a month and resumes tracking as soon as you upgrade.",
    );
    expect(text(html)).toContain(`Upgrade to Pro · ${proPrice}`);
    expect(hrefs(html)).toEqual([
      checkout("events_paused_banner"),
      compare("events_paused_banner"),
    ]);
  });

  test("the banner says held clicks are saved, and names any past the held allowance", () => {
    const banner = (held: number, dropped: number) =>
      free(
        <TrackingPausedNotice
          pause={{ ...pause, held, dropped }}
          target={{ plan: "pro", label: "Upgrade to Pro" }}
          promo={null}
          onDismiss={() => {}}
        />,
      );
    const heldOnly = banner(2410, 0);
    expect(text(heldOnly)).toContain(
      "You've reached this month's 1,000 visible clicks. Since Nov 12 your links got 2,410 more. They're saved for 30 days: upgrade to Pro to see them.",
    );
    expect(text(heldOnly)).not.toContain("saved.");
    expect(hrefs(heldOnly)).toEqual([
      checkout("events_held_banner"),
      compare("events_held_banner"),
    ]);

    expect(text(banner(10000, 312))).toContain(
      "your links got 10,000 more. They're saved for 30 days: upgrade to Pro to see them. 312 more past 10,000 weren't saved.",
    );
  });

  test("an account paused before clicks were held dates them from the first held click and names no dropped ones", () => {
    const html = free(
      <TrackingPausedNotice
        pause={{
          ...pause,
          held: 1250,
          dropped: 1958,
          pausedAt: new Date("2026-12-06T10:00:00Z"),
          heldSince: new Date("2026-12-16T14:00:00Z"),
        }}
        target={{ plan: "pro", label: "Upgrade to Pro" }}
        promo={null}
        onDismiss={() => {}}
      />,
    );
    expect(text(html)).toContain(
      "You've reached this month's 1,000 visible clicks. Since Dec 16 your links got 1,250 more. They're saved for 30 days: upgrade to Pro to see them.",
    );
    expect(text(html)).not.toContain("Dec 6");
    expect(text(html)).not.toContain("1,958");
    expect(text(html)).not.toContain("past 10,000");
  });

  test("the held-clicks notice names the count and first day, and renders nothing without any", () => {
    // The day label drops the year only when it matches the current year.
    setSystemTime(new Date("2026-12-11T00:00:00Z"));
    try {
      const notice = (count: number) =>
        render(
          <HeldClicksNotice
            heldClicks={{ count, since: count ? new Date("2026-12-03T10:00:00Z") : null }}
            scope="link"
            source="held_clicks_link"
          />,
        );
      expect(text(notice(1234))).toContain(
        "1,234 more clicks on this link since 3 Dec are hidden on Free. Upgrade to Pro to see them.",
      );
      expect(hrefs(notice(1234))).toEqual([compare("held_clicks_link")]);
      expect(text(notice(1))).toContain("1 more click on this link since 3 Dec is hidden on Free.");
      expect(notice(0)).toBe("");
    } finally {
      setSystemTime();
    }
  });

  test("the sidebar says new clicks are hidden on Free and counts held and lost ones", () => {
    const sidebar = (paused: { held: number; dropped: number }) =>
      free(
        <SidebarStats
          monthlyLinkCount={3}
          userHasPaidPlan={false}
          linkLimit={30}
          eventUsage={{
            count: 1000,
            limit: 1000,
            heldLimit: 10000,
            resetsAt: new Date("2027-01-01T00:00:00Z"),
            paused,
          }}
          plan="free"
          shown
        />,
      );
    const heldOnly = text(sidebar({ held: 2410, dropped: 0 }));
    expect(heldOnly).toContain("New clicks are hidden until you upgrade or Jan 1.");
    expect(heldOnly).toContain("2,410 clicks hidden");
    expect(heldOnly).not.toContain("not recorded");
    expect(text(sidebar({ held: 10000, dropped: 1 }))).toContain(
      "10,000 clicks hidden · 1 click not recorded",
    );
  });

  test("hidden-clicks prompts check out from 50 hidden clicks", () => {
    const sidebar = (hiddenClicks: number) =>
      free(
        <FreeUpgradeButton
          reason={{
            source: "sidebar_hidden_clicks",
            label: `${hiddenClicks.toLocaleString("en-US")} older clicks hidden`,
            hiddenClicks,
          }}
          shown
          promo={null}
        />,
      );
    const many = sidebar(1568);
    expect(text(many)).toContain("1,568 older clicks hidden on Free");
    expect(text(many)).toContain(`Upgrade to Pro · $${PLAN_PRICES_USD.pro}/mo`);
    expect(hrefs(many)).toEqual([
      checkout("sidebar_hidden_clicks"),
      compare("sidebar_hidden_clicks"),
    ]);
    expect(hrefs(sidebar(49))).toEqual([compare("sidebar_hidden_clicks")]);

    const notice = free(<LimitedAnalyticsNotice hiddenClicks={1568} source="link_analytics" />);
    expect(text(notice)).toBe(
      `1,568 older clicks are hidden on Free (last 7 days shown). Upgrade to Pro for ${proPrice} to see all of them, or compare plans.`,
    );
    expect(hrefs(notice)).toEqual([checkout("link_analytics"), compare("link_analytics")]);
    expect(
      hrefs(free(<LimitedAnalyticsNotice hiddenClicks={49} source="analytics_overview" />)),
    ).toEqual([compare("analytics_overview")]);
    // QR analytics keeps its pricing link.
    expect(
      hrefs(free(<LimitedAnalyticsNotice hiddenClicks={1568} source="qr_analytics" />)),
    ).toEqual([compare("qr_analytics")]);
  });

  test("hidden-clicks prompts quote the price but link to pricing without a direct checkout", () => {
    const notice = render(
      <UpgradeOfferProvider promo={null}>
        <LimitedAnalyticsNotice hiddenClicks={1568} source="analytics_overview" />
      </UpgradeOfferProvider>,
    );
    expect(text(notice)).toContain(`Upgrade to Pro for ${proPrice} to see all of them.`);
    expect(hrefs(notice)).toEqual([compare("analytics_overview")]);
  });

  test("the weekly summary card quotes Pro's price and checks out under the email's source", () => {
    const history = free(<WeeklySummaryUpgradeCard reason="history" hiddenClicks={2418} />);
    expect(text(history)).toContain(
      "2,418 clicks older than 7 days are hidden. Pro shows all of them.",
    );
    expect(text(history)).toContain(`Upgrade to Pro · $${PLAN_PRICES_USD.pro}/mo`);
    expect(hrefs(history)).toEqual([
      checkout("weekly_summary_history"),
      compare("weekly_summary_history"),
    ]);
    expect(hrefs(free(<WeeklySummaryUpgradeCard reason="cap" hiddenClicks={0} />))).toEqual([
      checkout("weekly_summary_cap"),
      compare("weekly_summary_cap"),
    ]);
    expect(hrefs(free(<WeeklySummaryUpgradeCard reason="paused" hiddenClicks={0} />))).toEqual([
      checkout("weekly_summary_paused"),
      compare("weekly_summary_paused"),
    ]);
    // Accounts that can't start a new checkout get the pricing page, still under the source.
    const noCheckout = render(
      <UpgradeOfferProvider promo={null}>
        <WeeklySummaryUpgradeCard reason="history" hiddenClicks={2418} />
      </UpgradeOfferProvider>,
    );
    expect(hrefs(noCheckout)).toEqual([compare("weekly_summary_history")]);
  });

  test("Pro accounts keep the pricing link, with the Ultra price", () => {
    const html = render(
      <UpgradeOfferProvider promo={null}>
        <TrackingPausedNotice
          pause={pause}
          target={{ plan: "ultra", label: "Upgrade to Ultra" }}
          promo={null}
          onDismiss={() => {}}
        />
      </UpgradeOfferProvider>,
    );
    expect(text(html)).toContain(`Upgrade to Ultra · $${PLAN_PRICES_USD.ultra}/month`);
    expect(text(html)).not.toContain("Compare plans");
    expect(hrefs(html)).toEqual(["/dashboard/pricing?highlight=ultra&source=events_paused_banner"]);
  });

  test("the paused sidebar names the lost clicks and checks out directly", () => {
    const sidebar = (
      <SidebarStats
        monthlyLinkCount={3}
        userHasPaidPlan={false}
        linkLimit={30}
        eventUsage={{ count: 1000, limit: 1000, paused: { dropped: 4210 } }}
        plan="free"
        shown
      />
    );
    const html = free(sidebar);
    expect(text(html)).toContain("4,210 clicks not recorded");
    expect(text(html)).toContain(`Upgrade to Pro · $${PLAN_PRICES_USD.pro}/mo`);
    expect(hrefs(html)).toEqual([checkout("sidebar_events_paused")]);

    // A team workspace or restricted account goes through the pricing page instead.
    expect(hrefs(render(sidebar))).toEqual([compare("sidebar_events_paused")]);
  });

  test("the locked-range notice names hidden clicks only when there are some", () => {
    const withClicks = free(<LockedRangeNotice hiddenClicks={1284} onDismiss={() => {}} />);
    expect(text(withClicks)).toContain(
      `Free shows the last 7 days. 1,284 older clicks on this link are hidden. Pro keeps a year of detailed analytics for ${proPrice}.`,
    );
    expect(hrefs(withClicks)).toEqual([checkout("analytics_range"), compare("analytics_range")]);

    const none = free(<LockedRangeNotice hiddenClicks={0} onDismiss={() => {}} />);
    expect(text(none)).toContain(
      `Free shows the last 7 days. Pro keeps a year of detailed analytics for ${proPrice}.`,
    );
  });

  test("the API gate and key notice quote the price and check out directly", () => {
    const gate = free(<ApiProGate />);
    expect(text(gate)).toContain(`Pro is ${proPrice} and includes the REST API.`);
    expect(hrefs(gate)).toEqual([checkout("api_access"), compare("api_access")]);

    const notice = free(
      <ApiKeySunsetNotice
        access={{ status: "sunsetting", deprecatedAt: new Date(), sunsetAt: new Date() }}
      />,
    );
    expect(text(notice)).toContain(`Pro is ${proPrice} and includes the REST API.`);
    expect(hrefs(notice)).toEqual([checkout("api_access"), compare("api_access")]);
  });

  test("a running promo quotes the discounted price and carries its UTMs", () => {
    const html = free(<ApiProGate />, ACTIVE_PROMO);
    expect(text(html)).toContain("Pro is $6.40/month for 12 months and includes the REST API.");
    expect(hrefs(html)[0]).toBe(
      `${checkout("api_access")}&utm_source=app&utm_medium=upgrade_prompt&utm_campaign=producthunt_2026_12&utm_content=api_access`,
    );
  });
});

describe("promo offer in upgrade prompts", () => {
  const withPromo = (node: ReactNode) =>
    render(<UpgradeOfferProvider promo={launchWeek}>{node}</UpgradeOfferProvider>);
  const utm = "&utm_source=app&utm_medium=upgrade_prompt&utm_campaign=producthunt_2026_12";
  const offerTitle = "Launch week: 20% off Pro";
  const offerPrice = "$6.40/mo for 12 months, then $8/mo. Ends Wed 16 Dec.";
  const offerLine = "Launch week: Pro is 20% off your first year until Wednesday 16 December.";

  const freeSidebar = (monthlyLinkCount: number) => (
    <SidebarStats
      monthlyLinkCount={monthlyLinkCount}
      userHasPaidPlan={false}
      linkLimit={30}
      plan="free"
      shown
    />
  );

  test("the Free sidebar CTA shows the promo price only with a promo", () => {
    const plain = render(freeSidebar(3));
    expect(plain).not.toContain(offerTitle);
    expect(hrefs(plain)).toEqual(["/dashboard/pricing?highlight=pro&source=sidebar_free"]);

    const offer = withPromo(freeSidebar(3));
    // React splits adjacent text nodes with comments in static markup.
    const text = offer.replaceAll("<!-- -->", "");
    expect(text).toContain(offerTitle);
    expect(text).toContain(offerPrice);
    expect(text).toContain("Upgrade to Pro");
    expect(hrefs(offer)).toEqual([
      `/dashboard/pricing?highlight=pro&source=sidebar_free${utm}&utm_content=sidebar_free`,
    ]);

    expect(hrefs(withPromo(freeSidebar(30)))).toEqual([
      `/dashboard/pricing?highlight=pro&source=sidebar_free_at_limit${utm}&utm_content=sidebar_free_at_limit`,
    ]);
  });

  test("the Free sidebar CTA quotes the usage reason with its own source", () => {
    const visits = render(
      <SidebarStats
        monthlyLinkCount={3}
        userHasPaidPlan={false}
        linkLimit={30}
        eventUsage={{ count: 720, limit: 1000 }}
        qrCodeUsage={{ count: 5, limit: 5 }}
        plan="free"
        shown
      />,
    );
    expect(visits).toContain("720/1,000 tracked clicks used");
    expect(hrefs(visits)).toEqual(["/dashboard/pricing?highlight=pro&source=sidebar_visits_cap"]);

    const qr = render(
      <SidebarStats
        monthlyLinkCount={3}
        userHasPaidPlan={false}
        linkLimit={30}
        qrCodeUsage={{ count: 5, limit: 5 }}
        plan="free"
        shown
      />,
    );
    expect(qr).toContain("5/5 QR codes used");
    expect(hrefs(qr)).toEqual(["/dashboard/pricing?highlight=pro&source=sidebar_qr_cap"]);
  });

  test("the Pro sidebar shows usage only below 80% of every Pro cap", () => {
    const html = render(
      <SidebarStats
        monthlyLinkCount={799}
        userHasPaidPlan
        linkLimit={1000}
        eventUsage={{ count: 7999, limit: 10000 }}
        domainUsage={{ count: 2, limit: 3 }}
        plan="pro"
        shown
      />,
    );
    expect(html).not.toContain("Upgrade to Ultra");
    expect(hrefs(html)).toEqual([]);
  });

  test("the Pro sidebar CTA appears near a Pro cap and never shows the offer", () => {
    const html = withPromo(
      <SidebarStats monthlyLinkCount={800} userHasPaidPlan linkLimit={1000} plan="pro" shown />,
    );
    expect(html.replaceAll("<!-- -->", "")).not.toContain(offerTitle);
    expect(hrefs(html)).toEqual(["/dashboard/pricing?highlight=ultra&source=sidebar_pro"]);

    const domains = render(
      <SidebarStats
        monthlyLinkCount={3}
        userHasPaidPlan
        linkLimit={1000}
        domainUsage={{ count: 3, limit: 3 }}
        plan="pro"
        shown
      />,
    );
    expect(hrefs(domains)).toEqual(["/dashboard/pricing?highlight=ultra&source=sidebar_pro"]);
  });

  test("inline upgrade text gets the offer sentence and UTMs only with a promo", () => {
    const sentence = (
      <p>
        Viewing limited analytics (last 7 days).{" "}
        <UpgradeText text="Upgrade to Pro" source="link_analytics" /> for full data.
        <PromoOfferSuffix />
      </p>
    );
    const plain = render(sentence);
    expect(plain).not.toContain(offerLine);
    expect(hrefs(plain)).toEqual(["/dashboard/pricing?highlight=pro&source=link_analytics"]);

    const offer = withPromo(sentence);
    expect(offer).toContain(offerLine);
    expect(hrefs(offer)).toEqual([
      `/dashboard/pricing?highlight=pro&source=link_analytics${utm}&utm_content=link_analytics`,
    ]);
  });

  test("the Free analytics notice names the hidden clicks, then the offer", () => {
    const html = withPromo(<LimitedAnalyticsNotice hiddenClicks={42} source="link_analytics" />);
    const text = html.replace(/<[^>]+>/g, "");
    expect(text).toBe(
      `42 older clicks are hidden on Free (last 7 days shown). Upgrade to Pro to see all of them. ${offerLine}`,
    );
    expect(hrefs(html)).toEqual([
      `/dashboard/pricing?highlight=pro&source=link_analytics${utm}&utm_content=link_analytics`,
    ]);

    // From 50 hidden clicks the link quotes the promo price.
    const many = withPromo(<LimitedAnalyticsNotice hiddenClicks={1284} source="link_analytics" />);
    expect(many.replace(/<[^>]+>/g, "")).toBe(
      `1,284 older clicks are hidden on Free (last 7 days shown). Upgrade to Pro for $6.40/month for 12 months to see all of them. ${offerLine}`,
    );

    // Nothing to show when the window hides no clicks, except outside the hidden-clicks pages.
    for (const source of ["analytics_overview", "link_analytics"]) {
      expect(withPromo(<LimitedAnalyticsNotice hiddenClicks={0} source={source} />)).toBe("");
    }
    const qr = render(<LimitedAnalyticsNotice hiddenClicks={0} source="qr_analytics" />);
    expect(qr.replace(/<[^>]+>/g, "")).toBe(
      "Viewing limited analytics (last 7 days). Upgrade to Pro for full data.",
    );

    // With the days known, the count leads with them.
    const span = withPromo(
      <LimitedAnalyticsNotice
        hiddenClicks={1284}
        hiddenClickSpan={{ from: "2025-11-01", to: "2025-11-24" }}
        source="link_analytics"
      />,
    );
    expect(span.replace(/<[^>]+>/g, "")).toBe(
      `1,284 clicks from 1–24 Nov 2025 are hidden on Free (last 7 days shown). Upgrade to Pro for $6.40/month for 12 months to see all of them. ${offerLine}`,
    );
  });
});
