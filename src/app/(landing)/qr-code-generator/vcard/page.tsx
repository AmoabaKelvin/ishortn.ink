import {
  IconAddressBook,
  IconBulbFilled,
  IconCheck,
  IconQrcode,
  IconUsersGroup,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { formatUsd } from "@/lib/billing/pricing";
import { isPostLive } from "@/lib/blog";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { livePostLinks } from "@/lib/seo/related-links";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createWebApplicationSchema,
} from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { CTA } from "../../_components/cta";
import { Faq } from "../../_components/faq";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import { RelatedReading } from "../../_components/related-reading";
import {
  bodyClass,
  cardClass,
  Eyebrow,
  h1Class,
  h3Class,
  leadClass,
  Section,
  SectionHeading,
  StepChip,
} from "../../_components/site-primitives";
import { QrTypeLinks } from "../qr-type-links";
import { VCardQrGenerator } from "./vcard-qr-generator";

import type { Metadata } from "next";

const PATH = "/qr-code-generator/vcard";

const description =
  "Make a vCard QR code for your business card in your browser. Add your name, phone, email and website, then download PNG, SVG or a .vcf file. Free, no account. Need to change details after printing? Use an editable contact card code.";

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free vCard QR Code Generator (No Sign-up)",
  description,
  keywords: [
    "vcard qr code generator",
    "vcard qr code",
    "free vcard qr code",
    "qr code for business card",
    "contact qr code",
    "editable vcard qr code",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free vCard QR Code Generator | iShortn",
    description,
    type: "website",
    url: PATH,
  },
};

const comparison: { title: string; points: string[] }[] = [
  {
    title: "Static vCard code (this page)",
    points: [
      "Your details are stored in the code itself.",
      "Works without mobile signal.",
      "Free, with no account.",
      "Can't be changed after printing, and scans aren't counted.",
      "More fields make a denser code, so it needs more space on the card.",
    ],
  },
  {
    title: "Contact card code (iShortn Pro)",
    points: [
      "The code opens a contact page with a Save contact button.",
      "Edit your number, email or job title and printed cards show the new details.",
      "Scans are counted, with date, country and device.",
      "Stays small: the code holds a short link, not the whole contact.",
      "Needs signal to open the page.",
    ],
  },
];

const steps: { title: string; body: string }[] = [
  {
    title: "Enter your details.",
    body: "First name is the only required field. Name, company, one phone, email and website are enough for most cards.",
  },
  {
    title: "Check it on your phone.",
    body: "Scan the preview with your camera and save the contact to see what people will get.",
  },
  {
    title: "Download the SVG for print.",
    body: "Send the SVG to your printer, or the PNG for email signatures and slides.",
  },
  {
    title: "Print it at least 2 cm (0.8 inch) wide.",
    body: "Leave a clear margin around it, and scan a printed proof before the full run.",
  },
];

const vcardFaqs = [
  {
    q: "What is a vCard QR code?",
    a: "A QR code that holds a contact card in the vCard format. When someone scans it, their phone offers to add the contact with your name, phone, email and the other details you entered.",
  },
  {
    q: "Is this vCard QR code generator free?",
    a: "Yes. Codes from this page are free, have no scan limit and never expire, and you don't need an account.",
  },
  {
    q: "Does a vCard QR code expire?",
    a: "No. The details are stored in the code, so it works as long as the printed code is readable. Contact card codes from an iShortn account don't expire either.",
  },
  {
    q: "Can I edit a vCard QR code after printing?",
    a: "Not a static one: the details are part of the pattern, so changing them means a new code. A contact card code from iShortn opens a page instead, so you can edit the details and the printed code keeps working. Contact card codes are on Pro and Ultra.",
  },
  {
    q: "Does it work on iPhone and Android?",
    a: "Yes. The iPhone camera and Android camera apps (or Google Lens) both read vCard codes and offer to save the contact.",
  },
  {
    q: "Is my information stored?",
    a: "No. The code, the downloads and the .vcf file are made in your browser. What you type isn't sent to our servers.",
  },
  {
    q: "What size should the QR code be on a business card?",
    a: "At least 2 cm (0.8 inch) wide with a clear margin. A vCard with many fields needs more room, so print it larger or leave out fields you don't need.",
  },
  {
    q: "Can I track how many people scan my business card?",
    a: "Not with a static vCard code. A contact card code counts every scan, with date, country and device.",
  },
];

const inlineLinkClass =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

export default function VCardQrCodeGeneratorPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Generator", url: "https://ishortn.ink/qr-code-generator" },
          { name: "vCard QR Code Generator", url: `https://ishortn.ink${PATH}` },
        ])}
      />
      <JsonLd data={createFaqSchema(vcardFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "vCard QR Code Generator",
          url: `https://ishortn.ink${PATH}`,
          description,
        })}
      />
      <Header />

      {/* Hero + generator */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconAddressBook aria-hidden="true" />}>vCard QR code</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Free vCard QR code generator</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Type your contact details and download a QR code that saves them to any phone. No
            account, no ads, and nothing leaves your browser.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <VCardQrGenerator proPrice={`$${formatUsd(PLAN_PRICES_USD.pro)}`} />
          <QrTypeLinks current={PATH} />
        </div>
      </Section>

      {/* Static vs editable */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconQrcode aria-hidden="true" />}>Static vs editable</Eyebrow>}
          title="Static vCard or editable contact card?"
          subtitle="Both save your contact to a phone in one scan. Only one can be changed after printing."
        />
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
          {comparison.map((item) => (
            <div key={item.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <h3 className={h3Class}>{item.title}</h3>
              <ul className="mt-6 space-y-3">
                {item.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 text-base text-neutral-700 sm:text-sm"
                  >
                    <IconCheck
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0 text-neutral-900"
                    />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      {/* How to */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>How it works</Eyebrow>}
          title="How to make a QR code for your business card"
        />
        <ol className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, i) => (
            <li key={step.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <h3 className={cn(h3Class, "mt-6")}>{step.title}</h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Teams */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconUsersGroup aria-hidden="true" />}>Teams</Eyebrow>}
          title="Printing a whole team's cards?"
        />
        <div className="mx-auto mt-8 max-w-[60ch] space-y-4 text-center">
          <p className={leadClass}>
            If your company prints cards for several people, a static code per person means
            reprinting whenever someone changes role or leaves. With contact card codes, one person
            can manage everyone&apos;s cards from a single Pro account, on your own domain, and
            update a card in a minute.
            {/* The guide is date-gated; the sentence appears once it's published. */}
            {isPostLive("qr-code-on-business-cards") && (
              <>
                {" "}
                Our guide to{" "}
                <Link href="/blog/qr-code-on-business-cards" className={inlineLinkClass}>
                  QR codes on business cards
                </Link>{" "}
                covers sizes, layouts and what to do when someone leaves.
              </>
            )}
          </p>
          <p className={leadClass}>
            Agencies printing cards for clients can keep each client in its own workspace. See{" "}
            <Link href="/solutions/agencies" className={inlineLinkClass}>
              QR codes for agencies
            </Link>
            .
          </p>
        </div>
      </Section>

      <Faq faqs={vcardFaqs} />

      <RelatedReading
        links={livePostLinks(["qr-code-on-business-cards", "qr-codes-for-trade-shows"])}
      />

      <CTA />
      <Footer listedOn />
    </main>
  );
}
