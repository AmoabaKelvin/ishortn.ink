import {
  IconBrandInstagram,
  IconBuildingChurch,
  IconBuildingStore,
  IconBulbFilled,
  IconCalendarEvent,
  IconChartBar,
  IconCreditCardFilled,
  IconId,
  IconLayoutGridFilled,
  IconQrcode,
  IconRefresh,
  IconScale,
  IconScan,
  IconStarFilled,
  IconToolsKitchen2,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import {
  canRemoveBioBranding,
  canUseBioCustomDomain,
  canUseBioCustomThemes,
  PLAN_CAPS,
} from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { livePostLinks } from "@/lib/seo/related-links";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createWebApplicationSchema,
} from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { Faq } from "../../_components/faq";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import { RelatedReading } from "../../_components/related-reading";
import {
  bodyClass,
  ButtonLink,
  cardClass,
  Eyebrow,
  h1Class,
  leadClass,
  Section,
  SectionHeading,
  StepChip,
} from "../../_components/site-primitives";
import { IconCardGrid } from "../../whatsapp-link-generator/icon-card-grid";
import { QrTypeLinks } from "../qr-type-links";
import { MultiLinkBuilder } from "./multi-link-builder";
import { MultiLinkCta } from "./multi-link-cta";

import type { IconCard } from "../../whatsapp-link-generator/icon-card-grid";
import type { Plan } from "@/lib/billing/plans";
import type { Metadata } from "next";

const PATH = "/qr-code-generator/multiple-links";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");
const price = (plan: Plan) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;
const yesNo = (allowed: boolean) => (allowed ? "Yes" : "No");

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const freeLinkButtons = count(free.bioLinkBlocksPerPageLimit);
const freeQrCodes = count(FREE_QR_CODE_LIMIT);
const proDomains = count(pro.domainLimit);

const description = `Put several links behind one QR code with iShortn. The free plan gives you a page with ${freeLinkButtons} link buttons and unlimited social icons, plus the QR code that opens it. Edit the links after printing, see clicks per button, no expiry.`;

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "QR Code for Multiple Links: One Code, a Page of Links",
  description,
  keywords: [
    "qr code for multiple links",
    "qr code generator for multiple links",
    "qr code generator for multiple links free",
    "multi url qr code",
    "one qr code multiple links",
    "qr code with two links",
    "multi link qr code",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: "QR Code for Multiple Links | iShortn",
    description,
    type: "website",
    url: PATH,
  },
};

const steps = [
  "Add a title and your links above, with a short label for each button.",
  "Create a free account, or sign in. Your page is created with the links already on it, at ishortn.ink/p/your-name.",
  "Add social icons, a short bio or a heading if you like, pick a theme and publish.",
  "Download the page's QR code from the editor and print it. Each tap on a button is counted, so you can see which link people actually want.",
];

const inlineLinkClass =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const reasons: IconCard[] = [
  {
    title: "One thing to scan",
    body: "Two or three codes side by side confuse people, and they often scan the wrong one. One code and a page of clear buttons doesn't have that problem.",
    icon: <IconScan aria-hidden="true" />,
  },
  {
    title: "Change links after printing",
    body: "The code opens your page, and the page can change. Swap the menu link for a seasonal one or add a booking link, and every printed code shows the new version.",
    icon: <IconRefresh aria-hidden="true" />,
  },
  {
    title: "See what gets tapped",
    body: "Every button is a tracked short link, with clicks by day, country and device. Page views are counted too.",
    icon: <IconChartBar aria-hidden="true" />,
  },
  {
    title: "The same page in your bio",
    body: "Put the page link in your Instagram or TikTok bio as well, so the code on your counter and your profile lead to the same place.",
    icon: <IconBrandInstagram aria-hidden="true" />,
  },
];

