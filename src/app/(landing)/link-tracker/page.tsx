import {
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconLinkFilled,
  IconMapPinFilled,
  IconShieldCheckFilled,
  IconSparklesFilled,
  IconUserFilled,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { livePostLinks } from "@/lib/seo/related-links";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createWebApplicationSchema,
} from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { CTA } from "../_components/cta";
import { Faq } from "../_components/faq";
import { Footer } from "../_components/footer";
import { Header } from "../_components/header";
import { RelatedReading } from "../_components/related-reading";
import {
  bodyClass,
  ButtonLink,
  cardClass,
  Eyebrow,
  h1Class,
  h3Class,
  IconPlate,
  leadClass,
  Section,
  SectionHeading,
  StepChip,
} from "../_components/site-primitives";
import { LinkTrackerForm } from "./link-tracker-form";
import { CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const freeLinks = count(free.linksLimit);
const freeClicks = count(free.eventsLimit);

const description = `Turn any URL into a short link that counts every click by day, country, city, device and referrer. Free plan: ${freeLinks} links and ${freeClicks} tracked clicks a month, no card.`;

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Link Tracker: Track Clicks on Any Link",
  description,
  keywords: [
    "link tracker",
    "free link tracker",
    "link click tracker",
    "url tracker",
    "track link clicks",
    "click counter",
    "track clicks on a link",
  ],
  alternates: { canonical: "/link-tracker" },
  openGraph: {
    title: "Free Link Tracker: Track Clicks on Any Link | iShortn",
    description,
    type: "website",
    url: "/link-tracker",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const clickFields: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "When",
    body: "The date and time of each click, and a chart of clicks over time.",
    icon: <IconClockFilled aria-hidden="true" />,
  },
  {
    title: "Where",
    body: "Country and city, worked out from the visitor's IP address.",
    icon: <IconMapPinFilled aria-hidden="true" />,
  },
  {
    title: "Device",
    body: "Mobile, tablet or desktop, plus the operating system and browser.",
    icon: <IconDeviceMobileFilled aria-hidden="true" />,
  },
  {
    title: "Referrer",
    body: "The site or app the click came from, such as linkedin or twitter. Many apps, including WhatsApp and most email clients, send no referrer, so those clicks show as direct.",
    icon: <IconLinkFilled aria-hidden="true" />,
  },
  {
    title: "Unique visitors",
    body: "Total clicks and unique visitors, side by side. Unique visitors are counted from a one-way hash of the IP address, and the address itself isn't stored.",
    icon: <IconUserFilled aria-hidden="true" />,
  },
  {
    title: "Bots left out",
    body: "Known bots and crawlers aren't recorded, so the preview a chat app fetches when you paste the link doesn't count as a click.",
    icon: <IconShieldCheckFilled aria-hidden="true" />,
  },
];

const steps = [
  "Paste the page you want people to visit and click Track this link.",
  "Create a free account, or sign in. The link editor opens with your address already filled in.",
  "Pick a custom ending if you like, such as isht.app/spring-sale, and save.",
  "Share the short link in your post, email, ad or QR code. Clicks appear in the dashboard as they happen.",
];

const price = (plan: keyof typeof PLAN_PRICES_USD) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;
const dateRange = (days: number | undefined) =>
  days === undefined ? "All ranges" : `Last ${days} days`;
const optionalCount = (value: number | undefined, none: string) =>
  value === 0 ? none : count(value);

