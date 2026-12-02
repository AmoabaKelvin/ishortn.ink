import { IconSparklesFilled } from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { Paths } from "@/lib/constants/app";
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
  leadClass,
  Section,
} from "../_components/site-primitives";
import { UrlExpander } from "./url-expander";

import type { Metadata } from "next";

const description =
  "Paste a short link from Bitly, TinyURL or any shortener and see every redirect and the final page before you click, with a Google Safe Browsing check. Free.";

// Hourly, so the related blog post list follows its publish date.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "URL Expander: See Where a Short Link Goes",
  description,
  keywords: [
    "url expander",
    "link expander",
    "unshorten url",
    "short link checker",
    "where does this link go",
    "link checker",
  ],
  alternates: { canonical: "/url-expander" },
  openGraph: {
    title: "URL Expander: See Where a Short Link Goes | iShortn",
    description,
    type: "website",
    url: "/url-expander",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const codeClass = "font-mono text-neutral-900";

const statusCodes = [
  { codes: "301, 308", meaning: "Permanent redirect. The short link always sends people here." },
  {
    codes: "302, 303, 307",
    meaning:
      "Temporary redirect. Most shorteners use these so they can count the click, or so the owner can change the destination later.",
  },
  { codes: "200", meaning: "The final page. The chain ends here." },
  { codes: "404, 410", meaning: "The short link doesn't exist or was removed." },
];

const expanderFaqs = [
  {
    q: "What is a URL expander?",
    a: "A URL expander, or link expander, shows the full address behind a short link without opening it. It asks the shortener's server where the link points, follows every redirect and shows you the final page.",
  },
  {
    q: "Is the URL expander free?",
    a: "Yes. There's no account and no sign-up. You can expand 20 links every 10 minutes.",
  },
  {
    q: "Can I expand a Bitly or TinyURL link?",
    a: "Yes. The expander works with any shortener that uses a normal HTTP redirect, including Bitly, TinyURL, Rebrandly, Short.io, Dub, t.co and ishortn.ink.",
  },
  {
    q: "Does expanding a link count as a click?",
    a: "On iShortn links, no: we read the destination from our own database and don't record a visit. Other shorteners may count the request, because the expander has to ask their server where the link goes.",
  },
  {
    q: "Why does the link go somewhere different on my phone?",
    a: "Some short links send phones, countries or languages to different pages. The expander shows the route it got from our server, without a phone's user agent.",
  },
  {
    q: "Is there a quicker way for iShortn links?",
    a: "Yes. Add ! to the end of any iShortn short link, such as ishortn.ink/spring-sale!, to see its destination without being redirected.",
    body: (
      <>
        Yes. Add <code className={codeClass}>!</code> to the end of any iShortn short link, such as{" "}
        <code className={codeClass}>ishortn.ink/spring-sale!</code>, to see its destination without
        being redirected.
      </>
    ),
  },
  {
    q: "How do I report a dangerous iShortn link?",
    a: "Use the abuse report form at https://ishortn.ink/abuse. We review reports and block phishing and malware links.",
    body: (
      <>
        Use the{" "}
        <Link href="/abuse" className={inlineLink}>
          abuse report form
        </Link>
        . We review reports and block phishing and malware links.
      </>
    ),
  },
];

export default function UrlExpanderPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "URL Expander", url: "https://ishortn.ink/url-expander" },
        ])}
      />
      <JsonLd data={createFaqSchema(expanderFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn URL Expander",
          url: "https://ishortn.ink/url-expander",
          description,
          applicationCategory: "UtilitiesApplication",
        })}
      />
      <Header />

      {/* Hero + expander */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>Free tool</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>URL expander</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste a short link to see where it really goes. This free link expander follows each
            redirect for you and checks the final address with Google Safe Browsing, so you
            don&apos;t have to open the link to find out. No account needed.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <UrlExpander />
        </div>
      </Section>

      {/* How-to, how it works, safety, status codes, previews */}
      <Section>
        <div className={cn(cardClass, "mx-auto max-w-5xl p-6 sm:p-8")}>
          <h2 className={h3Class}>How to expand a short URL</h2>
          <ol className="mt-4 max-w-[70ch] list-decimal space-y-2 pl-5 marker:text-neutral-400">
            <li className={bodyClass}>
              Copy the short link. On a phone, press and hold the link and choose Copy. Don&apos;t
              tap it.
            </li>
            <li className={bodyClass}>Paste it into the box above and press Expand.</li>
            <li className={bodyClass}>
              Read the final destination at the top of the result. Below it, each step in the
              redirect chain shows its HTTP status code and address.
            </li>
          </ol>
          <p className={cn(bodyClass, "mt-4 max-w-[70ch]")}>
            It works for Bitly, TinyURL, Rebrandly, Short.io, Dub, t.co, ishortn.ink and any other
            shortener that uses a normal web redirect. You can expand 20 links every 10 minutes.
          </p>
        </div>
        <div className="mx-auto mt-4 grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>How it works</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Short links hide the real address until you open them. The expander asks the short
              link&apos;s server where it points and follows each redirect, up to 10 steps, giving
              each server 5 seconds to answer. It shows you every step and the final page, and never
              opens the page in your browser.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Is this short link safe?</h2>
            <p className={cn(bodyClass, "mt-3")}>
              The final address is checked against Google Safe Browsing, which lists known phishing
              and malware sites. &ldquo;No known threats&rdquo; means the address isn&apos;t on that
              list yet, not that it&apos;s safe: new scam pages appear every day. Look at the final
              domain. If it imitates a bank, a delivery company or a login page and you weren&apos;t
              expecting the message, don&apos;t open it.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>What the redirect steps mean</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Each step in the result shows the status code the server sent back. These are the ones
              you&apos;ll see most:
            </p>
            <table className="mt-4 w-full text-left text-base sm:text-sm">
              <caption className="sr-only">HTTP status codes in a redirect chain</caption>
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="py-3 pr-4 font-medium">
                    Code
                  </th>
                  <th scope="col" className="py-3 font-medium">
                    What it means
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {statusCodes.map((row) => (
                  <tr key={row.codes}>
                    <th
                      scope="row"
                      className="whitespace-nowrap py-3 pr-4 align-top font-mono font-normal tabular-nums text-neutral-900"
                    >
                      {row.codes}
                    </th>
                    <td className="py-3 align-top">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className={cn(bodyClass, "mt-4")}>
              A link that passes through several shorteners is a warning sign. Legitimate links
              rarely hop more than twice, and scammers chain shorteners to hide where a link ends
              up. Some pages also send you on with a meta refresh or a script instead of a redirect.
              When the final page has a meta refresh, the result tells you it may redirect again.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>Check a short link without a tool</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Some shorteners have their own preview, which helps if you&apos;re checking a link on
              a device where you can&apos;t paste it here.
            </p>
            <ul className="mt-4 list-disc space-y-3 pl-5 marker:text-neutral-400">
              <li className={bodyClass}>
                Bitly: add <code className={codeClass}>+</code> to the end of the link, for example{" "}
                <code className={cn(codeClass, "whitespace-nowrap")}>bit.ly/3gAa7d9+</code>. Bitly
                shows the destination instead of redirecting.
              </li>
              <li className={bodyClass}>
                TinyURL: add <code className={codeClass}>preview.</code> in front of the domain, for
                example{" "}
                <code className={cn(codeClass, "whitespace-nowrap")}>
                  preview.tinyurl.com/abc123
                </code>
                .
              </li>
              <li className={bodyClass}>
                iShortn: add <code className={codeClass}>!</code> to the end of the link, for
                example{" "}
                <code className={cn(codeClass, "whitespace-nowrap")}>ishortn.ink/spring-sale!</code>
                .
              </li>
              <li className={bodyClass}>
                On a phone: press and hold a link to see its address before you open it. That shows
                the short link, not where it ends up, so it helps less than the methods above.
              </li>
            </ul>
            <p className={cn(bodyClass, "mt-4")}>
              These previews show only the shortener&apos;s own next step. If that step is another
              short link, paste the original into the expander to see the whole chain.
            </p>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-5xl flex-wrap items-center justify-center gap-3">
          <ButtonLink variant="soft" href="/qr-code-generator">
            QR code generator
          </ButtonLink>
          <ButtonLink variant="soft" href="/utm-builder">
            UTM builder
          </ButtonLink>
          <ButtonLink variant="soft" href="/link-tracker">
            Link tracker
          </ButtonLink>
          <ButtonLink variant="soft" href="/abuse">
            Report a dangerous link
          </ButtonLink>
        </div>
      </Section>

      <Faq
        faqs={expanderFaqs}
        title="Quick answers"
        subtitle="About expanding links and what the safety check means."
      />

      <RelatedReading links={livePostLinks(["what-is-a-url-shortener", "bitly-link-hijacking"])} />

      <CTA
        title="Make short links people can trust"
        body="Anyone can add ! to the end of an iShortn link to see where it goes without opening it, and every new link is checked for phishing when it's created."
        primaryHref={Paths.Signup}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
