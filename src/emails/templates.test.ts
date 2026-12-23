import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import path from "node:path";

import { render } from "@react-email/components";
import { createElement, type FunctionComponent } from "react";

import { env } from "@/env.mjs";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { ACTIVE_PROMO, promoOfferLine } from "@/lib/billing/promo";
import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { eventUsageUpgrade } from "@/server/lib/notifications/event-usage";
import { promoPausedNoticeUrl } from "@/server/lib/notifications/promo-paused-notice";
import { renderEmail } from "@/server/lib/notifications/render-email";
import { scheduledReportEmailProps } from "@/server/lib/notifications/scheduled-report";
import { upgradeNudgeEmailProps } from "@/server/lib/notifications/upgrade-nudge";
import {
  weeklySummaryEmailProps,
  type WeeklySummaryContent,
} from "@/server/lib/notifications/weekly-summary";

import { EmailLayout, EMAIL_POSTAL_ADDRESS } from "./_components/layout";
import { planGraceSubject } from "./_components/plan-grace-subject";
import CheckoutReminderEmail, {
  checkoutReminderFeatures,
  checkoutReminderSubject,
  checkoutReminderUrl,
} from "./checkout-reminder";
import EventUsageAlertEmail, {
  droppedPastHeldSentence,
  eventUsageSubject,
} from "./event-usage-alert";
import EventsPausedReminderEmail, { eventsPausedReminderSubject } from "./events-paused-reminder";
import FirstClickEmail, { firstClickDetails, firstClickSubject } from "./first-click";
import FirstLinkNudgeEmail from "./first-link-nudge";
import PlanGraceEmail, { type PlanGraceEmailProps } from "./plan-grace";
import ProDomainSetupEmail, { customDomainAllowance } from "./pro-domain-setup";
import PromoPausedNoticeEmail, { promoPausedNoticeSubject } from "./promo-paused-notice";
import ScheduledReportEmail, { comparePeriods, scheduledReportSubject } from "./scheduled-report";
import UpgradeNudgeEmail, {
  UPGRADE_NUDGE_PREVIEWS,
  upgradeNudgeSubject,
  type UpgradeNudgeEmailProps,
} from "./upgrade-nudge";
import WeeklySummaryEmail, {
  compareWeeks,
  pausedCopy,
  tryThisCopy,
  upgradeCopy,
  WEEKLY_SUMMARY_PREVIEWS,
  weeklySummaryPreview,
  weeklySummarySubject,
} from "./weekly-summary";
import WelcomeEmail from "./welcome";

// ACTIVE_PROMO's window is a placeholder while no campaign is scheduled; copy is checked against a
// real launch-week window.
const launchWeek = {
  ...ACTIVE_PROMO,
  startsAt: "2026-12-15T08:00:00Z",
  endsAt: "2026-12-17T07:59:59Z",
};

type Template = FunctionComponent<object> & { PreviewProps?: object };

const files = readdirSync(import.meta.dir).filter(
  (file) => file.endsWith(".tsx") && !file.endsWith(".test.tsx"),
);

describe("email templates", () => {
  test("every template is covered", () => {
    expect(files.length).toBe(29);
  });

  for (const file of files) {
    test(`${file} renders in the shared layout`, async () => {
      const mod: { default: Template } = await import(path.join(import.meta.dir, file));
      const Template = mod.default;
      expect(Template.PreviewProps).toBeDefined();

      const html = await render(createElement(Template, Template.PreviewProps));

      // Header, dark-mode support and footer from EmailLayout
      expect(html).toContain('src="https://ishortn.ink/email/logo-tile@2x.png"');
      expect(html).toMatch(/<a href="([^"]+)" class="email-wordmark"[^>]*>iShortn<\/a>/);
      const brandHref = html.match(/<a href="([^"]+)" class="email-wordmark"/)?.[1];
      expect(brandHref).toBe(
        file === "scheduled-report.tsx"
          ? "https://ishortn.ink/e-report-wordmark"
          : "https://ishortn.ink/dashboard",
      );
      expect(html).toContain('<meta name="color-scheme" content="light dark"/>');
      expect(html).toContain("prefers-color-scheme: dark");
      expect(html).toContain("Questions? Reply to this email.");
      expect(html).toContain(EMAIL_POSTAL_ADDRESS);
      // No fixed widths that could overflow a 390px screen
      expect(html).not.toMatch(/(?<![-\w])width:\s*\d{3,}px/);
      // Campaign tags live on the short links, never in template URLs
      expect(html).not.toMatch(/href="[^"]*utm_/);
    });

    test(`${file} sends a clean plain-text part`, async () => {
      const mod: { default: Template } = await import(path.join(import.meta.dir, file));
      const Template = mod.default;
      const { text } = await renderEmail(
        createElement(Template, Template.PreviewProps),
        "ama@example.com",
      );

      expect(text).not.toMatch(/[\u00A0\u200B-\u200F\uFEFF]{2,}/);
      const urls = text.match(/https?:\/\/\S+/g) ?? [];
      expect(urls).toEqual([...new Set(urls)]);
      expect(text).toContain("Sent to ama@example.com.");
      expect(text).toEndWith(EMAIL_POSTAL_ADDRESS);
    });
  }
});

describe("email layout", () => {
  test("a system email shows its eyebrow and headline", async () => {
    const html = await render(
      createElement(
        EmailLayout,
        {
          preview: "Your week",
          eyebrow: "Weekly summary · 16-22 Nov",
          headline: "1,284 clicks",
        },
        null,
      ),
    );

    expect(html).toContain("Weekly summary · 16-22 Nov");
    expect(html).toContain("text-transform:uppercase");
    expect(html).toMatch(/<h1[^>]*>1,284 clicks<\/h1>/);
  });

  test("a letter opens with the first name and has no headline", async () => {
    const html = await render(
      createElement(
        EmailLayout,
        {
          preview: "A note",
          variant: "letter",
          recipientName: "Ama Osei",
        },
        null,
      ),
    );

    expect(html).toContain("Hi <!-- -->Ama<!-- -->,");
    expect(html).not.toContain("<h1");
  });
});

describe("first link nudge", () => {
  test("links to link and QR creation and offers a way to turn it off", async () => {
    const html = await render(createElement(FirstLinkNudgeEmail, FirstLinkNudgeEmail.PreviewProps));

    expect(html).toContain("Create your first link");
    expect(html).toContain('href="https://ishortn.ink/e-nudge-link"');
    expect(html).toContain("Prefer a QR code?");
    expect(html).toContain('href="https://ishortn.ink/e-nudge-qr"');
    expect(html).toContain("The iShortn team");
    expect(html).toContain("Email settings");
  });

  test("greets users stored without a real name as there", async () => {
    for (const userName of [null, "null null"]) {
      const html = await render(
        createElement(FirstLinkNudgeEmail, { ...FirstLinkNudgeEmail.PreviewProps, userName }),
      );

      expect(html).toContain("Hi <!-- -->there<!-- -->,");
      expect(html).not.toContain("null");
    }
  });

  test("drops a literal null part from the greeting", async () => {
    const html = await render(
      createElement(FirstLinkNudgeEmail, {
        ...FirstLinkNudgeEmail.PreviewProps,
        userName: "Ama null",
      }),
    );

    expect(html).toContain("Hi <!-- -->Ama<!-- -->,");
    expect(html).not.toContain("null");
  });
});