// Retention mirrors the cleanup job (analytics-cleanup.service.ts) and docs/analytics.mdx.
const planRows: { label: string; values: [string, string, string] }[] = [
  { label: "Price", values: [price("free"), price("pro"), price("ultra")] },
  {
    label: "New short links per month",
    values: [freeLinks, count(pro.linksLimit), count(PLAN_CAPS.ultra.linksLimit)],
  },
  {
    label: "Tracked clicks per month",
    values: [freeClicks, count(pro.eventsLimit), count(PLAN_CAPS.ultra.eventsLimit)],
  },
  {
    label: "Date range in the dashboard",
    values: [
      dateRange(free.analyticsRangeLimitDays),
      dateRange(pro.analyticsRangeLimitDays),
      dateRange(PLAN_CAPS.ultra.analyticsRangeLimitDays),
    ],
  },
  { label: "Detailed click data kept", values: ["30 days", "1 year", "Kept"] },
  {
    label: "Dynamic QR codes with scan tracking",
    values: [count(FREE_QR_CODE_LIMIT), "Unlimited", "Unlimited"],
  },
  {
    label: "Custom domains",
    values: [
      optionalCount(free.domainLimit, "None"),
      optionalCount(pro.domainLimit, "None"),
      optionalCount(PLAN_CAPS.ultra.domainLimit, "None"),
    ],
  },
  { label: "Export clicks as CSV", values: ["No", "Yes", "Yes"] },
  {
    label: "Scheduled email reports",
    values: [
      optionalCount(free.scheduledReportLimit, "No"),
      optionalCount(pro.scheduledReportLimit, "No"),
      optionalCount(PLAN_CAPS.ultra.scheduledReportLimit, "No"),
    ],
  },
];

const trackerFaqs = [
  {
    q: "Is the link tracker free?",
    a: `Yes. The Free plan includes ${freeLinks} new short links and ${freeClicks} tracked clicks a month, with no credit card. Pro adds ${count(pro.linksLimit)} links, ${count(pro.eventsLimit)} tracked clicks and a year of detailed history.`,
  },
  {
    q: `What happens when I go over ${freeClicks} clicks?`,
    a: `Your links keep working. Up to ${count(free.heldEventsLimit)} more clicks a month are still recorded but hidden from your analytics. They're kept for ${HELD_VISIT_RETENTION_DAYS} days, and upgrading to Pro or Ultra shows them. Your allowance resets on the 1st of the next month.`,
  },
  {
    q: "Can I change where the link goes after I share it?",
    a: "Yes, on every plan. Edit the destination in the dashboard and the same short link, and its click history, carry on.",
  },
  {
    q: "Can I track a link I already shared?",
    a: "Only from the moment you share an iShortn link instead. A tracker counts clicks that pass through it, so clicks on the original address can't be counted afterwards.",
  },
  {
    q: "Can I use a tracked link in Facebook or TikTok ads?",
    a: "Yes, if it goes straight to the page the ad describes. iShortn passes the click ID the ad platform adds (fbclid on Meta, ttclid on TikTok) and any other parameters on the link through to your page, so the platform's pixel can still attribute the visit. For Google Ads, put your landing page in the final URL, because Google's destination policy doesn't allow URL shorteners there.",
  },
  {
    q: "Does it work for QR codes?",
    a: `Yes. Make the short link into a dynamic QR code with the QR code tracker and each scan counts as a tracked click. The Free plan includes ${FREE_QR_CODE_LIMIT} dynamic QR codes.`,
    body: (
      <>
        Yes. Make the short link into a dynamic QR code with the{" "}
        <Link href="/qr-code-tracker" className={inlineLink}>
          QR code tracker
        </Link>{" "}
        and each scan counts as a tracked click. The Free plan includes {FREE_QR_CODE_LIMIT} dynamic
        QR codes.
      </>
    ),
  },
  {
    q: "Do my own clicks count?",
    a: "Yes. Every real browser visit counts, yours included. To test a link without adding a click, add ! to the end of it, like isht.app/spring-sale!, to see where it goes without being redirected.",
    body: (
      <>
        Yes. Every real browser visit counts, yours included. To test a link without adding a click,
        add <code className="font-mono text-neutral-900">!</code> to the end of it, like{" "}
        <code className="font-mono text-neutral-900">isht.app/spring-sale!</code>, to see where it
        goes without being redirected.
      </>
    ),
  },
];