const ideas: IconCard[] = [
  {
    title: "Restaurants and cafés",
    body: (
      <>
        Menu, online ordering, booking and a Google review link on one table card. See{" "}
        <Link href="/solutions/restaurants" className={inlineLinkClass}>
          QR codes for restaurants
        </Link>
        .
      </>
    ),
    icon: <IconToolsKitchen2 aria-hidden="true" />,
  },
  {
    title: "Shops and market stalls",
    body: (
      <>
        Your Instagram, online shop, opening hours and a{" "}
        <Link href="/blog/qr-code-for-google-reviews" className={inlineLinkClass}>
          review link
        </Link>
        .
      </>
    ),
    icon: <IconBuildingStore aria-hidden="true" />,
  },
  {
    title: "Business cards",
    body: (
      <>
        Your website, LinkedIn, portfolio and a booking link, all from one code. See{" "}
        <Link href="/blog/qr-code-on-business-cards" className={inlineLinkClass}>
          QR codes on business cards
        </Link>
        .
      </>
    ),
    icon: <IconId aria-hidden="true" />,
  },
  {
    title: "Events and flyers",
    body: (
      <>
        Tickets, the schedule, the venue map and a sign-up form. See{" "}
        <Link href="/blog/qr-code-for-flyers" className={inlineLinkClass}>
          QR codes for flyers
        </Link>
        .
      </>
    ),
    icon: <IconCalendarEvent aria-hidden="true" />,
  },
  {
    title: "Churches and nonprofits",
    body: (
      <>
        Giving, events, the newsletter and service times on the bulletin code. See{" "}
        <Link href="/solutions/churches-and-nonprofits" className={inlineLinkClass}>
          churches and nonprofits
        </Link>
        .
      </>
    ),
    icon: <IconBuildingChurch aria-hidden="true" />,
  },
];

const perPlan = <T,>(value: (plan: Plan) => T): [T, T, T] => [
  value("free"),
  value("pro"),
  value("ultra"),
];

const planRows: { label: string; values: [string, string, string] }[] = [
  { label: "Price", values: perPlan(price) },
  { label: "Bio pages", values: perPlan((plan) => count(PLAN_CAPS[plan].bioPageLimit)) },
  {
    label: "Link buttons per page",
    values: perPlan((plan) => count(PLAN_CAPS[plan].bioLinkBlocksPerPageLimit)),
  },
  {
    label: "Social icons, text, headings, email button",
    values: ["Unlimited", "Unlimited", "Unlimited"],
  },
  { label: "Clicks counted on every button", values: ["Yes", "Yes", "Yes"] },
  {
    label: 'Remove "Made with iShortn"',
    values: perPlan((plan) => yesNo(canRemoveBioBranding(plan))),
  },
  { label: "Custom themes", values: perPlan((plan) => yesNo(canUseBioCustomThemes(plan))) },
  {
    label: "Page on your own domain",
    values: perPlan((plan) => yesNo(canUseBioCustomDomain(plan))),
  },
  {
    label: "Styled dynamic QR codes (logo, colours, SVG)",
    values: [freeQrCodes, count(pro.qrCodeLimit), count(PLAN_CAPS.ultra.qrCodeLimit)],
  },
];

const faqs = [
  {
    q: "Can one QR code have multiple links?",
    a: "A QR code holds one address, so it opens one page. To offer several links, point the code at a page that lists them. Build one above for free.",
  },
  {
    q: "Is it free?",
    a: `Yes. The free plan includes one page with up to ${freeLinkButtons} link buttons, plus unlimited social icons, text and headings, and the page's QR code. No credit card.`,
  },
  {
    q: "Do I need an account?",
    a: "Yes, a free one, with no credit card. The page lives in your account, which is what lets you change the links after the code is printed. If you only need one link and never want to change it, the free website QR code generator needs no account.",
    body: (
      <>
        Yes, a free one, with no credit card. The page lives in your account, which is what lets you
        change the links after the code is printed. If you only need one link and never want to
        change it, the free{" "}
        <Link href="/qr-code-generator" className={inlineLinkClass}>
          website QR code generator
        </Link>{" "}
        needs no account.
      </>
    ),
  },
  {
    q: "Does the QR code expire?",
    a: "No. The code holds your page's address, and free pages and codes have no expiry date. It keeps working for as long as the page is published.",
  },
  {
    q: "Can I change the links after I print the code?",
    a: "Yes. Edit the page in your dashboard and the printed code shows the new links straight away, because the code only holds the page's address.",
  },
  {
    q: "Can I see which link people tap?",
    a: "Yes. Each button is a tracked short link, so you see clicks per button by day, country and device. Page views are counted too.",
  },
  {
    q: "Can I add my logo to the QR code?",
    a: `Yes. From the page's QR button, choose Make a styled QR code. It opens the QR code editor with your page's address filled in, where you can add a logo and colours and download an SVG. The free plan includes ${freeQrCodes} of these dynamic codes.`,
  },
  {
    q: "Can I use my own domain?",
    a: `On Pro and Ultra the page can live at the root of your own domain, like yourbrand.com, and the QR code can use it too. Pro includes ${proDomains} custom domains.`,
  },
  {
    q: "What's the difference between this and a link in bio page?",
    a: "They're the same page. Put its link in your Instagram or TikTok bio and its QR code on paper, and both lead to the same list of links. See link in bio for creators.",
    body: (
      <>
        They&apos;re the same page. Put its link in your Instagram or TikTok bio and its QR code on
        paper, and both lead to the same list of links. See{" "}
        <Link href="/solutions/creators" className={inlineLinkClass}>
          link in bio for creators
        </Link>
        .
      </>
    ),
  },
];