describe("first click", () => {
  test("names the short link in the subject", () => {
    expect(firstClickSubject("ishortn.ink/launch")).toBe("ishortn.ink/launch got its first click");
  });

  test("names the link and the click, links to its analytics and mentions QR codes", async () => {
    const { html, text } = await renderEmail(
      createElement(FirstClickEmail, FirstClickEmail.PreviewProps),
      "ama@example.com",
    );

    expect(html).toContain("ishortn.ink/launch");
    expect(text.replace(/\s+/g, " ")).toContain(
      "just got its first click from Accra, Ghana on a phone.",
    );
    expect(html).toContain("See who&#x27;s clicking");
    expect(html).toContain('href="https://ishortn.ink/e-first-click#analytics=1042"');
    expect(html).toContain('href="https://ishortn.ink/e-first-click-qr"');
    expect(html).toContain("Email settings");
    expect(html).not.toMatch(/upgrade|pricing|\bPro\b/i);
  });

  test("describes only the parts of the click that are known", () => {
    expect(firstClickDetails({ city: "Accra", country: "Ghana", device: "Mobile" })).toBe(
      " from Accra, Ghana on a phone",
    );
    expect(firstClickDetails({ city: "Unknown", country: "Ghana", device: "desktop" })).toBe(
      " from Ghana on a computer",
    );
    expect(firstClickDetails({ city: null, country: "Unknown", device: "tablet" })).toBe(
      " on a tablet",
    );
    expect(firstClickDetails({ city: "Accra", country: "Ghana", device: "smarttv" })).toBe(
      " from Accra, Ghana",
    );
    expect(firstClickDetails({ city: null, country: null, device: "Unknown" })).toBe("");
  });
});

describe("checkout reminder", () => {
  const plain = async (props: Partial<Parameters<typeof CheckoutReminderEmail>[0]> = {}) =>
    (
      await renderEmail(
        createElement(CheckoutReminderEmail, { ...CheckoutReminderEmail.PreviewProps, ...props }),
        "ama@example.com",
      )
    ).text.replace(/\s+/g, " ");

  test("names the plan in the subject", () => {
    expect(checkoutReminderSubject("pro")).toBe("Your iShortn Pro checkout is still open");
    expect(checkoutReminderSubject("ultra")).toBe("Your iShortn Ultra checkout is still open");
  });

  test("states the plan, interval and list price the checkout was for", async () => {
    expect(await plain()).toContain(
      `You started a checkout for iShortn Pro, billed monthly at $${PLAN_PRICES_USD.pro} a month, but it wasn't completed.`,
    );
    expect(await plain({ plan: "ultra", interval: "annual" })).toContain(
      `iShortn Ultra, billed annually at $${PLAN_PRICES_ANNUAL_USD.ultra} a year`,
    );
  });

  test("lists three of the plan's features and invites a reply", async () => {
    expect(checkoutReminderFeatures("pro")).toHaveLength(3);
    expect(checkoutReminderFeatures("ultra")).toHaveLength(3);
    expect(checkoutReminderFeatures("ultra")).not.toContain("Everything in Pro");
    const text = await plain();
    for (const feature of checkoutReminderFeatures("pro")) expect(text).toContain(feature);
    expect(text).toContain("If something went wrong at checkout, reply to this email");
  });

  test("its one button opens a fresh checkout for the plan, logged as the reminder", async () => {
    expect(checkoutReminderUrl("ultra", "annual")).toBe(
      "https://ishortn.ink/dashboard/pricing?plan=ultra&interval=annual&source=checkout_reminder",
    );
    const html = await render(
      createElement(CheckoutReminderEmail, {
        ...CheckoutReminderEmail.PreviewProps,
        plan: "ultra",
        interval: "annual",
        checkoutUrl: checkoutReminderUrl("ultra", "annual"),
      }),
    );

    expect(html).toContain("Finish upgrading to <!-- -->Ultra");
    expect(html).toContain(
      'href="https://ishortn.ink/dashboard/pricing?plan=ultra&amp;interval=annual&amp;source=checkout_reminder"',
    );
    expect(html).toContain("Unsubscribe");
    expect(html).toContain("Email settings");
  });
});

describe("pro domain setup", () => {
  const plain = async (props: Partial<Parameters<typeof ProDomainSetupEmail>[0]> = {}) =>
    (
      await renderEmail(
        createElement(ProDomainSetupEmail, { ...ProDomainSetupEmail.PreviewProps, ...props }),
        "ama@example.com",
      )
    ).text.replace(/\s+/g, " ");

  test("states the plan's domain allowance from the plan caps", async () => {
    expect(customDomainAllowance("pro")).toBe(`${PLAN_CAPS.pro.domainLimit} custom domains`);
    expect(await plain()).toContain(
      `Your iShortn Pro plan includes ${PLAN_CAPS.pro.domainLimit} custom domains`,
    );
    expect(await plain({ plan: "ultra" })).toContain(
      "Your iShortn Ultra plan includes unlimited custom domains",
    );
  });

  test("has one tracked button to the domains page, a reply invitation and a way to opt out", async () => {
    const html = await render(createElement(ProDomainSetupEmail, ProDomainSetupEmail.PreviewProps));

    expect(html.match(/href="https:\/\/ishortn\.ink\/e-domain-setup-add"/g)).toHaveLength(1);
    expect(html).toContain("Add your domain");
    expect(html).toContain("about 5 minutes");
    expect(html).toContain("Reply if you want help setting it up.");
    expect(html).toContain("Founder, iShortn");
    expect(html).toContain("Email settings");
    expect(html).toContain("https://ishortn.ink/api/email/unsubscribe?token=user_1.sig");
  });

  test("signs off as the team without a founder name", async () => {
    const text = await plain({ founderName: null });
    expect(text).toContain("The iShortn team");
    expect(text).not.toContain("Founder, iShortn");
  });
});

