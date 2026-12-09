import {
  IconBuildingStore,
  IconCheck,
  IconChecklist,
  IconCreditCardFilled,
  IconFileSpreadsheet,
  IconHeartHandshake,
  IconInfoCircleFilled,
  IconLayoutList,
  IconQrcode,
  IconSwitchHorizontal,
  IconToolsKitchen2,
  IconUserFilled,
  IconUsersGroup,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { CUSTOM_DOMAIN_IMPORT_ALLOWANCE, PLAN_CAPS } from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_ANNUAL_USD, PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { createBreadcrumbSchema, createFaqSchema } from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { Faq } from "../../_components/faq";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import { count } from "../../_components/plan-row-values";
import { RelatedReading } from "../../_components/related-reading";
import {
  bodyClass,
  ButtonLink,
  cardClass,
  Eyebrow,
  h1Class,
  h2Class,
  h3Class,
  IconPlate,
  leadClass,
  panelClass,
  Section,
  SectionHeading,
  StepChip,
} from "../../_components/site-primitives";
import { EmailSetupButton } from "./email-setup-button";
import { PRO_SIGNUP_HREF, ULTRA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const pro = PLAN_CAPS.pro;
const usd = (amount: number) => `$${formatUsd(amount)}`;
const proMonthly = usd(PLAN_PRICES_USD.pro);
const ultraMonthly = usd(PLAN_PRICES_USD.ultra);
const proAnnual = usd(PLAN_PRICES_ANNUAL_USD.pro);
const ultraAnnual = usd(PLAN_PRICES_ANNUAL_USD.ultra);
const importAllowance = count(CUSTOM_DOMAIN_IMPORT_ALLOWANCE);

const description = `Send us your Bitly export, spreadsheet or Linktree. We connect your domain, import your links, make your QR codes and set up your team. Pro ${proMonthly}, Ultra ${ultraMonthly} a month.`;

export const metadata: Metadata = {
  title: "Team setup: we move your links and set up iShortn for you",
  description,
  alternates: { canonical: "/teams/setup" },
  openGraph: {
    title: "We'll set up iShortn for your team",
    description,
    type: "website",
    url: "/teams/setup",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const audiences: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "Teams leaving Bitly",
    body: "Your links sit on your own domain and some are printed on QR codes. We import Bitly's export without edits, keep your back-halves and Bitly's random codes on your domain, and scan one of your printed codes with you before you cancel Bitly.",
    icon: <IconSwitchHorizontal aria-hidden="true" />,
  },
  {
    title: "Agencies",
    body: "Put every client in one team workspace, with folders that only the right people can see. We set up each client's domain and a branded QR style you can reuse.",
    icon: <IconBuildingStore aria-hidden="true" />,
  },
  {
    title: "Businesses that print QR codes",
    body: "Menus, packaging, product manuals, posters. We make dynamic QR codes on your own domain, so you can change where a code points without reprinting it.",
    icon: <IconToolsKitchen2 aria-hidden="true" />,
  },
  {
    title: "Nonprofits, schools and churches",
    body: "Staff and volunteers make links for events, forms and donations under one name, each with their own login instead of a shared password.",
    icon: <IconHeartHandshake aria-hidden="true" />,
  },
  {
    title: "Teams moving off Linktree",
    body: "We import your Linktree links into a bio page on your own domain, next to your short links, with no iShortn branding.",
    icon: <IconLayoutList aria-hidden="true" />,
  },
  {
    title: "Teams starting from a spreadsheet",
    body: "If your links live in a sheet, send it as it is. We turn it into an import file and bring it in.",
    icon: <IconFileSpreadsheet aria-hidden="true" />,
  },
];

const setupItems: { title: string; body: string }[] = [
  {
    title: "Your domain.",
    body: "We send the exact DNS records for your domain, such as go.yourbrand.com, and wait with you until it shows Active. If your provider can't point a bare domain (GoDaddy is the usual one), we walk you through moving its DNS to Cloudflare's free plan.",
  },
  {
    title: "Your links.",
    body: "From a Bitly export, a CSV or a spreadsheet. Links on your own domain keep their exact address, so printed codes and old emails keep working. Titles come across as link names.",
  },
  {
    title: "Your QR codes.",
    body: "Your logo and colours, saved as a style your team can reuse, in PNG or SVG for print. Bulk batches come as a ZIP or a print-ready PDF.",
  },
  {
    title: "Your team.",
    body: "A team workspace, invites for each person as admin or member, and folders limited to the people who need them. Team workspaces are on Ultra.",
  },
  {
    title: "Your bio pages.",
    body: "Imported from Linktree or built from your list of links, on your own domain.",
  },
  {
    title: "Your reports.",
    body: "UTM defaults for your campaigns, and a weekly or monthly click report emailed to whoever needs it.",
  },
  {
    title: "A handover note.",
    body: "A short written checklist for your team: how to make a link, a QR code and a report.",
  },
];

const steps: { title: string; body: string }[] = [
  {
    title: "Email us what you have.",
    body: "Your current tool, roughly how many links, your domain and who needs access. The button below fills in the questions.",
  },
  {
    title: "We reply with a plan and a quote.",
    body: "It lists what we'll set up, the plan that fits, and the full price before you pay anything.",
  },
  {
    title: "You subscribe and give us access.",
    body: "You pay iShortn directly on the pricing page. On Ultra, you invite us to your team workspace as an admin. On Pro, you send us the files and we prepare everything for you to import.",
  },
  {
    title: "We set it up and you check it.",
    body: "We send a checklist of what we did. You open a few old links and scan a printed code.",
  },
  {
    title: "You remove our access.",
    body: "One click in Members when you're happy.",
  },
];

const plans = [
  {
    name: "Pro",
    price: `${proMonthly} a month, or ${proAnnual} a year`,
    fit: "For one person or a small team sharing one login.",
    features: [
      `${count(pro.linksLimit)} new links and ${count(pro.eventsLimit)} tracked clicks a month`,
      `${count(pro.domainLimit)} custom domains`,
      `A one-time allowance of ${importAllowance} links imported onto your own domains`,
      `${count(pro.bioPageLimit)} bio pages on your domain`,
      "Branded QR codes, CSV import, REST API",
    ],
    href: PRO_SIGNUP_HREF,
    cta: "Start with Pro",
  },
  {
    name: "Ultra",
    price: `${ultraMonthly} a month, or ${ultraAnnual} a year`,
    fit: "For teams where more than one person makes links.",
    features: [
      "Unlimited links, tracked clicks and custom domains",
      "Team workspaces with no limit on members, plus admin and member roles",
      "Folder permissions and UTM templates",
      "Unlimited bio pages and scheduled reports",
    ],
    href: ULTRA_SIGNUP_HREF,
    cta: "Start with Ultra",
  },
];

const exclusions = [
  "We don't build custom features or write code for one customer. If the product can't do something today, we'll tell you before you pay.",
  "Links on bit.ly itself can't keep their address, because that domain belongs to Bitly. We make a new short link for each one and send you the list.",
  "Bitly's export has no tags or click history, so those don't come across. Your analytics start from the first click on iShortn.",
  "We don't sign custom contracts or service-level agreements. You're on the same plan and terms as every other customer.",
];

const faqs: { q: string; a: string; body?: ReactNode }[] = [
  {
    q: "How much does setup cost?",
    a: "You pay the Pro or Ultra price. If your setup needs more than the list on this page, we'll say so in the quote, before you pay anything.",
  },
  {
    q: "Will my printed QR codes keep working?",
    a: "Yes, if they open an address on your own domain, such as go.yourbrand.com/menu. That address now redirects through iShortn. Codes that open a bit.ly address stay on Bitly. Scan one of your codes and look at the address to check.",
  },
  {
    q: "Do you need my password?",
    a: "No. On Ultra you invite us to your team workspace and remove us when we're done. On Pro you send us your files and we prepare them for you to import. We never ask for card details or passwords by email.",
  },
  {
    q: "Will my links stop working during the move?",
    a: "Links on your domain stop redirecting from the moment the DNS changes until the import finishes, usually a few minutes. We pick a quiet time with you, and putting your old DNS records back undoes the move.",
  },
  {
    q: "Can I do it myself instead?",
    a: "Yes. The Bitly migration guide, CSV import and Linktree import docs cover every step.",
    body: (
      <>
        Yes. The{" "}
        <Link href="/docs/migrate-from-bitly" className={inlineLink}>
          Bitly migration guide
        </Link>
        ,{" "}
        <Link href="/docs/bulk-import" className={inlineLink}>
          CSV import
        </Link>{" "}
        and{" "}
        <Link href="/docs/bio-pages" className={inlineLink}>
          Linktree import
        </Link>{" "}
        docs cover every step.
      </>
    ),
  },
  {
    q: "How many links can you move?",
    a: `On Ultra, there's no limit. On Pro, links on your own domain use a one-time allowance of ${importAllowance} imported links, and anything beyond that counts toward the ${count(pro.linksLimit)} new links a month.`,
  },
];

const relatedLinks = [
  { href: "/docs/migrate-from-bitly", label: "Move your links from Bitly, step by step" },
  { href: "/compare/bitly", label: "iShortn vs Bitly" },
  { href: "/solutions/agencies", label: "QR codes and short links for agencies" },
  { href: "/docs/teams", label: "Teams and workspaces" },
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

export default function TeamSetupPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "Team setup", url: "https://ishortn.ink/teams/setup" },
        ])}
      />
      <JsonLd data={createFaqSchema(faqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <Header />

      {/* Hero */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconUsersGroup aria-hidden="true" />}>Team setup</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>
            We&apos;ll set up iShortn for your team
          </h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Send us your Bitly export, a spreadsheet of links or your Linktree address. We connect
            your domain, bring your links across with the same addresses, make your QR codes and
            invite your team. You pay the normal plan price.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <EmailSetupButton position="hero" />
            <ButtonLink size="lg" variant="soft" href="/pricing">
              See plans and limits
            </ButtonLink>
          </div>
          <p className="mt-5 text-pretty text-sm text-neutral-500">
            Pro is {proMonthly} a month and Ultra is {ultraMonthly} a month, or {proAnnual} and{" "}
            {ultraAnnual} a year. You can cancel in one click.
          </p>
        </div>
      </Section>

      {/* Who this is for */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconUserFilled aria-hidden="true" />}>Who it&apos;s for</Eyebrow>
          }
          title="Who this is for"
        />
        <ul className="mx-auto mt-14 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {audiences.map((item) => (
            <li key={item.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <IconPlate>{item.icon}</IconPlate>
              <h3 className={cn(h3Class, "mt-6")}>{item.title}</h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{item.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      {/* What we set up */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconQrcode aria-hidden="true" />}>Setup</Eyebrow>}
          title="What we set up for you"
          subtitle="All of it uses the same features every iShortn customer has. You can change any of it yourself afterwards."
        />
        <ol className="mx-auto mt-14 max-w-3xl space-y-6">
          {setupItems.map((item, i) => (
            <li key={item.title} className="flex gap-4">
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <p className={bodyClass}>
                <strong className="font-medium text-neutral-900">{item.title}</strong> {item.body}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      {/* How it works */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconChecklist aria-hidden="true" />}>Steps</Eyebrow>}
          title="How it works"
        />
        <ol className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2 lg:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className={cn(cardClass, "p-6 sm:p-8")}>
              <StepChip>{String(i + 1).padStart(2, "0")}</StepChip>
              <h3 className={cn(h3Class, "mt-6")}>{step.title}</h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{step.body}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex justify-center">
          <EmailSetupButton position="how-it-works" />
        </div>
      </Section>

      {/* Plans */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconCreditCardFilled aria-hidden="true" />}>Plans</Eyebrow>}
          title="Which plan you need"
        />
        <div className="mx-auto mt-14 grid max-w-4xl gap-4 md:grid-cols-2">
          {plans.map((plan) => (
            <div key={plan.name} className={cn(cardClass, "flex flex-col p-6 sm:p-8")}>
              <h3 className={h3Class}>
                {plan.name}: {plan.price}
              </h3>
              <p className={cn(bodyClass, "mt-2 sm:text-sm")}>{plan.fit}</p>
              <CheckList items={plan.features} />
              <div className="mt-auto pt-8">
                <ButtonLink href={plan.href} prefetch={false}>
                  {plan.cta}
                </ButtonLink>
              </div>
            </div>
          ))}
        </div>
        <p className={cn(bodyClass, "mx-auto mt-6 max-w-4xl")}>
          The price is per account, not per person. Full limits are on the{" "}
          <Link href="/pricing" className={inlineLink}>
            pricing page
          </Link>
          .
        </p>
      </Section>

      {/* What setup doesn't include */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconInfoCircleFilled aria-hidden="true" />}>Not included</Eyebrow>
          }
          title="What setup doesn't include"
        />
        <ul
          className={cn(
            bodyClass,
            "mx-auto mt-14 max-w-3xl list-disc space-y-3 pl-5 marker:text-neutral-400",
          )}
        >
          {exclusions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Section>

      <Faq faqs={faqs} title="Quick answers" subtitle="About team setup." />

      <RelatedReading links={relatedLinks} />

      {/* Bottom CTA */}
      <Section className="px-3 py-3 sm:px-3 sm:py-3 xl:px-3">
        <div className={cn(panelClass, "relative overflow-hidden px-6 py-24 text-center sm:py-32")}>
          <div aria-hidden="true" className="site-tiles absolute inset-0" />
          <div className="relative">
            <h2 className={cn(h2Class, "mx-auto max-w-[20ch]")}>Tell us what you&apos;re moving</h2>
            <p className={cn(leadClass, "mx-auto mt-5 max-w-[52ch]")}>
              Your current tool, your domain and who needs access. We&apos;ll reply with a plan and
              the full price.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <EmailSetupButton position="bottom" />
              <ButtonLink size="lg" variant="soft" href="/pricing">
                See plans and limits
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      <Footer />
    </main>
  );
}
