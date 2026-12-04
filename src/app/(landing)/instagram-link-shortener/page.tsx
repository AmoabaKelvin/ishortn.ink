import {
  IconBrandInstagramFilled,
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconInfoCircleFilled,
  IconMapPinFilled,
  IconShieldCheckFilled,
  IconSparklesFilled,
  IconUserFilled,
} from "@tabler/icons-react";

import { JsonLd } from "@/components/seo/json-ld";
import { PLAN_CAPS } from "@/lib/billing/plans";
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
import { InstagramLinkShortenerForm } from "./instagram-link-shortener-form";
import { CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const ultra = PLAN_CAPS.ultra;
const freeLinks = count(free.linksLimit);
const freeClicks = count(free.eventsLimit);
const freeBioLinkBlocks = count(free.bioLinkBlocksPerPageLimit);

const description =
  "Short links for your Instagram bio, Story stickers and DMs. See clicks by country, device and app, and change where a link goes without editing your profile.";

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Instagram Link Shortener for Bio and Stories",
  description,
  keywords: [
    "instagram link shortener",
    "url shortener for instagram",
    "link shortener for instagram bio",
    "instagram url shortener",
    "short link for instagram",
    "shorten link for instagram story",
    "instagram short url",
  ],
  alternates: { canonical: "/instagram-link-shortener" },
  openGraph: {
    title: "Free Instagram Link Shortener for Bio and Stories | iShortn",
    description,
    type: "website",
    url: "/instagram-link-shortener",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const placements: { place: string; clickable: string; action: string }[] = [
  {
    place: "Profile (Edit profile → Links)",
    clickable: "Yes, up to 5",
    action: "Use a separate short link for each one, so you can see which one gets tapped.",
  },
  {
    place: "Story link sticker",
    clickable: "Yes",
    action: "Give each Story its own short link and compare them afterwards.",
  },
  {
    place: "Direct messages",
    clickable: "Yes",
    action:
      "Send the short link. On Pro you can set the title, description and image of the preview card.",
  },
  {
    place: "Post and Reel captions",
    clickable: "Not for most accounts",
    action:
      'Write "link in bio". If you add the short link to the caption anyway, keep the ending readable so people can type it.',
  },
  { place: "Comments", clickable: "No", action: "Point people to your bio." },
];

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
    body: "Phone, tablet or desktop, plus the operating system and browser.",
    icon: <IconDeviceMobileFilled aria-hidden="true" />,
  },
  {
    title: "Which app",
    body: "Instagram opens links in its own built-in browser, which often sends no referrer. iShortn recognises that browser and credits the click to Instagram, so it doesn't end up in Direct.",
    icon: <IconBrandInstagramFilled aria-hidden="true" />,
  },
  {
    title: "Human clicks",
    body: "Your stats lead with clicks from browsers and apps. Requests from scripts and headless browsers count in All clicks, not in Human clicks.",
    icon: <IconShieldCheckFilled aria-hidden="true" />,
  },
  {
    title: "Unique visitors",
    body: "Total clicks and unique visitors side by side. Unique visitors are counted from a one-way hash of the IP address, and the address itself isn't stored.",
    icon: <IconUserFilled aria-hidden="true" />,
  },
];

const steps = [
  "Paste the page you want people to visit and tap Shorten for Instagram.",
  "Create a free account, or sign in. Your first link is made as soon as your account is ready. After that, the link editor opens with your page filled in.",
  "Pick a readable ending if you like, such as isht.app/summer-drop. On the Free plan, endings are at least 6 characters.",
  "In Instagram, open Edit profile, then Links, then Add external link, and paste it. For a Story, add the Link sticker and paste it there.",
];

const price = (plan: keyof typeof PLAN_PRICES_USD) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;
const dateRange = (days: number | undefined) =>
  days === undefined ? "All ranges" : `Last ${days} days`;
const optionalCount = (value: number | undefined, none: string) =>
  value === 0 ? none : count(value);

const planRows: { label: string; values: [string, string, string] }[] = [
  { label: "Price", values: [price("free"), price("pro"), price("ultra")] },
  {
    label: "New short links per month",
    values: [freeLinks, count(pro.linksLimit), count(ultra.linksLimit)],
  },
  {
    label: "Tracked clicks per month",
    values: [freeClicks, count(pro.eventsLimit), count(ultra.eventsLimit)],
  },
  {
    label: "Date range in the dashboard",
    values: [
      dateRange(free.analyticsRangeLimitDays),
      dateRange(pro.analyticsRangeLimitDays),
      dateRange(ultra.analyticsRangeLimitDays),
    ],
  },
  {
    label: "Bio pages",
    values: [count(free.bioPageLimit), count(pro.bioPageLimit), count(ultra.bioPageLimit)],
  },
  {
    label: "Link blocks per bio page",
    values: [
      freeBioLinkBlocks,
      count(pro.bioLinkBlocksPerPageLimit),
      count(ultra.bioLinkBlocksPerPageLimit),
    ],
  },
  {
    label: "Custom domains",
    values: [
      optionalCount(free.domainLimit, "None"),
      optionalCount(pro.domainLimit, "None"),
      optionalCount(ultra.domainLimit, "None"),
    ],
  },
  { label: "Custom preview card in DMs and chats", values: ["No", "Yes", "Yes"] },
];

