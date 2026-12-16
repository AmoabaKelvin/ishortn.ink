import {
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconMapPinFilled,
  IconPencilFilled,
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
import { QrCodeTrackerForm } from "./qr-code-tracker-form";
import { CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const freeQrCodes = count(FREE_QR_CODE_LIMIT);
const freeScans = count(free.eventsLimit);

const description = `Make a QR code that counts every scan by day, country, city and device. Free plan: ${freeQrCodes} dynamic QR codes and ${freeScans} tracked scans a month, no card.`;

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free QR Code Tracker: See How Many People Scanned Your Code",
  description,
  keywords: [
    "qr code tracker",
    "free qr code tracker",
    "track qr code scans",
    "qr code scan tracking",
    "qr code analytics",
    "how many people scanned my qr code",
  ],
  alternates: { canonical: "/qr-code-tracker" },
  openGraph: {
    title: "Free QR Code Tracker | iShortn",
    description,
    type: "website",
    url: "/qr-code-tracker",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const scanFields: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "When",
    body: "The date and time of each scan, and a chart of scans over time.",
    icon: <IconClockFilled aria-hidden="true" />,
  },
  {
    title: "Where",
    body: "Country and city, worked out from the scanner's IP address.",
    icon: <IconMapPinFilled aria-hidden="true" />,
  },
  {
    title: "Device",
    body: "Phone, tablet or desktop, plus the operating system and browser.",
    icon: <IconDeviceMobileFilled aria-hidden="true" />,
  },
  {
    title: "Unique scanners",
    body: "Total scans and unique scanners side by side. Uniques come from a one-way hash of the IP address. The address itself isn't stored.",
    icon: <IconUserFilled aria-hidden="true" />,
  },
  {
    title: "Bots left out",
    body: "Known bots and crawlers aren't counted, so link previews don't inflate your numbers.",
    icon: <IconShieldCheckFilled aria-hidden="true" />,
  },
  {
    title: "Edit after printing",
    body: "Change where the code points from your dashboard. The printed code keeps working and keeps its scan history.",
    icon: <IconPencilFilled aria-hidden="true" />,
  },
];

const steps = [
  "Paste the page you want people to land on and click Make a trackable QR code.",
  "Create a free account, or sign in. The QR code creator opens with your address filled in.",
  "Pick colours and a logo if you like, then download the code as PNG or SVG.",
  "Print it or post it. Scans show up in your dashboard as they happen.",
];

const price = (plan: keyof typeof PLAN_PRICES_USD) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;

// Scan history mirrors the cleanup job (analytics-cleanup.service.ts) and docs/qr-codes.mdx.
const planRows: { label: string; values: [string, string, string] }[] = [
  { label: "Price", values: [price("free"), price("pro"), price("ultra")] },
  {
    label: "QR codes",
    values: [`${freeQrCodes} in total`, count(pro.qrCodeLimit), count(PLAN_CAPS.ultra.qrCodeLimit)],
  },
  {
    label: "Tracked scans and clicks per month",
    values: [freeScans, count(pro.eventsLimit), count(PLAN_CAPS.ultra.eventsLimit)],
  },
  {
    label: "Scan history in the dashboard",
    values: [`Last ${free.analyticsRangeLimitDays} days`, "Last year", "All time"],
  },
  { label: "Edit the destination after printing", values: ["Yes", "Yes", "Yes"] },
  { label: "Logo in the code, PNG and SVG download", values: ["Yes", "Yes", "Yes"] },
];

const trackerFaqs = [
  {
    q: "Is the QR code tracker free?",
    a: `Yes. The Free plan includes ${freeQrCodes} dynamic QR codes and ${freeScans} tracked scans and clicks a month, with no credit card. Pro removes the QR code limit and keeps a year of scan history.`,
  },
  {
    q: "Do the codes expire?",
    a: "No. Dynamic codes on the Free plan keep working for as long as your account exists, and scans past your monthly allowance still go through.",
  },
  {
    q: "Can I track a QR code I already printed?",
    a: "Not if it came from another generator. Those codes point straight at your page. Scans can only be counted for codes made here.",
  },
  {
    q: "Can I change the page after printing?",
    a: "Yes, on every plan. Edit the destination in the dashboard and the printed code opens the new page straight away.",
  },
  {
    q: "Does a QR code use up a short link?",
    a: `Yes. Each dynamic code uses one short link, so it counts toward the Free plan's ${count(free.linksLimit)} links a month.`,
  },
  {
    q: "Can I track scans in Google Analytics too?",
    a: "Yes. Add UTM parameters to your page address before you make the code. You get the scan count here and the visit in Google Analytics.",
  },
];

export default function QrCodeTrackerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Tracker", url: "https://ishortn.ink/qr-code-tracker" },
        ])}
      />
      <JsonLd data={createFaqSchema(trackerFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn QR Code Tracker",
          url: "https://ishortn.ink/qr-code-tracker",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>Free QR code tracker</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Track scans on any QR code</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste the page your QR code should open. We make a dynamic code that sends people there
            and counts every scan, with the time, country and device. The Free plan covers{" "}
            {freeQrCodes} dynamic QR codes and {freeScans} tracked scans a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <QrCodeTrackerForm />
        </div>
      </Section>

      {/* Recorded fields */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconEyeFilled aria-hidden="true" />}>Analytics</Eyebrow>}
          title="What you see for each scan"
          subtitle="The code holds a short link, not your page address. When someone scans it, iShortn records the scan and sends them to your page in the same step. Nothing to install on your website."
        />
        <dl className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {scanFields.map((item) => (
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
          Only dynamic codes can be tracked. A code you already printed from another generator
          points straight at your page, so its scans can&apos;t be counted. Use the new code from
          now on.
        </p>
      </Section>

      {/* Static vs dynamic + who scanned */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Static or dynamic: which codes can be tracked?</h2>
            <p className={cn(bodyClass, "mt-3")}>
              A static QR code stores your page address in the pattern itself. Phones open the page
              directly, so nobody can count the scans, and you can&apos;t change the address after
              printing. A dynamic code stores a short link instead. Each scan passes through that
              link, which is how it gets counted and why you can change the destination later. The
              free{" "}
              <Link href="/qr-code-generator" className={inlineLink}>
                QR code generator
              </Link>{" "}
              makes static codes without an account. This page makes dynamic ones.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Can I see who scanned my QR code?</h2>
            <p className={cn(bodyClass, "mt-3")}>
              No. A scan tells you roughly where and on what kind of phone it happened, not who the
              person is. To compare placements, give each one its own code, for example one for the
              window poster and one for the table cards, and see which gets more scans. To see what
              scanners do on your website afterwards, add UTM parameters to the page address before
              you make the code.
            </p>
            <p className={cn(bodyClass, "mt-3")}>
              Tag the address with the free{" "}
              <Link href="/utm-builder" className={inlineLink}>
                UTM builder
              </Link>
              .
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
            Past your monthly allowance, codes keep working. On Free, up to{" "}
            {count(free.heldEventsLimit)} more scans a month are still recorded but hidden for{" "}
            {HELD_VISIT_RETENTION_DAYS} days, and they show up in your analytics when you upgrade.
            On Pro, new scans aren&apos;t recorded until the allowance resets on the 1st.
          </p>
          <div className="mt-6">
            <ButtonLink variant="soft" href="/pricing">
              Compare plans
            </ButtonLink>
          </div>
        </div>
      </Section>

      <Faq
        faqs={trackerFaqs}
        title="Quick answers"
        subtitle="About tracking QR code scans with iShortn."
      />

      <RelatedReading
        links={[
          ...livePostLinks([
            "how-to-track-qr-code-scans",
            "qr-code-for-flyers",
            "how-to-check-if-a-qr-code-works",
          ]),
          { href: "/google-review-qr-code", label: "Google review QR code" },
        ]}
      />

      <CTA
        title="Make your first trackable QR code"
        body={`Print it, post it, and see when and where people scan it. ${freeQrCodes} dynamic QR codes and ${freeScans} tracked scans a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
