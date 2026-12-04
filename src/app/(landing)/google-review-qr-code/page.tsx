import {
  IconBulbFilled,
  IconFileInvoiceFilled,
  IconMapPinFilled,
  IconMessageCircleFilled,
  IconScaleFilled,
  IconSparklesFilled,
  IconToolsKitchen2Filled,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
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
import { QrTypeLinks } from "../qr-code-generator/qr-type-links";
import { GoogleReviewQrGenerator } from "./google-review-qr-generator";
import { TrackScansLink } from "./track-scans-link";
import { CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");

const freeQrCodes = count(FREE_QR_CODE_LIMIT);
const freeScans = count(PLAN_CAPS.free.eventsLimit);
const freeAllowance = `${freeQrCodes} dynamic QR codes and ${freeScans} tracked scans a month`;

const description = `Paste your Google review link or Place ID. Get a QR code (PNG or SVG) and a printable counter sign, free and without an account. Count scans with a free iShortn account: ${freeQrCodes} dynamic QR codes, ${freeScans} tracked scans a month.`;

// One string, so the opening sentence answer engines quote is a single text node in the HTML.
const lead = `iShortn's free Google review QR code generator turns your review link or Place ID into a QR code and a printable counter sign. No account needed. To see how many customers scan it, make it a dynamic code on iShortn's Free plan: ${freeAllowance}, no card.`;

const PAGE_URL = "https://ishortn.ink/google-review-qr-code";
const HELP_URL = "https://support.google.com/business/answer/16816815";
const PLACE_ID_FINDER_URL =
  "https://developers.google.com/maps/documentation/places/web-service/place-id";

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Google Review QR Code and Link Generator (No Sign-Up)",
  description,
  keywords: [
    "google review qr code",
    "google review link",
    "google review link generator",
    "google review qr code generator",
    "qr code for google reviews",
    "google review qr code free",
  ],
  alternates: { canonical: "/google-review-qr-code" },
  openGraph: {
    title: "Free Google Review QR Code and Link Generator | iShortn",
    description,
    type: "website",
    url: "/google-review-qr-code",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const linkSteps = [
  "On a computer, open your Google Business Profile (search your business name on Google while signed in, or go to business.google.com).",
  "Select Read reviews, then Get more reviews.",
  "Select Copy to copy the review link. It looks like https://g.page/r/.../review.",
  "Paste it above. If you don't manage the profile, paste the business's Place ID instead. Google's Place ID Finder shows it for any business on Maps.",
];

const placements: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "Counter or table",
    body: "Print the A5 sign and stand it by the till or on tables. Customers scan while they wait.",
    icon: <IconToolsKitchen2Filled aria-hidden="true" />,
  },
  {
    title: "Receipts and invoices",
    body: "Add the PNG to your receipt template, or paste the short link into invoice emails.",
    icon: <IconFileInvoiceFilled aria-hidden="true" />,
  },
  {
    title: "Thank-you messages",
    body: "Send the link in the follow-up email or WhatsApp message after a job is done.",
    icon: <IconMessageCircleFilled aria-hidden="true" />,
  },
];

const options: { title: string; body: string; action?: ReactNode }[] = [
  {
    title: "Google's own code",
    body: "Free from your Business Profile. Only on a computer. A plain image with no scan count.",
  },
  {
    title: "Static code from this page",
    body: "Free, no account. Works on a phone. Comes with a printable sign. Opens the same review form. No scan count.",
  },
  {
    title: "Tracked code (free account)",
    body: "Counts scans by day, country and device. You can change where it points later. Make one code per placement (counter, receipts, van) to see which one gets reviews.",
    action: <TrackScansLink />,
  },
];

const faqs: { q: string; a: string; body?: ReactNode }[] = [
  {
    q: "Is this the same review link Google gives me?",
    a: 'Yes. The code opens the same "Write a review" form on Google. We don\'t change the link or put anything in front of it, unless you make a tracked code, which redirects through iShortn first so it can count the scan.',
  },
  {
    q: "Do I need an account?",
    a: "No, not for the QR code, the sign or the link. You only need a free account to count scans or to change the destination later.",
  },
  {
    q: "Can I see how many people scanned it?",
    a: `With a tracked code, yes. iShortn records each scan's date, country, device and browser. The Free plan includes ${freeAllowance}. See pricing for more.`,
    body: (
      <>
        With a tracked code, yes. iShortn records each scan&apos;s date, country, device and
        browser. The Free plan includes {freeAllowance}. See{" "}
        <Link href="/pricing" className={inlineLink}>
          pricing
        </Link>{" "}
        for more.
      </>
    ),
  },
  {
    q: "Can I see how many reviews came from the QR code?",
    a: "Not directly. Google doesn't share who left a review or how they found the form. Compare scans per placement with new reviews in your Business Profile over the same weeks.",
  },
  {
    q: "Can I offer a discount for a review?",
    a: "No. Google's policy forbids incentives for reviews, and the sign on this page doesn't include any. Ask, make it easy, and leave it there.",
  },
  {
    q: "Will the code stop working?",
    a: "The static code never expires because it holds your review link directly. A tracked iShortn code keeps working on every plan, including after a paid plan ends. See Your links stay yours.",
    body: (
      <>
        The static code never expires because it holds your review link directly. A tracked iShortn
        code keeps working on every plan, including after a paid plan ends. See{" "}
        <Link href="/docs/short-links#your-links-stay-yours" className={inlineLink}>
          Your links stay yours
        </Link>
        .
      </>
    ),
  },
  {
    q: "What if my business has two locations?",
    a: "Each location has its own review link. Make one code per location.",
  },
];

export default function GoogleReviewQrCodePage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "Google Review QR Code", url: PAGE_URL },
        ])}
      />
      <JsonLd data={createFaqSchema(faqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn Google Review QR Code Generator",
          url: PAGE_URL,
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + tool */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>
            Free Google review QR code
          </Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>
            Google review QR code and link generator
          </h1>
          <p className={cn(leadClass, "mt-5 max-w-[60ch]")}>{lead}</p>
        </div>
        <div id="tool" className="mt-12 scroll-mt-24 sm:mt-14">
          <GoogleReviewQrGenerator />
        </div>
        <QrTypeLinks current="/google-review-qr-code" />
      </Section>

      {/* How to get the link */}
      <Section id="how-to-get-your-link">
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>Steps</Eyebrow>}
          title="How to get your Google review link"
        />
        <ol className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2 lg:grid-cols-4">
          {linkSteps.map((step, i) => (
            <li key={step} className={cn(cardClass, "p-6 sm:p-8")}>
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <p className={cn(bodyClass, "mt-6 break-words sm:text-sm")}>{step}</p>
            </li>
          ))}
        </ol>
        <p className={cn(bodyClass, "mx-auto mt-8 max-w-[60ch] text-center")}>
          Source: Google Business Profile Help,{" "}
          <a href={HELP_URL} target="_blank" rel="noopener" className={inlineLink}>
            &ldquo;Create a Google link or QR code to request reviews&rdquo;
          </a>
          . Find any business&apos;s Place ID with Google&apos;s{" "}
          <a href={PLACE_ID_FINDER_URL} target="_blank" rel="noopener" className={inlineLink}>
            Place ID Finder
          </a>
          .
        </p>
      </Section>

      {/* Where to put it */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconMapPinFilled aria-hidden="true" />}>Placement</Eyebrow>}
          title="Where to put it"
        />
        <dl className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-3">
          {placements.map((item) => (
            <div key={item.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <IconPlate>{item.icon}</IconPlate>
              <dt className={cn(h3Class, "mt-6")}>{item.title}</dt>
              <dd className={cn(bodyClass, "mt-2 sm:text-sm")}>{item.body}</dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* Comparison */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconScaleFilled aria-hidden="true" />}>Compare</Eyebrow>}
          title="Google's QR code or a tracked one"
        />
        <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-3">
          {options.map((option) => (
            <div key={option.title} className={cn(cardClass, "flex flex-col p-6 sm:p-8")}>
              <h3 className={h3Class}>{option.title}</h3>
              <p className={cn(bodyClass, "mt-3 sm:text-sm")}>{option.body}</p>
              {option.action && <div className="mt-auto">{option.action}</div>}
            </div>
          ))}
        </div>
      </Section>

      <Faq faqs={faqs} title="Quick answers" subtitle="About Google review links and QR codes." />

      <RelatedReading
        links={[
          ...livePostLinks(["qr-code-for-google-reviews"]),
          { href: "/qr-code-tracker", label: "Free QR code tracker" },
          { href: "/qr-code-generator", label: "Free QR code generator" },
        ]}
      />

      <CTA
        title="Count every scan of your review code"
        body={`Free plan: ${freeQrCodes} dynamic QR codes, ${freeScans} tracked scans a month, no card.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Make a tracked code, free"
      />
      <Footer listedOn />
    </main>
  );
}