export default function MultipleLinksQrCodePage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Generator", url: "https://ishortn.ink/qr-code-generator" },
          { name: "QR Code for Multiple Links", url: `https://ishortn.ink${PATH}` },
        ])}
      />
      <JsonLd data={createFaqSchema(faqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "QR Code for Multiple Links",
          url: `https://ishortn.ink${PATH}`,
          description,
        })}
      />
      <Header />

      {/* Hero + builder */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconQrcode aria-hidden="true" />}>QR code for multiple links</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>One QR code for all your links</h1>
          <p className={cn(leadClass, "mt-5 max-w-[60ch]")}>
            A QR code can only open one address, so to put several links behind one code you point
            it at a page that lists them. With iShortn that page is free: up to {freeLinkButtons}{" "}
            link buttons plus unlimited social icons, text and headings, and a QR code you can
            download as PNG or SVG. It takes a free account. Change the links whenever you like, the
            printed code keeps working, and every tap on a button is counted.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <MultiLinkBuilder />
          <QrTypeLinks current={PATH} />
        </div>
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

      {/* Why one page */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconStarFilled aria-hidden="true" />}>Why</Eyebrow>}
          title="Why one page beats several codes"
        />
        <IconCardGrid items={reasons} />
      </Section>

      {/* Ideas */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconLayoutGridFilled aria-hidden="true" />}>Ideas</Eyebrow>}
          title="Ideas for a multi-link code"
        />
        <IconCardGrid items={ideas} />
      </Section>

      {/* Plans */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconCreditCardFilled aria-hidden="true" />}>Plans</Eyebrow>}
          title="What the free page includes"
          subtitle="Start free and upgrade only when you need more."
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
            On Pro, link buttons use your monthly link allowance. On Free they don&apos;t.
          </p>
          <div className="mt-6">
            <ButtonLink variant="soft" href="/pricing">
              Compare plans
            </ButtonLink>
          </div>
        </div>
      </Section>

      {/* Static alternative */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconScale aria-hidden="true" />}>Static codes</Eyebrow>}
          title="Is a static multi-link QR code an option?"
        />
        <p className={cn(leadClass, "mx-auto mt-8 max-w-[60ch] text-center")}>
          Some generators pack a list of links into the code itself and show them after the scan.
          Every change means a new code and a reprint, and you can&apos;t see which link people
          pick. A page behind the code avoids both problems. The trade-off is that the page lives on
          a service. iShortn&apos;s free pages and codes have no expiry date, and if you move a page
          to your own domain on Pro, the address is yours.
        </p>
      </Section>

      <Faq faqs={faqs} title="Quick answers" subtitle="About QR codes with more than one link." />

      <RelatedReading
        links={livePostLinks([
          "how-to-add-multiple-links-to-instagram-bio",
          "qr-code-for-restaurant-menu",
          "qr-code-for-google-reviews",
        ])}
      />

      <MultiLinkCta />
      <Footer />
    </main>
  );
}
