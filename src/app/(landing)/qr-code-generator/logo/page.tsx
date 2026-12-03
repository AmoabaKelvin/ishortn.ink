import {
  IconBulbFilled,
  IconCheck,
  IconPhoto,
  IconQrcode,
  IconShieldCheckFilled,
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
import { BULK_QR_MAX_ROWS } from "../bulk/utils";
import { QrGenerator, QrSignupLink } from "../qr-generator";
import { QrTypeLinks } from "../qr-type-links";

import type { Metadata } from "next";

const PATH = "/qr-code-generator/logo";
const TOOL = "qr_code_generator_logo";
const UTM_CAMPAIGN = "qr-code-generator-logo";

const description =
  "Put your logo in the middle of a QR code and download it as a PNG or SVG. Free, no sign-up, no watermark, and the code never expires. Your logo stays in your browser.";

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free QR Code Generator with Logo (No Sign-Up)",
  description,
  keywords: [
    "qr code generator with logo",
    "qr code generator with logo free",
    "qr code with logo in middle",
    "free qr code generator with logo no sign up",
    "custom qr code with logo",
    "qr code with logo svg",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free QR Code Generator with Logo | iShortn",
    description,
    type: "website",
    url: PATH,
  },
};

const steps = [
  {
    title: "Add your logo",
    body: "Choose a PNG or JPEG up to 2 MB. It sits in the middle of the code on a white square, a quarter of the code's width.",
  },
  {
    title: "Paste your link",
    body: "The preview updates as you type, so you can see how the logo and the pattern fit together.",
  },
  {
    title: "Download and test",
    body: "Get a 1024-pixel PNG for screens and everyday print, or an SVG for signs and print shops. Scan it with your phone before you print.",
  },
];

const tips = [
  "Use a square icon or monogram. A wide wordmark is cropped to the square in the middle.",
  "Pick a logo with a transparent or white background. It's placed on white either way.",
  "Keep the link short. Level H adds squares to the pattern, and a long link makes it denser, which matters on small prints.",
  "Print the code at least 2 cm (about 0.8 in) wide, and bigger for posters people scan from a distance.",
  "Scan the downloaded file with two different phones before you print a batch.",
];

const comparison: { title: string; summary: string; points: string[] }[] = [
  {
    title: "Static code with your logo",
    summary: "What this page makes.",
    points: [
      "The link is encoded in the pattern",
      "Never expires and works without iShortn",
      "Can't be changed once printed",
      "No scan counts",
    ],
  },
  {
    title: "Dynamic code with your logo",
    summary: "What a free iShortn account adds.",
    points: [
      `${FREE_QR_CODE_LIMIT} QR codes on the Free plan, each with your logo`,
      "Change where it goes, even after printing",
      "See scans by day, country and device",
      `Each dynamic code uses a short link, which counts toward the Free plan's ${PLAN_CAPS.free.linksLimit} links a month`,
    ],
  },
];

const logoFaqs = [
  {
    q: "Is this QR code generator with logo free?",
    a: "Yes. There's no account, no watermark and no expiry date, and you can use the codes for anything, including business print.",
  },
  {
    q: "Will a logo stop my QR code from scanning?",
    a: "Not when it's placed like this. The generator uses error correction level H, which can recover about 30% of a code, and the logo covers less than that. Scan the file before printing, especially if the code will be small or the link is long.",
  },
  {
    q: "What logo file works best?",
    a: "A square PNG with a transparent or white background. JPEG works too. A wide logo is cropped to the square in the middle, so use your icon or monogram rather than a long wordmark.",
  },
  {
    q: "Is my logo uploaded anywhere?",
    a: "No. The code and both downloads are made in your browser. Your logo and your link are never sent to our servers.",
  },
  {
    q: "PNG or SVG?",
    a: "The PNG is 1024 pixels square, which suits screens, documents and everyday print. The SVG keeps the code sharp at any size, so use it for signs, banners and print shops. Your logo is embedded inside the SVG file.",
  },
  {
    q: "Can I use the code in Canva or Word?",
    a: "Yes. Download the PNG or SVG and upload it into Canva, Word, Google Docs or any design tool like any other image. The SVG stays sharp when you resize it.",
  },
  {
    q: "Can I change the link after printing?",
    a: `Not with this code: the link is part of the pattern. A dynamic code from a free iShortn account can carry the same logo and lets you change the destination later. Free includes ${FREE_QR_CODE_LIMIT} QR codes.`,
  },
  {
    q: "Can I add a logo to many codes at once?",
    a: `Yes. The free bulk QR code generator adds your logo to every code in a batch of up to ${BULK_QR_MAX_ROWS}.`,
    body: (
      <>
        Yes. The free{" "}
        <Link
          href="/qr-code-generator/bulk"
          className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
        >
          bulk QR code generator
        </Link>{" "}
        adds your logo to every code in a batch of up to {BULK_QR_MAX_ROWS}.
      </>
    ),
  },
];

const CheckList = ({ items }: { items: string[] }) => (
  <ul className="mt-6 space-y-3">
    {items.map((item) => (
      <li key={item} className="flex items-start gap-2 text-base text-neutral-700 sm:text-sm">
        <IconCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-neutral-900" />
        {item}
      </li>
    ))}
  </ul>
);

export default function QrCodeGeneratorWithLogoPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Generator", url: "https://ishortn.ink/qr-code-generator" },
          { name: "QR Code Generator with Logo", url: `https://ishortn.ink${PATH}` },
        ])}
      />
      <JsonLd data={createFaqSchema(logoFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "QR Code Generator with Logo",
          url: `https://ishortn.ink${PATH}`,
          description,
        })}
      />
      <Header />

      {/* Hero + generator */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconPhoto aria-hidden="true" />}>QR code generator with logo</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Free QR code generator with logo</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Add your logo to the middle of a QR code and download it as a PNG or SVG. No account, no
            watermark, and your logo never leaves your browser.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <QrGenerator tool={TOOL} utmCampaign={UTM_CAMPAIGN} logoFirst />
          <QrTypeLinks current={PATH} />
        </div>
      </Section>

      {/* How to */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>How it works</Eyebrow>}
          title="A QR code with your logo in three steps"
        />
        <ol className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <h3 className={cn(h3Class, "mt-6")}>{step.title}</h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Error correction */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconShieldCheckFilled aria-hidden="true" />}>Error correction</Eyebrow>
          }
          title="Why a code with a logo still scans"
          subtitle="QR codes carry spare data, so a code can still be read when part of it is covered. When you add a logo, this generator switches to the highest level, H, which can recover about 30% of the code. The logo covers less than that."
        />
        <div className={cn(cardClass, "mx-auto mt-14 max-w-3xl p-6 sm:p-8")}>
          <h3 className={h3Class}>Tips for a logo that scans</h3>
          <CheckList items={tips} />
        </div>
      </Section>

      {/* Static vs dynamic */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconQrcode aria-hidden="true" />}>Static vs dynamic</Eyebrow>}
          title="Need to change the link after printing?"
        />
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
          {comparison.map((item) => (
            <div key={item.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <h3 className={h3Class}>{item.title}</h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{item.summary}</p>
              <CheckList items={item.points} />
            </div>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <QrSignupLink
            tool={TOOL}
            utmCampaign={UTM_CAMPAIGN}
            label="Make a dynamic code with your logo, free"
          />
        </div>
      </Section>

      <Faq faqs={logoFaqs} />

      <RelatedReading
        links={livePostLinks(["free-qr-code-generator-guide", "qr-code-on-business-cards"])}
      />

      <CTA />
      <Footer listedOn />
    </main>
  );
}