export default function LinkTrackerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "Link Tracker", url: "https://ishortn.ink/link-tracker" },
        ])}
      />
      <JsonLd data={createFaqSchema(trackerFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn Link Tracker",
          url: "https://ishortn.ink/link-tracker",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>Free link tracker</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Track clicks on any link</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste a link and share the short version instead. Each click shows up in your dashboard
            with the time, country, device and the site it came from. The Free plan covers{" "}
            {freeLinks} new links and {freeClicks} tracked clicks a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <LinkTrackerForm />
        </div>
      </Section>

      {/* Recorded fields */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconEyeFilled aria-hidden="true" />}>Analytics</Eyebrow>}
          title="What you see for each click"
          subtitle="Tracking happens at the redirect. When someone opens your short link, iShortn records the visit and sends them on to your page in the same step. You don't install a script or touch your website."
        />
        <dl className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clickFields.map((item) => (
            <div key={item.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <IconPlate>{item.icon}</IconPlate>
              <dt className={cn(h3Class, "mt-6")}>{item.title}</dt>
              <dd className={cn(bodyClass, "mt-2 sm:text-sm")}>{item.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* How it works */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>Steps</Eyebrow>}
          title="How it works"
        />
        <ol className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <li key={step} className={cn(cardClass, "p-6 sm:p-8")}>
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <p className={cn(bodyClass, "mt-6 sm:text-sm")}>{step}</p>
            </li>
          ))}
        </ol>
        <p className={cn(bodyClass, "mx-auto mt-8 max-w-[60ch] text-center")}>
          A tracker can only count clicks that pass through it. If a link is already out there, the
          old copies won&apos;t show up here. Share the new short link from now on.
        </p>
      </Section>

      {/* Who clicked + Google Analytics */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Can I see who clicked my link?</h2>
            <p className={cn(bodyClass, "mt-3")}>
              No, and no honest link tracker can tell you that. A click carries a rough location, a
              device and sometimes a referring site. It doesn&apos;t carry a name or an email
              address. To see what one person did, give each person their own link, or tag the link
              with UTM parameters so your website&apos;s analytics can connect the visit to a
              campaign.
            </p>
            <p className={cn(bodyClass, "mt-3")}>
              Build a tagged link with the free{" "}
              <Link href="/utm-builder" className={inlineLink}>
                UTM builder
              </Link>
              .
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Link tracker or Google Analytics?</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Use both if you can. Google Analytics only sees visits that reach a website where
              it&apos;s installed, so it misses links that go to someone else&apos;s site, a PDF or
              a YouTube video. A link tracker counts the click wherever the link points, but it
              can&apos;t see what people do after they land. Tag the destination with UTM
              parameters, shorten the tagged address, and you get the click count here and the full
              visit in Google Analytics.
            </p>
          </div>
        </div>
      </Section>

      {/* Plans */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconCreditCardFilled aria-hidden="true" />}>Plans</Eyebrow>}
          title="What the Free plan includes"
          subtitle="Start free and upgrade only if you outgrow it."
        />
        <div className="mx-auto mt-14 max-w-4xl">
          <div className={cn(cardClass, "overflow-x-auto")}>
            <table className="w-full min-w-[36rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    <span className="sr-only">Feature</span>
                  </th>
                  {["Free", "Pro", "Ultra"].map((plan) => (
                    <th key={plan} scope="col" className="px-5 py-4 font-medium sm:px-6">
                      {plan}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {planRows.map((row) => (
                  <tr key={row.label}>
                    <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                      {row.label}
                    </th>
                    {row.values.map((value, i) => (
                      // oxlint-disable-next-line react/no-array-index-key -- fixed Free/Pro/Ultra columns
                      <td key={i} className="px-5 py-4 tabular-nums sm:px-6">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={cn(bodyClass, "mt-6")}>
            Past your monthly allowance, links keep redirecting. On Free, up to{" "}
            {count(free.heldEventsLimit)} more clicks a month are still recorded but hidden for{" "}
            {HELD_VISIT_RETENTION_DAYS} days, and they show up in your analytics when you upgrade.
            On Pro, new clicks aren&apos;t recorded until the allowance resets on the 1st. You get
            an email at 80%, 90% and 100%.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink variant="soft" href="/pricing">
              Compare plans
            </ButtonLink>
            <ButtonLink variant="soft" href="/qr-code-tracker">
              QR code tracker
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Faq
        faqs={trackerFaqs}
        title="Quick answers"
        subtitle="About tracking clicks with iShortn."
      />

      <RelatedReading
        links={livePostLinks([
          "how-to-track-link-clicks",
          "how-to-track-qr-code-scans",
          "utm-naming-convention",
          "url-shortener-for-ads",
        ])}
      />

      <CTA
        title="Start tracking your next link"
        body={`Make a short link, share it, and see who's clicking by country, device and source. ${freeLinks} links and ${freeClicks} tracked clicks a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
