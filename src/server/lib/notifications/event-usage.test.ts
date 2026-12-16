import { describe, expect, test } from "bun:test";

import { render } from "@react-email/components";
import { createElement } from "react";

import EventUsageAlertEmail, { eventUsageSubject } from "@/emails/event-usage-alert";
import { PLAN_CAPS, type Plan } from "@/lib/billing/plans";
import { ACTIVE_PROMO, type Promo } from "@/lib/billing/promo";
import { ALL_EMAIL_LINKS, emailLinkUrl } from "@/lib/email/links";

import {
  eventUsageDirectCheckout,
  eventUsagePromo,
  eventUsageUpgrade,
  onPaceToReachLimit,
} from "./event-usage";

// ACTIVE_PROMO's window is a placeholder while no campaign is scheduled; copy is checked against a
// real launch-week window.
const launchWeek = {
  ...ACTIVE_PROMO,
  startsAt: "2026-12-15T08:00:00Z",
  endsAt: "2026-12-17T07:59:59Z",
};

const renderAlert = async (
  plan: Plan,
  threshold: number,
  promo: Promo | null = null,
  directCheckout = false,
) => {
  const upgrade = eventUsageUpgrade(plan, threshold, directCheckout);
  if (!upgrade) throw new Error(`no upgrade for ${plan}`);
  const limit = PLAN_CAPS[plan].eventsLimit ?? 0;
  const html = await render(
    createElement(EventUsageAlertEmail, {
      ...EventUsageAlertEmail.PreviewProps,
      plan,
      threshold,
      limit,
      currentCount: Math.round((limit * threshold) / 100),
      upgrade,
      promo,
    }),
  );
  // The button is a tracked short link; check where it leads and how it is tagged.
  const link = ALL_EMAIL_LINKS.find((l) => html.includes(`href="${emailLinkUrl(l)}"`));
  if (!link) throw new Error("no tracked upgrade link");
  return { html, link, url: new URL(link.path, "https://ishortn.ink") };
};

describe("event usage alert email", () => {
  test("a Free user at the cap gets a tracked link to Pro", async () => {
    const { html, link, url } = await renderAlert("free", 100);
    expect(html).toContain("Track every click");
    expect(html).not.toContain("Compare plans");
    expect(url.pathname).toBe("/dashboard/pricing");
    expect(url.searchParams.get("highlight")).toBe("pro");
    expect(url.searchParams.get("source")).toBe("events_email_100");
    expect(link.utm).toEqual({
      utm_source: "email",
      utm_medium: "transactional",
      utm_campaign: "event_usage",
      utm_content: "pro_100",
    });
    expect(url.searchParams.has("plan")).toBe(false);
    expect(html).toContain("New clicks are still saved");
    expect(html).toContain(
      `${PLAN_CAPS.pro.eventsLimit?.toLocaleString()} tracked clicks a month. Upgrading shows the saved clicks and resumes tracking straight away.`,
    );
  });

  test("a Pro user is sent to Ultra", async () => {
    const { html, url } = await renderAlert("pro", 80);
    expect(html).toContain("Upgrade to Ultra");
    expect(url.searchParams.get("highlight")).toBe("ultra");
    expect(url.searchParams.get("source")).toBe("events_email_80");
    expect(html).toContain("Ultra has no monthly limit on tracked clicks.");
  });

  test("Ultra has no cap, so there is no upgrade to offer", () => {
    expect(eventUsageUpgrade("ultra", 100)).toBeNull();
  });

  test("no promo line outside a promo", async () => {
    const { html } = await renderAlert("free", 100);
    expect(html).not.toContain("Launch week");
  });

  test("a Free user inside the promo gets the offer", async () => {
    const { html, url } = await renderAlert("free", 90, launchWeek);
    expect(html).toContain(
      "Launch week: Pro is 20% off your first year until Wednesday 16 December.",
    );
    expect(url.searchParams.get("source")).toBe("events_email_90");
  });
});

describe("event usage alert checkout", () => {
  test("a Free new checkout opens the Pro monthly checkout at 90% and 100%", async () => {
    for (const threshold of [90, 100]) {
      const { link, url } = await renderAlert("free", threshold, null, true);
      expect(url.pathname).toBe("/dashboard/pricing");
      expect(url.searchParams.get("plan")).toBe("pro");
      expect(url.searchParams.get("interval")).toBe("monthly");
      expect(url.searchParams.get("source")).toBe(`events_email_${threshold}`);
      expect(url.searchParams.has("highlight")).toBe(false);
      expect(link.utm.utm_content).toBe(`pro_${threshold}_checkout`);
    }
  });

  test("the 80% email keeps the plan comparison", async () => {
    const { url } = await renderAlert("free", 80, null, true);
    expect(url.searchParams.get("highlight")).toBe("pro");
    expect(url.searchParams.get("source")).toBe("events_email_80");
    expect(url.searchParams.has("plan")).toBe(false);
  });

  test("the checkout emails quote the monthly Pro price in the button and body", async () => {
    const capped = await renderAlert("free", 100, null, true);
    expect(capped.html).toContain("Keep tracking every click: Pro, $8/month");
    expect(capped.html).toContain(
      "Pro includes 10,000 tracked clicks a month at $8/month. Upgrading shows the saved clicks and resumes tracking straight away.",
    );

    const near = await renderAlert("free", 90, null, true);
    expect(near.html).toContain("Upgrade to Pro, $8/month");
    expect(near.html).toContain("Pro includes 10,000 tracked clicks a month at $8/month.");
  });

  test("in a promo the quoted price is the discounted one, with the offer line", async () => {
    const { html } = await renderAlert("free", 100, ACTIVE_PROMO, true);
    expect(html).toContain("Keep tracking every click: Pro, $6.40/month");
    expect(html).toContain("at $6.40/month for 12 months. Upgrading shows the saved clicks");
    expect(html).toContain("Launch week: Pro is 20% off your first year");
  });

  test("the pricing-page emails don't quote a price", async () => {
    const { html } = await renderAlert("free", 100);
    expect(html).not.toContain("$8/month");
  });

  test("only Free, unrestricted accounts starting a new checkout go to the checkout", () => {
    expect(eventUsageDirectCheckout("free", "checkout", false)).toBe(true);
    expect(eventUsageDirectCheckout("free", "resume", false)).toBe(false);
    expect(eventUsageDirectCheckout("free", "checkout", true)).toBe(false);
    expect(eventUsageDirectCheckout("pro", "update", false)).toBe(false);
  });

  test("everyone else keeps the pricing link", () => {
    expect(eventUsageUpgrade("free", 100, false)?.checkout).toBe(false);
    expect(eventUsageUpgrade("free", 100, false)?.url).toBe("https://ishortn.ink/e-events-pro-100");
    // A Pro account is never a new checkout, but the Ultra link stays a comparison either way.
    expect(eventUsageUpgrade("pro", 100, true)?.url).toBe("https://ishortn.ink/e-events-ultra-100");
  });
});

