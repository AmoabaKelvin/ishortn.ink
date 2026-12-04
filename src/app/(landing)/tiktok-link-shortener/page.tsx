import {
  IconAppsFilled,
  IconBrandTiktokFilled,
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconInfoCircleFilled,
  IconMapPinFilled,
  IconShieldCheckFilled,
  IconUserFilled,
  IconVideoFilled,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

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
import { TiktokLinkShortenerForm } from "./tiktok-link-shortener-form";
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
  "Short links for your TikTok bio and the TikToks you share. See clicks by country, device and app, and change where a link goes without editing your profile.";

// TikTok's "Account types on TikTok" help page: the source for who gets a website link.
const TIKTOK_ACCOUNT_TYPES_URL =
  "https://support.tiktok.com/en/using-tiktok/growing-your-audience/switching-to-a-creator-or-business-account";

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free TikTok Link Shortener for Your Bio and Videos",
  description,
  keywords: [
    "tiktok link shortener",
    "tiktok url shortener",
    "link shortener for tiktok bio",
    "tiktok profile link shortener",
    "tiktok video link shortener",
    "short links for tiktok",
  ],
  alternates: { canonical: "/tiktok-link-shortener" },
  openGraph: {
    title: "Free TikTok Link Shortener for Your Bio and Videos | iShortn",
    description,
    type: "website",
    url: "/tiktok-link-shortener",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const linkRules: { place: string; clickable: string; todo: string }[] = [
  {
    place: "Profile website link",
    clickable:
      "Yes, one. You need at least 1,000 followers on a general account, or a Verified Business Account.",
    todo: "Put one short link there and change the page behind it as often as you like.",
  },
  {
    place: "Video captions",
    clickable: "No",
    todo: 'Say "link in bio". A short, readable ending like isht.app/new-drop can also go on screen or be said out loud.',
  },
  { place: "Comments", clickable: "No", todo: "Point people to your bio." },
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
    body: "TikTok opens links in its own built-in browser, which often sends no referrer. iShortn recognises that browser and credits the click to TikTok, so it doesn't end up in Direct.",
    icon: <IconAppsFilled aria-hidden="true" />,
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
  "Paste the page you want people to visit and tap Shorten for TikTok.",
  "Create a free account, or sign in. Your first link is made as soon as your account is ready. After that, the link editor opens with your page filled in.",
  "Pick a readable ending if you like, such as isht.app/new-drop. On the Free plan, endings are at least 6 characters.",
  "In TikTok, open Edit profile and add it under Links as your website.",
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
  // Custom social previews are Pro and up (updateLink in link.service.ts).
  { label: "Custom preview card in DMs and chats", values: ["No", "Yes", "Yes"] },
];

const tiktokFaqs = [
  {
    q: "How many followers do you need to put a link in your TikTok bio?",
    a: "1,000 on a general account. A Verified Business Account can add a website link at any follower count. That's how TikTok's account-types help page puts it, checked 4 December 2026.",
  },
  {
    q: "Can you put a clickable link in a TikTok caption or comment?",
    a: "No. TikTok shows web addresses in captions and comments as plain text. The only clickable website link on a profile is the one in your bio.",
  },
  {
    q: "Can I use a short link in my TikTok bio?",
    a: "Yes. The website field takes any web address, including a short link. It's a good fit, because TikTok gives you one link and a short link lets you change where it goes without editing your profile.",
  },
  {
    q: "Why use iShortn if TikTok already makes short links?",
    a: "TikTok's short links point to TikTok videos and don't show you click counts. An iShortn link can point anywhere, counts every click by country, device and app, and can be changed later.",
  },
  {
    q: "Can I add more than one link to my TikTok bio?",
    a: `TikTok gives you one website link. Point it at a link-in-bio page that holds the rest. iShortn's Free plan includes one bio page with ${freeBioLinkBlocks} link blocks.`,
  },
  {
    q: "Is it free?",
    a: `Yes. The Free plan includes ${freeLinks} new short links and ${freeClicks} tracked clicks a month, with no credit card. Pro adds ${count(pro.linksLimit)} links, ${count(pro.eventsLimit)} tracked clicks, custom domains and a year of detailed history.`,
  },
  {
    q: "Can I change where my bio link goes without editing my profile?",
    a: "Yes, on every plan. Change the destination in the dashboard and the link in your bio sends people to the new page straight away.",
  },
];

export default function TiktokLinkShortenerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "TikTok Link Shortener", url: "https://ishortn.ink/tiktok-link-shortener" },
        ])}
      />
      <JsonLd data={createFaqSchema(tiktokFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn TikTok Link Shortener",
          url: "https://ishortn.ink/tiktok-link-shortener",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconBrandTiktokFilled aria-hidden="true" />}>Free for TikTok</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>TikTok link shortener</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            TikTok gives your profile one website link. Make it a short link and you can see every
            tap, by country, device and app, and change where it goes without editing your profile.
            The Free plan covers {freeLinks} new links and {freeClicks} tracked clicks a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <TiktokLinkShortenerForm />
        </div>
      </Section>

      {/* Where links work on TikTok */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconInfoCircleFilled aria-hidden="true" />}>TikTok rules</Eyebrow>
          }
          title="Can you put a link on TikTok?"
          subtitle="Only in one place: the website field on your profile. And not every account has it."
        />
        <div className="mx-auto mt-14 max-w-4xl">
          <div className={cn(cardClass, "overflow-x-auto")}>
            <table className="w-full min-w-[36rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Place
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Clickable link?
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    What to do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {linkRules.map((row) => (
                  <tr key={row.place} className="align-top">
                    <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                      {row.place}
                    </th>
                    <td className="px-5 py-4 sm:px-6">{row.clickable}</td>
                    <td className="px-5 py-4 sm:px-6">{row.todo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-pretty text-sm text-neutral-500">
            From TikTok&apos;s{" "}
            <a href={TIKTOK_ACCOUNT_TYPES_URL} rel="noopener noreferrer" className={inlineLink}>
              &ldquo;Account types on TikTok&rdquo;
            </a>{" "}
            help page: general accounts need at least 1,000 followers to post a website link on
            their profile, and Verified Business Accounts can post one at any size. Checked 4
            December 2026.
          </p>
        </div>
      </Section>

      {/* No website link yet */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Under 1,000 followers</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Until the website field appears, you have no clickable website link on your profile,
              and captions never turn addresses into links. A short, readable link still helps. Put
              it on screen at the end of a video, or say it out loud, so people can type it into a
              browser. Make it now and the same link goes into your bio the day the field shows up,
              with the click history from your videos already in it.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Running a business account</h2>
            <p className={cn(bodyClass, "mt-3")}>
              TikTok shows the website link on Business Accounts once the business is verified.
              TikTok says verification can take up to 5 business days and confirms it in the app and
              by email. TikTok&apos;s help page names verified Business Accounts, so switching the
              account type alone may not add the field.
            </p>
          </div>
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
      </Section>

      {/* Sharing videos */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconVideoFilled aria-hidden="true" />}>Videos</Eyebrow>}
          title="Sharing a TikTok outside the app"
        />
        <div className="mx-auto mt-10 max-w-[60ch] space-y-4">
          <p className={bodyClass}>
            TikTok&apos;s Share button already gives you a short tiktok.com link. What it can&apos;t
            tell you is how many people opened it from your newsletter, a WhatsApp group or a flyer.
            It also always points to the same video.
          </p>
          <p className={bodyClass}>
            Paste the full video address into the form above and share the iShortn link instead.
            You&apos;ll see the clicks, you can point it at a newer video later, and you can turn it
            into a{" "}
            <Link href="/qr-code-tracker" className={inlineLink}>
              QR code
            </Link>{" "}
            for print. Want to know where someone else&apos;s TikTok short link goes before you open
            it? Paste it into the free{" "}
            <Link href="/url-expander" className={inlineLink}>
              URL expander
            </Link>
            .
          </p>
        </div>
      </Section>

      {/* One link, several places */}
      <Section>
        <div className={cn(cardClass, "mx-auto max-w-3xl p-6 sm:p-8")}>
          <h2 className={h3Class}>Need more than one link in your bio?</h2>
          <p className={cn(bodyClass, "mt-3")}>
            TikTok allows one website link. Point it at an iShortn bio page and that one link opens
            a page with your shop, your YouTube channel, your newsletter and anything else, each one
            tracked. A bio page can also embed a TikTok video. On the Free plan you get{" "}
            {count(free.bioPageLimit)} bio page with {freeBioLinkBlocks} link blocks. Pro gives{" "}
            {count(pro.bioPageLimit)} pages with as many links as you need, removes the &ldquo;Made
            with iShortn&rdquo; badge and lets the page run on your own domain. Already on Linktree?
            Import your page in one step.
          </p>
          <div className="mt-6">
            <ButtonLink variant="soft" href="/solutions/creators">
              See link in bio for creators
            </ButtonLink>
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
            Play from the one link in your bio, with up to {count(pro.geoRulesLimit)} device or
            country rules per link.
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

      <Faq faqs={tiktokFaqs} title="Quick answers" subtitle="About short links on TikTok." />

      <RelatedReading
        links={livePostLinks([
          "short-links-social-media-marketing",
          "linktree-alternatives",
          "how-to-track-link-clicks",
        ])}
      />

      <CTA
        title="Put a tracked link in your TikTok bio"
        body={`Make a short link, add it to your profile, and see every tap by country, device and app. ${freeLinks} links and ${freeClicks} tracked clicks a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
