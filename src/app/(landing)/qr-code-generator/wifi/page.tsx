import {
  IconArmchair,
  IconBriefcase,
  IconBulbFilled,
  IconCoffee,
  IconDeviceMobile,
  IconHome,
  IconMapPinFilled,
  IconWifi,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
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
  leadClass,
  Section,
  SectionHeading,
  StepChip,
} from "../../_components/site-primitives";
import { IconCardGrid } from "../../whatsapp-link-generator/icon-card-grid";
import { QrTypeLinks } from "../qr-type-links";
import { WifiQrGenerator } from "./wifi-qr-generator";

import type { IconCard } from "../../whatsapp-link-generator/icon-card-grid";
import type { Metadata } from "next";

const PATH = "/qr-code-generator/wifi";

const description =
  "Make a QR code that joins your Wi-Fi in one scan. Enter the network name and password, then download a PNG, an SVG or a printable sign for your café, office or rental. Free, no sign-up, and your password never leaves your browser.";

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Wi-Fi QR Code Generator with Printable Sign",
  description,
  keywords: [
    "wifi qr code generator",
    "wifi qr code",
    "qr code for wifi",
    "wifi password qr code",
    "printable wifi qr code sign",
    "guest wifi qr code",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free Wi-Fi QR Code Generator | iShortn",
    description,
    type: "website",
    url: PATH,
  },
};

const steps = [
  "Enter your network name exactly as it appears on your phone, including capitals and spaces.",
  "Enter the password and pick the security type. Most home and business routers use WPA2 or WPA3. If you're not sure, it's almost certainly WPA.",
  "Scan the preview with your phone to check it connects.",
  "Download the sign or the code and put it where guests wait: the counter, the table, the fridge door or the welcome folder.",
];

const inlineLinkClass =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const places: IconCard[] = [
  {
    title: "Cafés and restaurants",
    body: (
      <>
        On table cards and the counter, so staff stop reading the password out loud. Pair it with
        your{" "}
        <Link href="/blog/qr-code-for-restaurant-menu" className={inlineLinkClass}>
          menu QR code
        </Link>
        .
      </>
    ),
    icon: <IconCoffee aria-hidden="true" />,
  },
  {
    title: "Holiday lets and Airbnb",
    body: "In the welcome folder or on the fridge. Guests connect without messaging you at midnight.",
    icon: <IconHome aria-hidden="true" />,
  },
  {
    title: "Offices and meeting rooms",
    body: "A guest network sign at reception and in each meeting room.",
    icon: <IconBriefcase aria-hidden="true" />,
  },
  {
    title: "Salons, clinics and waiting rooms",
    body: (
      <>
        Next to the check-in desk, with a{" "}
        <Link href="/blog/qr-code-for-google-reviews" className={inlineLinkClass}>
          Google review QR code
        </Link>{" "}
        beside it.
      </>
    ),
    icon: <IconArmchair aria-hidden="true" />,
  },
];

const wifiFaqs = [
  {
    q: "How do I make a QR code for my Wi-Fi?",
    a: "Enter your network name, password and security type above, check the preview with your phone, then download the code or a printable sign. It's free and needs no account.",
  },
  {
    q: "Is it safe to put my Wi-Fi password in a QR code?",
    a: "The code contains the password, so anyone who scans it can join, just as if you'd shown them the password. Use it for a guest network that's separate from the one your computers and payment terminals use. This page builds the code in your browser and doesn't send the password anywhere.",
  },
  {
    q: "Does a Wi-Fi QR code expire?",
    a: "No. It works until you change the network name or password.",
  },
  {
    q: "What happens if I change my Wi-Fi password?",
    a: "The old code stops working, because the password is part of the code. Make a new code here and reprint the sign.",
  },
  {
    q: "Can I make a Wi-Fi QR code for a hidden network?",
    a: "Yes. Tick Hidden network, so phones know to look for it even though it isn't broadcast.",
  },
  {
    q: "Which security type should I choose?",
    a: "WPA covers WPA, WPA2 and WPA3, which is what almost every router uses. Choose WEP only for very old equipment, and None for an open network with no password.",
  },
  {
    q: "Can I track how many people scan my Wi-Fi code?",
    a: "No. A Wi-Fi code connects the phone directly, without opening a link, so no QR tool can count those scans. For codes you want to count, use a dynamic QR code that opens a page.",
  },
  {
    q: "Can I save my Wi-Fi codes in an account?",
    a: "Yes. iShortn accounts can create Wi-Fi, email, SMS, phone and text codes alongside link codes, on every plan, so your codes stay in one place.",
  },
];

export default function WifiQrCodeGeneratorPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Generator", url: "https://ishortn.ink/qr-code-generator" },
          { name: "Wi-Fi QR Code Generator", url: `https://ishortn.ink${PATH}` },
        ])}
      />
      <JsonLd data={createFaqSchema(wifiFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "Wi-Fi QR Code Generator",
          url: `https://ishortn.ink${PATH}`,
          description,
        })}
      />
      <Header />

      {/* Hero + generator */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconWifi aria-hidden="true" />}>Wi-Fi QR code</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Free Wi-Fi QR code generator</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Guests scan the code and their phone joins your network. No typing passwords, no
            account, and the password never leaves your browser.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <WifiQrGenerator />
          <QrTypeLinks current={PATH} />
        </div>
      </Section>

      {/* How to */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>How it works</Eyebrow>}
          title="How to make a QR code for your Wi-Fi"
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

      {/* Where to put it */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconMapPinFilled aria-hidden="true" />}>Ideas</Eyebrow>}
          title="Where to put it"
        />
        <IconCardGrid items={places} />
      </Section>

      {/* Phone support */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconDeviceMobile aria-hidden="true" />}>Phones</Eyebrow>}
          title="Does it work on every phone?"
        />
        <p className={cn(leadClass, "mx-auto mt-8 max-w-[60ch] text-center")}>
          iPhones (iOS 11 and later) and Android phones (Android 10 and later) join a network from
          the built-in camera or Google Lens. Older Android phones may need a QR scanner app. Either
          way, printing the network name and password on the sign covers anyone who can&apos;t scan.
        </p>
      </Section>

      <Faq faqs={wifiFaqs} />

      <RelatedReading
        links={livePostLinks(["qr-code-for-restaurant-menu", "qr-code-for-google-reviews"])}
      />

      <CTA />
      <Footer />
    </main>
  );
}