describe("eventUsagePromo", () => {
  const inside = new Date("2026-12-01T00:00:00.500Z");

  test("only Free accounts starting a new checkout get the promo, only inside the window", () => {
    expect(eventUsagePromo("free", "checkout", inside)).toBe(ACTIVE_PROMO);
    expect(eventUsagePromo("free", "checkout", new Date("2026-11-30T23:00:00Z"))).toBeNull();
    expect(eventUsagePromo("free", "checkout", new Date("2026-12-15T09:00:00Z"))).toBeNull();
    expect(eventUsagePromo("free", "resume", inside)).toBeNull();
    expect(eventUsagePromo("pro", "update", inside)).toBeNull();
  });
});

describe("event usage alert copy", () => {
  test("the subject states the consequence", () => {
    const free = { resetDate: "December 1", limit: 1_000, plan: "free" as const };
    const pro = { resetDate: "December 1", limit: 10_000, plan: "pro" as const };
    expect(eventUsageSubject({ ...free, threshold: 100 })).toBe(
      "You've reached 1,000 visible clicks this month",
    );
    expect(eventUsageSubject({ ...pro, threshold: 100 })).toBe(
      "Click tracking is paused until December 1",
    );
    expect(eventUsageSubject({ ...free, threshold: 80 })).toBe(
      "You've used 80% of this month's tracked clicks",
    );
    expect(eventUsageSubject({ ...pro, threshold: 90 })).toBe(
      "You've used 90% of this month's tracked clicks",
    );
  });

  test("the Free 100% email says new clicks are saved for 30 days and shown on upgrade", async () => {
    const html = await render(
      createElement(EventUsageAlertEmail, EventUsageAlertEmail.PreviewProps),
    );
    expect(html).toContain(
      "Your links still work. New clicks are saved for 30 days and appear when you upgrade.",
    );
    expect(html).toMatch(/<h1[^>]*>You&#x27;ve reached 1,000 visible clicks this month<\/h1>/);
    expect(html).toContain("up to<!-- --> <!-- -->10,000<!-- --> more this month");
    expect(html).toContain("Upgrade within that time and they appear in your analytics.");
    expect(html).toContain("Upgrading shows the saved clicks and resumes tracking straight away.");
    expect(html).not.toContain("won&#x27;t show");
  });

  test("the Pro 100% email leads with links still working and clicks not shown", async () => {
    const html = await render(
      createElement(EventUsageAlertEmail, {
        ...EventUsageAlertEmail.PreviewProps,
        plan: "pro",
        limit: 10_000,
        currentCount: 10_000,
        upgrade: {
          plan: "ultra",
          label: "Upgrade to Ultra",
          url: "https://ishortn.ink/x",
          checkout: false,
        },
      }),
    );
    expect(html).toContain(
      "Your links still work. Clicks from now until December 1 won&#x27;t show in your analytics.",
    );
    expect(html).toMatch(/<h1[^>]*>Click tracking is paused until December 1<\/h1>/);
    expect(html).toContain("upgrading resumes tracking straight away.");
    expect(html).not.toContain("saved");
  });

  test("the 80% preview mentions the pace only when the projection supports it", async () => {
    const props = {
      ...EventUsageAlertEmail.PreviewProps,
      threshold: 80,
      currentCount: 800,
    };
    const onPace = await render(createElement(EventUsageAlertEmail, props));
    expect(onPace).toContain(
      "800 of 1,000. At this pace you&#x27;ll reach the limit before December 1.",
    );

    const offPace = await render(
      createElement(EventUsageAlertEmail, { ...props, onPaceToReachLimit: false }),
    );
    expect(offPace).toContain("800 of 1,000. Your count resets on December 1.");
    expect(offPace).not.toContain("At this pace");
  });
});

describe("onPaceToReachLimit", () => {
  const resetsAt = new Date(2026, 11, 1);

  test("800 clicks in the first 10 days of a 30-day month reach 1,000", () => {
    expect(onPaceToReachLimit(800, 1000, resetsAt, new Date(2026, 10, 11))).toBe(true);
  });

  test("800 clicks by day 28 stay under 1,000", () => {
    expect(onPaceToReachLimit(800, 1000, resetsAt, new Date(2026, 10, 29))).toBe(false);
  });

  test("no clicks or no elapsed time is never on pace", () => {
    expect(onPaceToReachLimit(0, 1000, resetsAt, new Date(2026, 10, 11))).toBe(false);
    expect(onPaceToReachLimit(800, 1000, resetsAt, new Date(2026, 10, 1))).toBe(false);
  });
});