const instagramFaqs = [
  {
    q: "Can I use a short link in my Instagram bio?",
    a: "Yes. The Links field on your profile takes any web address, including a short link, and you can add up to 5. Each one can be its own short link with its own click count.",
  },
  {
    q: "Does Instagram block shortened links?",
    a: "Instagram doesn't publish a ban on link shorteners. It can restrict any link it thinks is spam or harmful, and shared shortener domains get flagged more often because spammers use them too. Every new iShortn link goes through a safety check against phishing pages before it's created. On Pro you can put links on your own domain, which nobody else's links use.",
  },
  {
    q: "Can I put a clickable link in an Instagram caption?",
    a: 'Not on most accounts. Instagram shows a web address in a post or Reel caption as plain text. Put the link in your bio, a Story link sticker or a DM, and say "link in bio" in the caption.',
  },
  {
    q: "Can I track clicks from Instagram Stories?",
    a: "Yes. Put a different short link in each Story's Link sticker. Each link has its own click count, so you can see which Story sent the most people.",
  },
  {
    q: "Why don't my clicks match Instagram Insights?",
    a: "They count at different points. Instagram counts taps inside the app. iShortn counts visits that reach the short link and leaves out known bots. The two numbers should be close, but they won't be identical.",
  },
  {
    q: "Is it free?",
    a: `Yes. The Free plan includes ${freeLinks} new short links and ${freeClicks} tracked clicks a month, with no credit card. Pro adds ${count(pro.linksLimit)} links, ${count(pro.eventsLimit)} tracked clicks, custom domains and a year of detailed history.`,
  },
  {
    q: "Can I change where the link goes after I post it?",
    a: "Yes, on every plan. Edit the destination in the dashboard. The short link in your bio stays the same, and its click history carries on.",
  },
];

export default function InstagramLinkShortenerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          {
            name: "Instagram Link Shortener",
            url: "https://ishortn.ink/instagram-link-shortener",
          },
        ])}
      />
      <JsonLd data={createFaqSchema(instagramFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn Instagram Link Shortener",
          url: "https://ishortn.ink/instagram-link-shortener",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>Free for Instagram</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Instagram link shortener</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste a link and put the short version in your bio, a Story link sticker or a DM. Every
            tap shows up in your dashboard with the country, the device and the app it came from.
            You can point the link at a new page without touching your profile. The Free plan covers{" "}
            {freeLinks} new links and {freeClicks} tracked clicks a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <InstagramLinkShortenerForm />
        </div>
      </Section>

      {/* Where links work */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconInfoCircleFilled aria-hidden="true" />}>Instagram rules</Eyebrow>
          }
          title="Where a link is clickable on Instagram"
          subtitle="Instagram only turns a web address into a link in a few places. Put your short link there."
        />
        <div className="mx-auto mt-14 max-w-4xl">
          <div className={cn(cardClass, "overflow-x-auto")}>
            <table className="w-full min-w-[36rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  {["Place", "Clickable link?", "What to do"].map((column) => (
                    <th key={column} scope="col" className="px-5 py-4 font-medium sm:px-6">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {placements.map((row) => (
                  <tr key={row.place}>
                    <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                      {row.place}
                    </th>
                    <td className="px-5 py-4 sm:px-6">{row.clickable}</td>
                    <td className="px-5 py-4 sm:px-6">{row.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-neutral-500">
            <a
              href="https://help.instagram.com/362497417173378"
              target="_blank"
              rel="noopener noreferrer"
              className={inlineLink}
            >
              Instagram&apos;s Help Center
            </a>{" "}
            says you can add up to five websites to your profile. Checked 4 December 2026.
          </p>
        </div>
      </Section>

      {/* Recorded fields */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconEyeFilled aria-hidden="true" />}>Analytics</Eyebrow>}
          title="What you see for each tap"
          subtitle="iShortn counts the click when someone opens your short link, then sends them on to your page. You don't add anything to your website."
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
          Already have links in your bio? Swap each one for a short link that points to the same
          page. Clicks are counted from the moment the new link goes up.
        </p>
      </Section>

      {/* Five links or a bio page */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Up to 5 links: shorten each one</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Instagram already gives you 5 links. If that&apos;s enough, you don&apos;t need a
              link-in-bio page. Shorten each link and paste the short versions into Links.
              You&apos;ll see which one people tap. You can also send &quot;Shop&quot; to a new page
              on Friday without editing your profile, because the short link stays the same and only
              the page behind it changes.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>More than 5: use a bio page</h2>
            <p className={cn(bodyClass, "mt-3")}>
              An iShortn bio page puts your links, social icons and embeds on one page at
              ishortn.ink/p/yourname, and every link on it is tracked. You can import an existing
              Linktree page in one step. On the Free plan a bio page holds {freeBioLinkBlocks} link
              blocks, fewer than Instagram&apos;s own 5. It starts to pay off on Pro, where the page
              holds as many links as you need, drops the &quot;Made with iShortn&quot; badge and can
              run on your own domain.
            </p>
            <div className="mt-6">
              <ButtonLink variant="soft" href="/solutions/creators">
                See link in bio for creators
              </ButtonLink>
            </div>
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
            Past your monthly allowance, links keep working. New clicks just aren&apos;t recorded
            until the allowance resets on the 1st.
          </p>
          <p className={cn(bodyClass, "mt-3")}>
            On Pro you can also send iPhone visitors to the App Store and Android visitors to Google
            Play from the same link, with up to {count(pro.geoRulesLimit)} device or country rules
            per link.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink variant="soft" href="/pricing">
              Compare plans
            </ButtonLink>
            <ButtonLink variant="soft" href="/link-tracker">
              Link tracker
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Faq faqs={instagramFaqs} title="Quick answers" subtitle="About short links on Instagram." />

      <RelatedReading
        links={livePostLinks([
          "how-to-add-multiple-links-to-instagram-bio",
          "short-links-social-media-marketing",
          "linktree-custom-domain",
        ])}
      />

      <CTA
        title="Make your Instagram link"
        body={`Shorten a link for your bio, a Story or a DM, and see every tap by country, device and app. ${freeLinks} links and ${freeClicks} tracked clicks a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
