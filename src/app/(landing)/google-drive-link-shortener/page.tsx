import {
  IconBrandGoogleDrive,
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconLinkFilled,
  IconLockFilled,
  IconMapPinFilled,
  IconShieldCheckFilled,
  IconUserFilled,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { livePostLinks } from "@/lib/seo/related-links";
import {
  createBreadcrumbSchema,
  createFaqSchema,
  createWebApplicationSchema,
} from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { CTA } from "../_components/cta";
import { Faq } from "../_components/faq";
import { filePlanRows } from "../_components/file-plan-rows";
import { Footer } from "../_components/footer";
import { Header } from "../_components/header";
import { count } from "../_components/plan-row-values";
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
import { SocialLinkShortenerForm } from "../_components/social-link-shortener-form";
import { CAMPAIGN, CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const freeLinks = count(free.linksLimit);
const freeClicks = count(free.eventsLimit);
const freeQr = count(free.qrCodeLimit);

const description =
  "Turn a long Google Drive, Docs, Sheets or Slides link into a short one you can read out, print or put in a QR code. See every click, and swap the file without changing the link.";

// Google Drive Help, "Share and manage access to files and folders in Google Drive": the source
// for the General access settings and sharing steps.
const DRIVE_SHARING_HELP_URL = "https://support.google.com/drive/answer/2494822";

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Google Drive Link Shortener for Files and Docs",
  description,
  keywords: [
    "google drive link shortener",
    "google docs link shortener",
    "shorten google drive link",
    "google drive url shortener",
    "google sheets link shortener",
    "google slides link shortener",
    "short link for google drive",
  ],
  alternates: { canonical: "/google-drive-link-shortener" },
  openGraph: {
    title: "Free Google Drive Link Shortener for Files and Docs | iShortn",
    description,
    type: "website",
    url: "/google-drive-link-shortener",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const accessSettings: { setting: string; who: string; use: string }[] = [
  {
    setting: "Anyone with the link",
    who: "Anyone who has the link, without signing in to Google",
    use: "Posters, handouts, newsletters, slides, anything public",
  },
  {
    setting: "Your organisation (work and school accounts)",
    who: "People signed in to your school or company account",
    use: "Staff and student material",
  },
  {
    setting: "Restricted",
    who: "Only people you added by name",
    use: "Not for a shared short link. Everyone else sees a request-access page",
  },
];

const shareSteps = [
  "In Google Drive, select the file and click Share.",
  "Under General access, choose Anyone with the link, then pick Viewer, Commenter or Editor.",
  "Click Copy link, then Done, and paste the link into the box above.",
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
    title: "Source",
    body: "The site or app the click came from, when it sends one, so you can tell the newsletter from the slide.",
    icon: <IconLinkFilled aria-hidden="true" />,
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
  "Copy the share link from Drive, Docs, Sheets or Slides, paste it above and click Shorten for Google Drive.",
  "Create a free account, or sign in. Your first link is made as soon as your account is ready. After that, the link editor opens with your link filled in.",
  "Pick a readable ending if you like, such as isht.app/term-reading-list. On the Free plan, endings are at least 6 characters.",
  `Share it. Every short link also has a QR code you can download as PNG or SVG. The Free plan includes ${freeQr} QR codes.`,
];

const driveFaqs = [
  {
    q: "Does Google Drive have its own link shortener?",
    a: "No. Copy link in Drive, Docs, Sheets and Slides always gives the full address. Google's old shortener, goo.gl, stopped making new links in 2019, so any shortener you use today is a separate service.",
  },
  {
    q: "Will people need a Google account to open the file?",
    a: "Not if the file is set to Anyone with the link. Google's help says anyone who has the link can then open the file without signing in. If the file is Restricted, they'll see a request-access page whatever link they use.",
  },
  {
    q: "Does a short link change who can see my file?",
    a: "No. The short link only sends people to Google's address for the file. Google checks the sharing setting when they arrive, exactly as it does for the long link.",
  },
  {
    q: "Can I change the file a short link opens?",
    a: "Yes, on every plan. Edit the link's destination in your dashboard and paste the new file's share link. The short link, its QR code and its click history stay the same.",
  },
  {
    q: "Does it work for folders, Docs, Sheets and Slides?",
    a: "Yes. Any share link from drive.google.com or docs.google.com works, including folders. Set the sharing on the folder itself so people can see the files in it.",
  },
  {
    q: "Can I see who opened my file?",
    a: "You see how many clicks the link got, when, and from which country, device and source. You don't see names or email addresses.",
  },
  {
    q: "Is it free?",
    a: `Yes. The Free plan includes ${freeLinks} new short links, ${freeClicks} tracked clicks and ${freeQr} QR codes, with no credit card. Pro adds ${count(pro.linksLimit)} links a month, ${count(pro.eventsLimit)} tracked clicks, passwords on links, broken-link emails and custom domains.`,
  },
];

export default function GoogleDriveLinkShortenerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          {
            name: "Google Drive Link Shortener",
            url: "https://ishortn.ink/google-drive-link-shortener",
          },
        ])}
      />
      <JsonLd data={createFaqSchema(driveFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn Google Drive Link Shortener",
          url: "https://ishortn.ink/google-drive-link-shortener",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconBrandGoogleDrive aria-hidden="true" />}>
            Free for Google Drive
          </Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Google Drive link shortener</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste a share link from Google Drive, Docs, Sheets or Slides and get a short one, like
            isht.app/term-reading-list. Put it on a slide, a poster or a QR code, or read it out.
            Every click shows up in your dashboard, and you can point the link at a new file later
            without sending a new one. The Free plan covers {freeLinks} new links and {freeClicks}{" "}
            tracked clicks a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <SocialLinkShortenerForm platform="Google Drive" campaign={CAMPAIGN} />
        </div>
      </Section>

      {/* Sharing setting */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconLockFilled aria-hidden="true" />}>Before you shorten</Eyebrow>
          }
          title="Check who can open the file"
          subtitle="A short link only sends people to Google. Google still decides who gets in, so the sharing setting matters more than the link."
        />
        <div className="mx-auto mt-14 max-w-4xl">
          <div className={cn(cardClass, "overflow-x-auto")}>
            <table className="w-full min-w-[36rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    General access setting
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Who can open it
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Use it for
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {accessSettings.map((row) => (
                  <tr key={row.setting} className="align-top">
                    <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                      {row.setting}
                    </th>
                    <td className="px-5 py-4 sm:px-6">{row.who}</td>
                    <td className="px-5 py-4 sm:px-6">{row.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ol className={cn(bodyClass, "mt-6 list-decimal space-y-2 pl-5 marker:text-neutral-400")}>
            {shareSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-4 text-pretty text-sm text-neutral-500">
            Steps and wording from Google Drive Help,{" "}
            <a href={DRIVE_SHARING_HELP_URL} rel="noopener noreferrer" className={inlineLink}>
              &ldquo;Share and manage access to files and folders in Google Drive&rdquo;
            </a>
            . Checked 8 December 2026.
          </p>
          <p className={cn(bodyClass, "mt-6")}>
            Share the viewer link, not the address in your browser bar while you&apos;re editing. A
            link that ends in /edit asks people to request access unless the file is set to Anyone
            with the link.
          </p>
        </div>
      </Section>

      {/* Recorded fields */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconEyeFilled aria-hidden="true" />}>Analytics</Eyebrow>}
          title="What you see for each click"
          subtitle="iShortn counts the click when someone opens your short link, then sends them on to Google."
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

      {/* Swap the file, keep the link */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>A new version is a new link</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Google gives every file its own link. Upload a corrected PDF, make a copy of a Doc or
              start next term&apos;s Sheet, and the old link still opens the old file. With a short
              link in front of it, edit the destination in your dashboard and every printed copy,
              slide and email opens the new file from then on. The short link and its click history
              stay the same.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Close it on a date</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Set a link to stop working after a date or a number of clicks, on every plan. People
              who open it afterwards see an &ldquo;expired&rdquo; page. This only stops the short
              link. The file stays shared in Drive until you change its setting there.
            </p>
            <div className="mt-6">
              <ButtonLink variant="soft" href="/solutions/churches-and-nonprofits">
                QR codes for schools and churches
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
                {filePlanRows.map((row) => (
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
            Past your monthly allowance, links keep working. On Free, up to{" "}
            {count(free.heldEventsLimit)} more clicks a month are still recorded but hidden for{" "}
            {HELD_VISIT_RETENTION_DAYS} days, and they show up in your analytics when you upgrade.
            On Pro, new clicks aren&apos;t recorded until the allowance resets on the 1st.
          </p>
          <p className={cn(bodyClass, "mt-3")}>
            On Pro, iShortn checks your links&apos; destinations every day and emails you when one
            stops loading, for example when the file behind it was deleted. It can&apos;t tell when
            a file was switched to Restricted, because Google shows a sign-in page instead of an
            error.
          </p>
          <p className={cn(bodyClass, "mt-3")}>
            Schools, churches and registered nonprofits get{" "}
            <Link href="/solutions/churches-and-nonprofits" className={inlineLink}>
              20% off Pro
            </Link>{" "}
            for the first 12 months.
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

      <Faq faqs={driveFaqs} title="Quick answers" subtitle="About short links for Google Drive." />

      <RelatedReading
        links={livePostLinks([
          "qr-code-for-google-drive-file",
          "qr-codes-for-teachers",
          "how-to-track-link-clicks",
        ])}
      />

      <CTA
        title="Give your Drive file a short link"
        body={`Make a short link for any Drive file, Doc, Sheet or Slides deck, count every click and point it at a new file whenever you need to. ${freeLinks} links and ${freeClicks} tracked clicks a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
