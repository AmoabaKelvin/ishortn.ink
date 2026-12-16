import { Link } from "next-view-transitions";

import { solutionList } from "@/lib/seo/solutions";

import { SiteIcon, type SiteIconName } from "./site-icon";
import { Section, Wordmark } from "./site-primitives";

const columns: { title: string; links: { label: string; href: string; lang?: string }[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "QR code generator", href: "/qr-code-generator" },
      { label: "QR code generator with logo", href: "/qr-code-generator/logo" },
      { label: "QR code for multiple links", href: "/qr-code-generator/multiple-links" },
      { label: "vCard QR code generator", href: "/qr-code-generator/vcard" },
      { label: "Wi-Fi QR code generator", href: "/qr-code-generator/wifi" },
      { label: "Bulk QR code generator", href: "/qr-code-generator/bulk" },
      { label: "UTM builder", href: "/utm-builder" },
      { label: "URL expander", href: "/url-expander" },
      { label: "Link tracker", href: "/link-tracker" },
      { label: "QR code tracker", href: "/qr-code-tracker" },
      { label: "Google review QR code", href: "/google-review-qr-code" },
      { label: "Instagram link shortener", href: "/instagram-link-shortener" },
      { label: "TikTok link shortener", href: "/tiktok-link-shortener" },
      { label: "YouTube link shortener", href: "/youtube-link-shortener" },
      { label: "Google Drive link shortener", href: "/google-drive-link-shortener" },
      { label: "Chrome extension", href: "/extension" },
      { label: "WhatsApp link generator", href: "/whatsapp-link-generator" },
      {
        label: "Gerador de link WhatsApp (PT-BR)",
        href: "/gerador-de-link-whatsapp",
        lang: "pt-BR",
      },
      { label: "Pemendek link (Bahasa Indonesia)", href: "/pemendek-link", lang: "id" },
      { label: "Pricing", href: "/pricing" },
      { label: "Changelog", href: "/changelog" },
      { label: "API docs", href: "/docs/api" },
      { label: "Open dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Solutions",
    links: [
      ...solutionList.map((solution) => ({
        label: solution.footerLabel,
        href: `/solutions/${solution.slug}`,
      })),
      { label: "All solutions", href: "/solutions" },
    ],
  },
  {
    title: "Compare",
    links: [
      { label: "vs Bitly", href: "/compare/bitly" },
      { label: "vs TinyURL", href: "/compare/tinyurl" },
      { label: "vs Rebrandly", href: "/compare/rebrandly" },
      { label: "vs Short.io", href: "/compare/short-io" },
      { label: "vs Dub", href: "/compare/dub" },
      { label: "vs Linktree", href: "/compare/linktree" },
      { label: "vs Beacons", href: "/compare/beacons" },
      { label: "vs Carrd", href: "/compare/carrd" },
      { label: "Open-source shorteners", href: "/open-source-url-shortener" },
      { label: "All comparisons", href: "/compare" },
    ],
  },
  {
    title: "Resources",
    links: [
      { label: "Blog", href: "/blog" },
      { label: "Docs", href: "/docs" },
      { label: "Support", href: "mailto:support@ishortn.ink" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "Report abuse", href: "/abuse" },
    ],
  },
];

const socials: { label: string; href: string; icon: SiteIconName }[] = [
  { label: "iShortn on X", href: "https://x.com/ishortn_ink", icon: "brand-x" },
  {
    label: "iShortn on LinkedIn",
    href: "https://www.linkedin.com/company/ishortn",
    icon: "brand-linkedin",
  },
  { label: "GitHub", href: "https://github.com/AmoabaKelvin/ishortn.ink", icon: "brand-github" },
  { label: "Email support", href: "mailto:support@ishortn.ink", icon: "mail" },
];

// Directories that list the free tools in exchange for a followed link back; both check for it.
const listings = [
  {
    href: "https://twelve.tools",
    src: "https://twelve.tools/badge0-white.svg",
    alt: "Featured on Twelve Tools",
    width: 119,
    height: 32,
  },
  {
    href: "https://nologin.tools",
    src: "https://nologin.tools/badges/flat.svg",
    alt: "NoLogin Verified",
    title: "Verified by NoLoginTools.org",
    width: 118,
    height: 20,
  },
];

const isExternal = (href: string) => href.startsWith("http") || href.startsWith("mailto:");

/** `listedOn` adds the directory badges; only the free no-signup tool pages pass it. */
export const Footer = ({ listedOn = false }: { listedOn?: boolean }) => {
  return (
    <footer>
      <Section className="py-16 sm:py-20">
        <div className="grid gap-x-8 gap-y-14 xl:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
          <div>
            <Link href="/" aria-label="Homepage">
              <Wordmark className="text-2xl" />
            </Link>
            <p className="mt-5 max-w-[36ch] text-pretty text-base text-neutral-700 sm:text-sm">
              Short links, QR codes, and link-in-bio pages with analytics you can actually read.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <ul className="flex items-center gap-1">
                {socials.map((social) => (
                  <li key={social.label}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="grid size-9 place-items-center rounded-lg text-neutral-700 hover:bg-neutral-950/5 hover:text-neutral-900"
                    >
                      <SiteIcon name={social.icon} className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-8 text-base text-neutral-600 sm:text-sm">
              © {new Date().getFullYear()} iShortn. Built by{" "}
              <a
                href="https://twitter.com/kelamoaba"
                target="_blank"
                rel="noopener noreferrer"
                className="text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900"
              >
                Amoaba Kelvin
              </a>
              .
            </p>

            {listedOn && (
              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
                <p className="text-base text-neutral-600 sm:text-sm">Listed on</p>
                <ul className="flex flex-wrap items-center gap-3">
                  {listings.map((listing) => (
                    <li key={listing.href}>
                      <a
                        href={listing.href}
                        target="_blank"
                        rel="noopener"
                        title={listing.title}
                        className="block rounded-lg"
                      >
                        {/* oxlint-disable-next-line nextjs/no-img-element -- third-party badge the directory checks for; the Worker has no image optimizer */}
                        <img
                          src={listing.src}
                          alt={listing.alt}
                          width={listing.width}
                          height={listing.height}
                          loading="lazy"
                          decoding="async"
                          className="block"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:grid-cols-5"
          >
            {columns.map((column) => (
              <div key={column.title}>
                <h3 className="font-title text-base font-semibold text-neutral-900">
                  {column.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {isExternal(link.href) ? (
                        <a
                          href={link.href}
                          target={link.href.startsWith("http") ? "_blank" : undefined}
                          rel={link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="text-base font-normal text-neutral-700 hover:text-neutral-900 sm:text-[0.9375rem]"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <Link
                          href={link.href}
                          hrefLang={link.lang}
                          lang={link.lang}
                          className="text-base font-normal text-neutral-700 hover:text-neutral-900 sm:text-[0.9375rem]"
                        >
                          {link.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </Section>
    </footer>
  );
};