describe("welcome", () => {
  const plain = async (props: Parameters<typeof WelcomeEmail>[0]) =>
    (await renderEmail(createElement(WelcomeEmail, props), "ama@example.com")).text.replace(
      /\s+/g,
      " ",
    );

  test("greets by first name, points at creating a link and signs off as the founder", async () => {
    const html = await render(createElement(WelcomeEmail, WelcomeEmail.PreviewProps));
    const text = await plain(WelcomeEmail.PreviewProps);

    expect(text).toStartWith(
      "Paste a long URL, get a short link and a QR code. Here is where to start. Hi Ama,",
    );
    expect(html).toContain('href="https://ishortn.ink/e-welcome-link"');
    expect(html).toContain(">Create a link</a>");
    expect(html).toContain('href="https://ishortn.ink/e-welcome-domains"');
    expect(html).toContain('href="https://ishortn.ink/e-welcome-qr"');
    expect(text).toContain("reply to this email. A person reads every reply.");
    expect(text).toContain("Kelvin Founder, iShortn");
  });

  test("has no hire paragraph, personal site, hard-coded address, exclamation or em dash", async () => {
    const html = await render(createElement(WelcomeEmail, WelcomeEmail.PreviewProps));
    const text = await plain(WelcomeEmail.PreviewProps);

    expect(html).not.toMatch(/for hire|kelvinamoaba|Developer|mailto:|@ishortn\.ink/i);
    expect(text).not.toMatch(/[!\u2014]/);
  });

  test("greets users without a real name as there and signs off as the team without a founder", async () => {
    for (const userName of [null, "", "null null"]) {
      const text = await plain({ userName, founderName: null });

      expect(text).toContain("Hi there,");
      expect(text).not.toContain("null");
      expect(text).toContain("The iShortn team");
      expect(text).not.toContain("Founder");
    }
  });
});

describe("events paused reminder", () => {
  test("states the held clicks, how long they're kept and the Pro price", async () => {
    const props = EventsPausedReminderEmail.PreviewProps;
    const html = await render(createElement(EventsPausedReminderEmail, props));

    expect(eventsPausedReminderSubject(props)).toBe(
      "2,694 clicks are waiting in your account since December 2",
    );
    expect(html).toMatch(
      /<h1[^>]*>2,694 clicks are waiting in your account since December 2<\/h1>/,
    );
    expect(html).toContain("Upgrade within 30 days to see the saved clicks.");
    expect(html).toContain("<!-- -->2,694 clicks<!-- --> reached your links");
    expect(html).toContain("saved in your account for <!-- -->30<!-- --> days");
    expect(html).not.toContain("recorded");
    expect(html).toContain(
      "Pro records up to <!-- -->10,000<!-- --> clicks a month at <!-- -->$8/month",
    );
    expect(html).toContain('href="https://ishortn.ink/e-events-reminder"');
  });

  test("clicks past the hold ceiling are the only ones said not to be recorded", async () => {
    const props = { ...EventsPausedReminderEmail.PreviewProps, held: 10_000, dropped: 1_234 };
    const { text } = await renderEmail(
      createElement(EventsPausedReminderEmail, props),
      "ama@example.com",
    );
    expect(eventsPausedReminderSubject(props)).toBe(
      "10,000 clicks are waiting in your account since December 2",
    );
    expect(text.replace(/\s+/g, " ")).toContain("1,234 more clicks past 10,000 weren't recorded.");
    expect(eventsPausedReminderSubject({ held: 1, dropped: 0, pausedOn: "December 2" })).toBe(
      "1 click is waiting in your account since December 2",
    );
    const one = await renderEmail(
      createElement(EventsPausedReminderEmail, { ...props, dropped: 1 }),
      "ama@example.com",
    );
    expect(one.text.replace(/\s+/g, " ")).toContain("1 more click past 10,000 wasn't recorded.");
  });

  test("clicks dropped before holding started aren't called past the hold ceiling", async () => {
    const props = { ...EventsPausedReminderEmail.PreviewProps, held: 1_250, dropped: 1_958 };
    const { text } = await renderEmail(
      createElement(EventsPausedReminderEmail, props),
      "ama@example.com",
    );
    expect(text).toContain("1,250 clicks");
    expect(text).not.toContain("1,958");
    expect(text).not.toContain("past 10,000");
  });

  test("with only dropped clicks (paused before clicks were held) it says they weren't recorded", async () => {
    const props = { ...EventsPausedReminderEmail.PreviewProps, held: 0, dropped: 2_694 };
    const html = await render(createElement(EventsPausedReminderEmail, props));

    expect(eventsPausedReminderSubject(props)).toBe(
      "2,694 clicks weren't recorded since December 2",
    );
    expect(html).toMatch(/<h1[^>]*>2,694 clicks weren&#x27;t recorded since December 2<\/h1>/);
    expect(html).toContain("<!-- -->2,694 clicks<!-- --> reached your links");
    expect(html).toContain("Tracking resumes for free on <!-- -->January 1");
    expect(html).toContain(
      "Pro records up to <!-- -->10,000<!-- --> clicks a month at <!-- -->$8/month",
    );
    expect(html).toContain("Keep tracking every click: Pro, <!-- -->$8/month");
    expect(html).toContain('href="https://ishortn.ink/e-events-reminder"');
    expect(html).not.toContain("Launch week");
    expect(html).toContain("Email settings");
  });

  test("large counts use en-US separators", () => {
    expect(eventsPausedReminderSubject({ held: 0, dropped: 30_212, pausedOn: "December 1" })).toBe(
      "30,212 clicks weren't recorded since December 1",
    );
    expect(eventsPausedReminderSubject({ held: 30_212, dropped: 0, pausedOn: "December 1" })).toBe(
      "30,212 clicks are waiting in your account since December 1",
    );
    expect(
      eventsPausedReminderSubject({ held: 0, dropped: 1_234_567, pausedOn: "December 1" }),
    ).toBe("1,234,567 clicks weren't recorded since December 1");
  });

  test("in a promo it quotes the discounted price and the offer", async () => {
    const html = await render(
      createElement(EventsPausedReminderEmail, {
        ...EventsPausedReminderEmail.PreviewProps,
        promo: ACTIVE_PROMO,
      }),
    );
    expect(html).toContain("$6.40/month for 12 months");
    expect(html).toContain("Launch week: Pro is 20% off your first year");
  });
});

describe("promo paused notice", () => {
  test("held clicks lead the subject and headline, saved for 30 days", async () => {
    const props = { ...PromoPausedNoticeEmail.PreviewProps, promo: launchWeek };
    const html = await render(createElement(PromoPausedNoticeEmail, props));

    expect(promoPausedNoticeSubject(props)).toBe(
      "1,284 clicks are waiting in your account since November 20",
    );
    expect(html).toMatch(
      /<h1[^>]*>1,284 clicks are waiting in your account since November 20<\/h1>/,
    );
    expect(html).toContain("Upgrade within 30 days to see the saved clicks.");
    expect(html).toContain(
      "Free plan&#x27;s <!-- -->1,000<!-- --> visible clicks for this month on <!-- -->November 20",
    );
    expect(html).toContain("saved in your account for <!-- -->30<!-- --> days");
    expect(html).not.toContain("recorded");
    expect(html).toContain("Pro includes 10,000 tracked clicks a month");
    expect(html).toContain('href="https://ishortn.ink/e-paused-pro"');
  });

  test("held plus dropped clicks name both, held only in the subject", async () => {
    const props = { ...PromoPausedNoticeEmail.PreviewProps, held: 10_000, dropped: 2 };
    const { text } = await renderEmail(
      createElement(PromoPausedNoticeEmail, props),
      "ama@example.com",
    );
    expect(promoPausedNoticeSubject(props)).toBe(
      "10,000 clicks are waiting in your account since November 20",
    );
    expect(text.replace(/\s+/g, " ")).toContain("2 more clicks past 10,000 weren't recorded.");
    expect(promoPausedNoticeSubject({ ...props, held: 1 })).toBe(
      "1 click is waiting in your account since November 20",
    );
  });

  test("clicks dropped before holding started aren't called past the hold ceiling", async () => {
    const props = { ...PromoPausedNoticeEmail.PreviewProps, held: 1_250, dropped: 1_958 };
    const { text } = await renderEmail(
      createElement(PromoPausedNoticeEmail, props),
      "ama@example.com",
    );
    expect(text).toContain("1,250 clicks");
    expect(text).not.toContain("1,958");
    expect(text).not.toContain("past 10,000");
  });

  test("a Free account under Pro's allowance is offered Pro with the promo", async () => {
    const props = {
      ...PromoPausedNoticeEmail.PreviewProps,
      held: 0,
      dropped: 1_284,
      promo: launchWeek,
    };
    const html = await render(createElement(PromoPausedNoticeEmail, props));

    expect(promoPausedNoticeSubject(props)).toBe(
      "1,284 clicks haven't been tracked since November 20",
    );
    expect(html).toMatch(/<h1[^>]*>Click tracking is paused until December 1<\/h1>/);
    expect(html).toContain("Your links still work. Tracking resumes on its own on December 1.");
    expect(html).toContain(
      "Free plan&#x27;s <!-- -->1,000<!-- --> tracked clicks for this month on <!-- -->November 20",
    );
    expect(html).toContain("<!-- -->1,284 clicks<!-- --> reached your links");
    expect(html).toContain("Pro includes 10,000 tracked clicks a month");
    expect(html).toContain(
      "Launch week: Pro is 20% off your first year until Wednesday 16 December.",
    );
    expect(html).toContain("Upgrade to Pro");
    expect(html).toContain('href="https://ishortn.ink/e-paused-pro"');
    expect(html).toContain("Email settings");
  });

  test("one untracked click is singular", () => {
    expect(promoPausedNoticeSubject({ held: 0, dropped: 1, pausedOn: "November 20" })).toBe(
      "1 click hasn't been tracked since November 20",
    );
  });

  test("an account over Pro's allowance is offered Ultra", async () => {
    const html = await render(
      createElement(PromoPausedNoticeEmail, {
        ...PromoPausedNoticeEmail.PreviewProps,
        held: 0,
        dropped: 12_000,
        upgrade: {
          plan: "ultra",
          label: "Upgrade to Ultra",
          url: promoPausedNoticeUrl("ultra"),
        },
      }),
    );

    expect(html).toContain("Ultra has no monthly limit on tracked clicks");
    expect(html).toContain("Launch week: Ultra is 20% off your first year");
    expect(html).toContain("Upgrade to Ultra");
    expect(html).toContain('href="https://ishortn.ink/e-paused-ultra"');
    expect(html).not.toContain("Pro includes");
  });
});

describe("weekly summary", () => {
  const content = {
    weekLabel: "16-22 Nov",
    clicks: 1_310,
    humanClicks: 1_284,
    previousHumanClicks: 1_043,
    topLinks: [
      { shortUrl: "ishortn.ink/spring-launch", name: "Spring launch", clicks: 742 },
      { shortUrl: "go.acme.com/menu", name: null, clicks: 318 },
    ],
    topCountry: { name: "Ghana", clicks: 611 },
    topSource: { name: "Instagram", clicks: 402 },
    upgrade: null,
    attention: null,
    tryThis: null,
  };
  const html = (upgrade: WeeklySummaryContent["upgrade"] = null) =>
    render(
      createElement(WeeklySummaryEmail, weeklySummaryEmailProps("user_1", { ...content, upgrade })),
    );
  const brokenLink = (linkId: number, alias: string, qrCodeOnly = false) => ({
    linkId,
    alias,
    shortUrl: `ishortn.ink/${alias}`,
    name: linkId === 42 ? "Table menu QR" : null,
    problem: "404 Not Found",
    brokenSince: new Date("2026-11-12T06:00:00Z"),
    qrCodeOnly,
  });
  const withAttention = (
    attention: WeeklySummaryContent["attention"],
    overrides: Partial<WeeklySummaryContent> = {},
  ) =>
    render(
      createElement(
        WeeklySummaryEmail,
        weeklySummaryEmailProps("user_1", { ...content, ...overrides, attention }),
      ),
    );

  // Human and all clicks are the same unless a test is about the difference.
  const counts = (humanClicks: number, previousHumanClicks: number) => ({
    clicks: humanClicks,
    humanClicks,
    previousHumanClicks,
  });

  test("the subject carries the week's change in human clicks", () => {
    expect(weeklySummarySubject(counts(1_284, 1_043))).toBe(
      "Your links got 1,284 human clicks last week, up 23%",
    );
    expect(weeklySummarySubject(counts(50, 100))).toBe(
      "Your links got 50 human clicks last week, down 50%",
    );
    expect(weeklySummarySubject(counts(30, 1))).toBe(
      "Your links got 30 human clicks last week, up 2,900%",
    );
  });

  test("the subject leaves out the change when it is 0% or there is no prior week", () => {
    expect(weeklySummarySubject(counts(10, 10))).toBe("Your links got 10 human clicks last week");
    expect(weeklySummarySubject(counts(1_001, 1_000))).toBe(
      "Your links got 1,001 human clicks last week",
    );
    expect(weeklySummarySubject(counts(10, 0))).toBe("Your links got 10 human clicks last week");
    expect(weeklySummarySubject(counts(1, 0))).toBe("Your links got 1 human click last week");
  });

  test("the subject compares human clicks, not all clicks", () => {
    expect(
      weeklySummarySubject({ clicks: 1_500, humanClicks: 1_200, previousHumanClicks: 1_200 }),
    ).toBe("Your links got 1,200 human clicks last week");
  });

  test("the preheader names the top link and country", () => {
    expect(weeklySummaryPreview(content)).toBe(
      "Top link: Spring launch with 742 clicks. Most clicks came from Ghana.",
    );
    expect(
      weeklySummaryPreview({
        ...content,
        topLinks: [{ shortUrl: "go.acme.com/menu", name: null, clicks: 1 }],
        topCountry: null,
      }),
    ).toBe("Top link: go.acme.com/menu with 1 click.");
  });

  test("shows the eyebrow, totals, top links, country, source and the analytics button", async () => {
    const page = await html();

    expect(page).toContain("Weekly summary · 16-22 Nov");
    expect(page).toContain("Top link: Spring launch with 742 clicks.");
    expect(page).toContain("1,284 human clicks");
    expect(page).toContain("1,310 all clicks");
    expect(page.indexOf("1,284 human clicks")).toBeLessThan(page.indexOf("1,310 all clicks"));
    expect(page).toContain("Up 23% from 1,043 the week before.");
    expect(page).toContain("Spring launch");
    expect(page).toContain("ishortn.ink/spring-launch");
    expect(page).toContain("go.acme.com/menu");
    expect(page).toContain("742");
    expect(page).toContain("<strong>Ghana</strong>");
    expect(page).toContain("<strong>Instagram</strong>");
    const plain = await render(
      createElement(WeeklySummaryEmail, weeklySummaryEmailProps("user_1", content)),
      { plainText: true },
    );
    expect(plain.replace(/\s+/g, " ")).toContain(
      "Most clicks came from Ghana (611) and Instagram (402).",
    );
    expect(page).toContain(">View analytics</a>");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-analytics"');
    expect(page).toContain("Email settings");
    expect(page).not.toContain("Track every click");
    expect(page).not.toContain("Upgrade to Pro");
    expect(page).not.toContain("Hi Ama");
  });

  test("a paused Free account gets the untracked clicks and the upgrade as the main button", async () => {
    const page = await html({ reason: "paused", count: 342 });

    expect(page).toContain("342 clicks this month weren&#x27;t tracked.");
    expect(page).toContain(
      "Free includes 1,000 tracked clicks a month and your links passed that. Pro includes 10,000.",
    );
    expect(page).toContain('href="https://ishortn.ink/e-weekly-paused"');
    expect(page).toContain(">Track every click</a>");
    expect(page).not.toContain(">View analytics</a>");
    expect(page).not.toContain("Upgrade to Pro");
    // The analytics link stays, as text under the button.
    expect(page).toContain("open your analytics");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-analytics"');
    expect(page.indexOf("e-weekly-paused")).toBeLessThan(page.indexOf("e-weekly-analytics"));
  });

  test("a Free account with held clicks hears they're waiting, not that they were lost", async () => {
    const page = await html({ reason: "paused", count: 342, held: 342 });

    expect(page).toContain("342 clicks this month are waiting in your account.");
    expect(page).toContain(
      "Free shows 1,000 clicks a month and your links passed that. The rest are saved for 30 days and appear in your analytics when you upgrade. Pro includes 10,000.",
    );
    expect(page).not.toContain("tracked.");
    expect(page).not.toContain("recorded");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-paused"');
  });

  test("clicks past the hold ceiling are named as not recorded", async () => {
    const page = await html({ reason: "paused", count: 10_250, held: 10_000 });

    expect(page).toContain("10,000 clicks this month are waiting in your account.");
    expect(page).toContain(
      "250 more clicks past 10,000 weren&#x27;t recorded. Pro includes 10,000.",
    );
  });

  test("clicks dropped before holding started aren't called past the hold ceiling", async () => {
    const page = await html({ reason: "paused", count: 3_208, held: 1_250 });

    expect(page).toContain("1,250 clicks this month are waiting in your account.");
    expect(page).toContain(
      "The rest are saved for 30 days and appear in your analytics when you upgrade. Pro includes 10,000.",
    );
    expect(page).not.toContain("1,958");
    expect(page).not.toContain("past 10,000");
  });

  test("the past-ceiling sentence needs the hold ceiling reached and clicks dropped", () => {
    expect(droppedPastHeldSentence(1_958, 1_250)).toBeNull();
    expect(droppedPastHeldSentence(0, 10_000)).toBeNull();
    expect(droppedPastHeldSentence(1_958, 0)).toBeNull();
    expect(droppedPastHeldSentence(312, 10_000)).toBe(
      "312 more clicks past 10,000 weren't recorded.",
    );
    expect(droppedPastHeldSentence(1, 10_000)).toBe("1 more click past 10,000 wasn't recorded.");
  });

  test("a Free account at 60%+ of the cap gets its usage with a link to Pro", async () => {
    const page = await html({ reason: "cap", count: 640 });

    expect(page).toContain("You&#x27;ve used 640 of 1,000 tracked clicks this month.");
    expect(page).toContain("Upgrade to Pro");
    expect(page).toContain("for 10,000 a month.");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-cap"');
    expect(page).toContain(">View analytics</a>");
    expect(page).not.toContain("hidden on the Free plan");
  });

  test("a Free account with older clicks gets the hidden-history line with a link to Pro", async () => {
    const page = await html({ reason: "history", count: 2_418 });

    expect(page).toContain("2,418 clicks older than 7 days are hidden on the Free plan.");
    expect(page).toContain("to see your full history.");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-history"');
    expect(page).toContain(">View analytics</a>");
    expect(page).not.toContain("tracked clicks this month");
  });

  test("a Free account with a broken QR link gets the block, the fix button and the Pro line", async () => {
    const page = await withAttention({
      links: [brokenLink(42, "table-menu", true)],
      moreCount: 0,
      showProAlerts: true,
    });

    expect(page).toContain("Needs attention");
    expect(page).toContain("This QR code sends people to a page that&#x27;s down.");
    expect(page).toContain("Table menu QR");
    expect(page).toContain("ishortn.ink/table-menu");
    expect(page).toContain("<strong>Destination down</strong>");
    expect(page).toContain("404 Not Found");
    expect(page).toContain("Since 12 Nov");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-fix-qr#edit=42"');
    expect(page).toContain(">Fix destination</a>");
    expect(page).toContain("Pro alerts you the same day a destination breaks.");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-alerts"');
    expect(page).not.toContain("more</a>");
  });

  test("a Pro account gets the block without the Pro line, and the rest as a count", async () => {
    const page = await withAttention({
      links: [brokenLink(7, "menu-a"), brokenLink(8, "menu-b"), brokenLink(9, "menu-c")],
      moreCount: 4,
      showProAlerts: false,
    });

    expect(page).toContain("These QR codes send people to pages that are down.");
    expect(page).toContain('href="https://ishortn.ink/e-weekly-fix#edit=7&amp;search=menu-a"');
    expect(page).toContain('href="https://ishortn.ink/e-weekly-fix#edit=9&amp;search=menu-c"');
    expect(page.match(/>Fix destination<\/a>/g)).toHaveLength(3);
    expect(page).toContain('href="https://ishortn.ink/e-weekly-fix"');
    expect(page).toContain("And 4 more");
    expect(page).not.toContain("Pro alerts you");
  });

  test("no broken QR links, no block", async () => {
    const page = await html();

    expect(page).not.toContain("Needs attention");
    expect(page).not.toContain("Fix destination");
    expect(page).not.toContain("Pro alerts you");
  });

  test("a week without clicks leads with the broken QR codes", async () => {
    const attention = { links: [brokenLink(42, "table-menu", true)], moreCount: 0 };
    expect(weeklySummarySubject(counts(0, 3), 1)).toBe("1 QR code points to a page that's down");
    expect(weeklySummarySubject(counts(0, 0), 5)).toBe("5 QR codes point to pages that are down");
    expect(weeklySummarySubject(counts(2, 0), 1)).toBe("Your links got 2 human clicks last week");
    expect(
      weeklySummaryPreview({
        ...content,
        ...counts(0, 0),
        topLinks: [],
        topCountry: null,
        attention: {
          ...attention,
          moreUrl: "",
          proAlertsUrl: null,
        },
      }),
    ).toBe("1 QR code points to a page that's down.");

    const page = await withAttention(
      { ...attention, showProAlerts: true },
      {
        clicks: 0,
        humanClicks: 0,
        previousHumanClicks: 0,
        topLinks: [],
        topCountry: null,
        topSource: null,
      },
    );
    expect(page).toContain("a QR code on your account points to a page that&#x27;s down");
    expect(page).not.toContain("because your links got clicks");
  });

  const withTryThis = (tryThis: WeeklySummaryContent["tryThis"]) =>
    render(
      createElement(WeeklySummaryEmail, weeklySummaryEmailProps("user_1", { ...content, tryThis })),
    );

  test("no Try this line without a tip", async () => {
    const page = await withTryThis(null);
    expect(page).not.toContain("Try this");
    expect(page).not.toContain("e-weekly-try");
  });

  test("the scheduled report tip links the top link through the report short link", async () => {
    const page = await withTryThis({
      tip: "scheduled_report",
      linkId: 1042,
      activeLinks: 3,
      linkName: "Spring launch",
    });
    expect(page).toContain(">Try this</p>");
    expect(page).toContain(
      "3 of your links got clicks last week. iShortn can email the report for Spring launch to a client or your team every week or month, so you don&#x27;t have to export it.",
    );
    expect(page).toContain('href="https://ishortn.ink/e-weekly-try-report#report=1042"');
    expect(page).toContain(">Schedule a report</a>");
    // Never replaces the main button, and sits before it.
    expect(page).toContain(">View analytics</a>");
    expect(page.indexOf("e-weekly-try-report")).toBeLessThan(page.indexOf("e-weekly-analytics"));
  });

  test("the Linktree tip adds the Free bio page limit on Free only", async () => {
    const free = await withTryThis({ tip: "bio_page_linktree", clicks: 186, freePlan: true });
    expect(free).toContain(
      "186 of last week&#x27;s clicks came through your Linktree. Paste that page&#x27;s URL into a new iShortn bio page and its links come over in one step. On Free, a bio page holds 3 links.",
    );
    expect(free).toContain('href="https://ishortn.ink/e-weekly-try-ltree#create=linktree"');
    expect(free).toContain(">Import from Linktree</a>");

    const pro = await withTryThis({ tip: "bio_page_linktree", clicks: 186, freePlan: false });
    expect(pro).toContain("its links come over in one step.");
    expect(pro).not.toContain("On Free, a bio page holds");
  });

  test("the social tip names the source and the share of clicks", async () => {
    const page = await withTryThis({ tip: "bio_page_social", percent: 64, source: "Instagram" });
    expect(page).toContain(
      "64% of last week&#x27;s clicks came from Instagram. A bio page gives your profile one link that leads to all your others, and you see the clicks on each one here.",
    );
    expect(page).toContain('href="https://ishortn.ink/e-weekly-try-bio#create"');
    expect(page).toContain(">Create a bio page</a>");
  });

  test("the QR PDF tip says scans for a QR code's own link, visits for a shared one", async () => {
    const page = await withTryThis({
      tip: "qr_pdf",
      qrCodeId: 77,
      qrCodeName: "Table menu QR",
      visits: 1_318,
      scans: true,
    });
    expect(page).toContain(
      "Your QR code Table menu QR got 1,318 scans last week. Download it as a PDF for print, in any size from 1 to 50 cm, with a &quot;Scan me&quot; frame.",
    );
    expect(page).toContain('href="https://ishortn.ink/e-weekly-try-qrpdf#pdf=77"');
    expect(page).toContain(">Download print PDF</a>");

    expect(
      tryThisCopy({ tip: "qr_pdf", qrCodeName: "Flyer", visits: 1, scans: true }).body,
    ).toStartWith("Your QR code Flyer got 1 scan last week.");
    expect(
      tryThisCopy({ tip: "qr_pdf", qrCodeName: "Flyer", visits: 1, scans: false }).body,
    ).toStartWith("Your QR code Flyer was opened 1 time last week.");
    expect(
      tryThisCopy({ tip: "qr_pdf", qrCodeName: "Flyer", visits: 12, scans: false }).body,
    ).toStartWith("Your QR code Flyer was opened 12 times last week.");
  });

  test("every Try this preview renders without exclamation marks or em dashes", async () => {
    for (const props of Object.values(WEEKLY_SUMMARY_PREVIEWS)) {
      const text = await render(createElement(WeeklySummaryEmail, props), { plainText: true });
      expect(text).not.toMatch(/[!\u2014]/);
      expect(text.includes("Try this")).toBe(props.tryThis !== null);
    }
  });

  test("the copy handles one click", () => {
    expect(upgradeCopy({ reason: "history", count: 1 }).lead).toBe(
      "1 click older than 7 days is hidden on the Free plan.",
    );
    expect(pausedCopy(1).lead).toBe("1 click this month wasn't tracked.");
    expect(pausedCopy(1, 1).lead).toBe("1 click this month is waiting in your account.");
  });

  test("has no exclamation marks or em dashes in any state", async () => {
    for (const upgrade of [
      null,
      { reason: "paused", count: 342 },
      { reason: "paused", count: 342, held: 342 },
      { reason: "paused", count: 10_342, held: 10_000 },
      { reason: "cap", count: 640 },
      { reason: "history", count: 2_418 },
    ] as const) {
      const text = await render(
        createElement(
          WeeklySummaryEmail,
          weeklySummaryEmailProps("user_1", { ...content, upgrade }),
        ),
        { plainText: true },
      );
      expect(text).not.toMatch(/[!\u2014]/);
    }
    const attention = await render(
      createElement(WeeklySummaryEmail, WeeklySummaryEmail.PreviewProps),
      { plainText: true },
    );
    expect(attention).not.toMatch(/[!\u2014]/);
  });

  test("the footer offers a one-click unsubscribe for the weekly summary", async () => {
    const page = await render(createElement(WeeklySummaryEmail, WeeklySummaryEmail.PreviewProps));

    expect(page).toContain("Unsubscribe");
    expect(page).toContain("/api/email/unsubscribe?token=user_1.sig&amp;list=weekly-summary");
    expect(page).toContain("You received this weekly summary");
  });

  test("compares the week with the one before", () => {
    expect(compareWeeks(10, 0)).toBe("Your links had no human clicks the week before.");
    expect(compareWeeks(10, 10)).toBe("The same as the week before.");
    expect(compareWeeks(5, 10)).toBe("Down 50% from 10 the week before.");
    expect(compareWeeks(1_001, 1_000)).toBe("Up less than 1% from 1,000 the week before.");
    expect(compareWeeks(30, 1)).toBe("Up 2,900% from 1 the week before.");
  });
});

describe("upgrade nudge", () => {
  // Plain text wraps at 80 columns; collapse it so sentences can be matched whole.
  const plain = async (props: UpgradeNudgeEmailProps) =>
    (await render(createElement(UpgradeNudgeEmail, props), { plainText: true })).replace(
      /\s+/g,
      " ",
    );
  const html = (props: UpgradeNudgeEmailProps) => render(createElement(UpgradeNudgeEmail, props));

  const expected = {
    limit_hit: {
      subject: "Custom domains is part of Pro",
      paragraph: "On 21 November you tried custom domains. That comes with Pro.",
    },
    events: {
      subject: "Your links are on pace to pass 1,000 tracked clicks this month",
      paragraph:
        "Free includes 1,000 tracked clicks a month. Your links are at 640, so at this pace they'll pass it around 27 November. After that they keep working, but new clicks won't show in your analytics until the count resets on 1 December. Pro includes 10,000 tracked clicks a month.",
    },
    links: {
      subject: "You've used 18 of your 30 free links this month",
      paragraph:
        "Free includes 30 new links a month and you've used 18. Your count resets on 1 December. Pro includes 1,000 new links a month.",
    },
    analytics: {
      subject: "Your first clicks are leaving the 7-day view",
      paragraph:
        "Free shows the last 7 days of clicks. Your first clicks came in on 19 November, so they drop out of your dashboard on 26 November. Pro shows all of them.",
    },
    domain: {
      subject: "Your links could be on your own domain",
      paragraph:
        "With Pro your links can use your own domain, like go.yourbrand.com, instead of ours. You can connect up to 3.",
    },
  };

  for (const props of Object.values(UPGRADE_NUDGE_PREVIEWS)) {
    test(`${props.angle.reason}: subject, angle paragraph, preview text and the price`, async () => {
      const want = expected[props.angle.reason];
      const text = await plain(props);

      expect(upgradeNudgeSubject(props.angle)).toBe(want.subject);
      expect(text).toContain(want.paragraph);
      // The preview text is the paragraph's first sentence, so it leads the plain-text body.
      expect(text.trimStart()).toStartWith(
        want.paragraph.slice(0, want.paragraph.indexOf(".") + 1),
      );
      expect(text).toContain("Hi Ama,");
      expect(text).toContain(
        `Pro is $${PLAN_PRICES_USD.pro} a month, or $${PLAN_PRICES_ANNUAL_USD.pro} a year.`,
      );
      expect(text).toContain("Compare plans");
      expect(text).toContain("I won't send you this email again. Kelvin");
      expect(text).not.toContain("isht.ink");
    });
  }

  test("the analytics angle once the first clicks are out of view", async () => {
    const props = UPGRADE_NUDGE_PREVIEWS.analytics;
    const angle = { ...props.angle, ended: true };

    expect(upgradeNudgeSubject(angle)).toBe("Your first clicks are outside the 7-day view");
    expect(await plain({ ...props, angle })).toContain(
      "Free shows the last 7 days of clicks, so your clicks from before 16 November are already out of view. Pro shows all of them.",
    );
  });

  const content = {
    name: "Ama",
    signupDate: "18 November",
    linkCount: 1,
    clickCount: 1,
    angle: { reason: "domain" as const },
  };
  const beforePromo = new Date("2026-11-23T12:00:00Z");

  test("states links and clicks, and leaves clicks out when there are none", async () => {
    expect(await plain(upgradeNudgeEmailProps("user_1", content, beforePromo))).toContain(
      "You've made 1 link since you joined iShortn on 18 November, and they've had 1 click so far.",
    );
    expect(
      await plain(
        upgradeNudgeEmailProps(
          "user_1",
          { ...content, linkCount: 1_204, clickCount: 25_310 },
          beforePromo,
        ),
      ),
    ).toContain(
      "You've made 1,204 links since you joined iShortn on 18 November, and they've had 25,310 clicks so far.",
    );
    const none = await plain(
      upgradeNudgeEmailProps("user_1", { ...content, clickCount: 0 }, beforePromo),
    );
    expect(none).toContain("You've made 1 link since you joined iShortn on 18 November.");
    expect(none).not.toContain("so far");
  });

  test("shows the promo line only inside the promo window", async () => {
    const at = (iso: string) => plain(upgradeNudgeEmailProps("user_1", content, new Date(iso)));

    expect(await at("2026-12-01T00:00:00.500Z")).toContain(
      `${promoOfferLine(ACTIVE_PROMO, "Pro")} The discount is applied at checkout.`,
    );
    expect(await at("2026-11-30T23:00:00Z")).not.toContain("Launch week");
    expect(await at("2026-12-15T09:00:00Z")).not.toContain("Launch week");
  });

  test("the CTA is the tracked link for its angle, and the footer unsubscribes", async () => {
    const secret = env.EMAIL_UNSUBSCRIBE_SECRET;
    Object.assign(env, { EMAIL_UNSUBSCRIBE_SECRET: "u".repeat(32) });
    try {
      const props = upgradeNudgeEmailProps(
        "user_1",
        { ...content, angle: { reason: "links", monthlyLinkCount: 16, resetDate: "1 December" } },
        beforePromo,
      );
      const rendered = await html(props);

      expect(props.upgradeUrl).toBe("https://ishortn.ink/e-upgrade-links");
      expect(rendered).toContain(`href="${props.upgradeUrl}"`);
      expect(props.unsubscribeUrl).toStartWith(
        "https://ishortn.ink/api/email/unsubscribe?token=user_1.",
      );
      expect(rendered).toContain(">Unsubscribe</a>");
      expect(rendered).toContain("Email settings");
      expect(rendered).toContain(
        "You&#x27;re getting this one-time email because you have an iShortn account with product emails turned on.",
      );
      expect(rendered).not.toContain("isht.ink");
    } finally {
      Object.assign(env, { EMAIL_UNSUBSCRIBE_SECRET: secret });
    }
  });
});

describe("scheduled report", () => {
  const props = ScheduledReportEmail.PreviewProps;

  test("subject names the period type, target, clicks and change", () => {
    expect(scheduledReportSubject(props)).toBe(
      "Monthly report for Acme Studio client links: 4,812 clicks, up 23%",
    );
    expect(
      scheduledReportSubject({ ...props, frequency: "weekly", clicks: 1, previousClicks: 0 }),
    ).toBe("Weekly report for Acme Studio client links: 1 click");
  });

  test("compares with the period before in words", () => {
    expect(comparePeriods(4_812, 3_907, "monthly")).toBe("Up 23% from 3,907 the month before.");
    expect(comparePeriods(5, 10, "weekly")).toBe("Down 50% from 10 the week before.");
    expect(comparePeriods(3, 3, "weekly")).toBe("The same as the week before.");
    expect(comparePeriods(3, 0, "weekly")).toBe("No clicks the week before.");
    expect(comparePeriods(0, 0, "monthly")).toBe("No clicks the month before either.");
  });

  test("a recipient gets an unsubscribe link and no account settings", async () => {
    const html = await render(createElement(ScheduledReportEmail, props));
    expect(html).toContain("Monthly folder report · October 2026");
    expect(html).toContain("Ama Mensah set up a monthly report for Acme Studio client links.");
    expect(html).toContain(">Unsubscribe</a>");
    expect(html).not.toContain("Email settings");
    expect(html).toContain("Top countries");
    expect(html).toContain("go.acmestudio.com/menu");
  });

  test("links the public stats page only when sharing is on", async () => {
    const without = await render(createElement(ScheduledReportEmail, props));
    expect(without).not.toContain("View live stats");

    const statsUrl = "https://ishortn.ink/stats/abc123";
    const shared = await render(createElement(ScheduledReportEmail, { ...props, statsUrl }));
    expect(shared).toContain("View live stats");
    expect(shared).toContain(`href="${statsUrl}"`);
  });

  test("a period without clicks leaves out the breakdowns", async () => {
    const html = await render(
      createElement(ScheduledReportEmail, {
        ...props,
        clicks: 0,
        previousClicks: 0,
        topLinks: [],
        countries: [],
        devices: [],
        sources: [],
      }),
    );
    expect(html).toContain("0 clicks");
    expect(html).not.toContain("Top countries");
    expect(html).not.toContain("Top links");
  });

  test("each recipient's unsubscribe link is signed for that report and address", () => {
    const previous = env.EMAIL_UNSUBSCRIBE_SECRET;
    Object.assign(env, { EMAIL_UNSUBSCRIBE_SECRET: "s".repeat(32) });
    try {
      const { unsubscribeUrl } = scheduledReportEmailProps(12, "client@example.com", props);
      expect(unsubscribeUrl).toStartWith(
        "https://ishortn.ink/api/email/unsubscribe?token=12%3Aclient%40example.com.",
      );
      expect(unsubscribeUrl).toEndWith("&list=scheduled-report");
    } finally {
      Object.assign(env, { EMAIL_UNSUBSCRIBE_SECRET: previous });
    }
  });
});

describe("cap, grace, promo-paused and upgrade-nudge copy", () => {
  const eventUsage = (["free", "pro"] as const).flatMap((plan) =>
    [80, 90, 100].flatMap((threshold) =>
      [ACTIVE_PROMO, null].flatMap((promo) =>
        [true, false].map((onPaceToReachLimit) => {
          const limit = PLAN_CAPS[plan].eventsLimit ?? 0;
          const upgrade = eventUsageUpgrade(plan, threshold, onPaceToReachLimit);
          if (!upgrade) throw new Error(`no upgrade for ${plan}`);
          const props = {
            ...EventUsageAlertEmail.PreviewProps,
            plan,
            threshold,
            limit,
            currentCount: Math.round((limit * threshold) / 100),
            onPaceToReachLimit,
            upgrade,
            promo,
          };
          return {
            name: `event usage ${plan} ${threshold}%`,
            subject: eventUsageSubject(props),
            element: createElement(EventUsageAlertEmail, props),
          };
        }),
      ),
    ),
  );

  const promoPaused = (["pro", "ultra"] as const).map((plan) => {
    const props = {
      ...PromoPausedNoticeEmail.PreviewProps,
      upgrade: { plan, label: `Upgrade to ${plan}`, url: promoPausedNoticeUrl(plan) },
    };
    return {
      name: `promo paused ${plan}`,
      subject: promoPausedNoticeSubject(props),
      element: createElement(PromoPausedNoticeEmail, props),
    };
  });

  const pausedReminder = [ACTIVE_PROMO, null].map((promo) => {
    const props = { ...EventsPausedReminderEmail.PreviewProps, promo };
    return {
      name: `events paused reminder${promo ? " in promo" : ""}`,
      subject: eventsPausedReminderSubject(props),
      element: createElement(EventsPausedReminderEmail, props),
    };
  });

  const planGrace = (["started", "reminder", "ended"] as const).flatMap((kind) =>
    (["lapsed", "over_plan", "team"] as const).flatMap((reason) =>
      [undefined, "https://ishortn.ink/dashboard/settings/billing/update-payment"].map(
        (updatePaymentUrl) => {
          const props: PlanGraceEmailProps = {
            ...PlanGraceEmail.PreviewProps,
            kind,
            reason,
            teamName: "Acme",
            updatePaymentUrl,
          };
          return {
            name: `plan grace ${kind} ${reason}${updatePaymentUrl ? " payment failed" : ""}`,
            subject: planGraceSubject(props),
            element: createElement(PlanGraceEmail, props),
          };
        },
      ),
    ),
  );

  const upgradeNudge = Object.values(UPGRADE_NUDGE_PREVIEWS).map(
    (props: UpgradeNudgeEmailProps) => ({
      name: `upgrade nudge ${props.angle.reason}`,
      subject: upgradeNudgeSubject(props.angle),
      element: createElement(UpgradeNudgeEmail, props),
    }),
  );

  for (const email of [
    ...eventUsage,
    ...promoPaused,
    ...pausedReminder,
    ...planGrace,
    ...upgradeNudge,
  ]) {
    test(`${email.name}: no exclamation marks, em dashes or old wording`, async () => {
      // The plain-text part carries the preview text and the body.
      const { text } = await renderEmail(email.element, "ama@example.com");
      for (const copy of [email.subject, text]) {
        expect(copy).not.toContain("!");
        expect(copy).not.toContain("\u2014");
        expect(copy.toLowerCase()).not.toContain("analytics events");
        expect(copy.toLowerCase()).not.toMatch(/\bvisits?\b/);
        expect(copy).not.toContain("Heads up");
        expect(copy).not.toContain("Thanks for using iShortn");
      }
    });
  }
});
