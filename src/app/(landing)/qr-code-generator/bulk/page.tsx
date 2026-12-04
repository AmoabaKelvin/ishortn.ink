import {
  IconArmchair,
  IconBox,
  IconBulbFilled,
  IconCodeDots,
  IconFileSpreadsheet,
  IconId,
  IconLayoutGridFilled,
  IconStackFilled,
  IconTicket,
  IconTool,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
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
import { BulkQrCta } from "./bulk-qr-cta";
import { BulkQrGenerator } from "./bulk-qr-generator";
import {
  BULK_QR_MAX_CONTENT_LENGTH,
  BULK_QR_MAX_FILE_BYTES,
  BULK_QR_MAX_ROWS,
  BULK_QR_PNG_SIZE,
} from "./utils";

import type { IconCard } from "../../whatsapp-link-generator/icon-card-grid";
import type { Metadata } from "next";

const PATH = "/qr-code-generator/bulk";
// Bump when the page copy changes; shown on the page and sent as dateModified.
const UPDATED_ON = "2026-12-04";

const count = (value: number) => value.toLocaleString("en-US");
const pro = PLAN_CAPS.pro;
const ultra = PLAN_CAPS.ultra;
const perMonth = (price: number) => `$${formatUsd(price)} a month`;
const batchLimit = (limit: number | undefined, unit: string) =>
  limit === undefined ? "No limit" : `${count(limit)} ${unit}`;
const domains = (limit: number | undefined) =>
  limit === undefined ? "Yes, unlimited" : `Yes, up to ${count(limit)} domains`;
const proLinks = pro.linksLimit === undefined ? "unlimited" : count(pro.linksLimit);

const updatedOn = new Date(UPDATED_ON).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const description = `iShortn's free bulk QR code generator turns a CSV, an Excel export or a pasted list into up to ${count(BULK_QR_MAX_ROWS)} static QR codes. One ZIP with a PNG and an SVG for every row, named from your file. No sign-up.`;

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free Bulk QR Code Generator: CSV to ZIP, No Sign-Up",
  description,
  keywords: [
    "bulk qr code generator",
    "bulk qr code generator free",
    "batch qr code generator",
    "bulk qr code generator from csv",
    "bulk qr code generator from excel",
    "qr code generator csv",
    "multiple qr codes at once",
    "bulk qr code generator no sign up",
    "qr codes from csv to zip",
  ],
  alternates: { canonical: PATH },
  openGraph: {
    title: "Free Bulk QR Code Generator: CSV to ZIP, No Sign-Up | iShortn",
    description,
    type: "website",
    url: PATH,
  },
};

const steps = [
  "Put one link per row in a spreadsheet. Add a name column if you want the files named, such as table-01 or SKU-1042.",
  "Save it as CSV (in Excel: File, Save As, CSV UTF-8; in Google Sheets: File, Download, Comma-separated values) and drop it above. Or copy the column and paste it into the list box.",
  "Check the preview for skipped rows, pick a colour and add your logo if you like.",
  "Download the ZIP. Every row has a PNG for screens and documents and an SVG for print, plus index.csv to match each file to its link.",
];

const csvExample = `url,name
https://example.com/menu,table-01
https://example.com/menu?table=2,table-02
https://example.com/products/1042,SKU-1042`;

const csvRules = [
  <>
    <CsvColumn>url</CsvColumn> holds what each code opens. <CsvColumn>link</CsvColumn>,{" "}
    <CsvColumn>content</CsvColumn>, <CsvColumn>text</CsvColumn> and <CsvColumn>data</CsvColumn> work
    too.
  </>,
  <>
    <CsvColumn>name</CsvColumn> sets the file name. <CsvColumn>title</CsvColumn> or{" "}
    <CsvColumn>alias</CsvColumn> work too. Without it, files are named by row number, and repeated
    names are made unique.
  </>,
  "No header? The first column is used, and a first row that starts with a link counts as data.",
  "Semicolon-separated files, the kind Excel saves in countries that use a decimal comma, are read too. So are UTF-8 files with or without a BOM.",
  `Up to ${BULK_QR_MAX_FILE_BYTES / 1024 / 1024} MB and ${count(BULK_QR_MAX_ROWS)} codes per file. Blank rows are ignored. Rows with an empty link cell, and cells longer than ${BULK_QR_MAX_CONTENT_LENGTH} characters, are skipped and listed in the preview.`,
  "A domain without https, like example.com/menu, becomes an https link. Anything else is encoded as plain text.",
  <>
    The same <CsvColumn>url</CsvColumn>, <CsvColumn>alias</CsvColumn> and{" "}
    <CsvColumn>title</CsvColumn> columns work in the CSV import of an iShortn account, so one file
    can also make dynamic codes later.
  </>,
];

function CsvColumn({ children }: { children: string }) {
  return <code className="font-mono text-neutral-900">{children}</code>;
}

const inlineLinkClass =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const uses: IconCard[] = [
  {
    title: "Product labels and packaging",
    body: (
      <>
        One code per product or SKU, each opening its own page. See{" "}
        <Link href="/blog/qr-code-on-product-packaging" className={inlineLinkClass}>
          QR codes on product packaging
        </Link>
        .
      </>
    ),
    icon: <IconBox aria-hidden="true" />,
  },
  {
    title: "Tables, rooms and seats",
    body: "A code for every table, hotel room or seat, named so the printer knows which goes where.",
    icon: <IconArmchair aria-hidden="true" />,
  },
  {
    title: "Business cards for a team",
    body: (
      <>
        One code per person from a staff list. See{" "}
        <Link href="/blog/qr-code-on-business-cards" className={inlineLinkClass}>
          QR codes on business cards
        </Link>
        .
      </>
    ),
    icon: <IconId aria-hidden="true" />,
  },
  {
    title: "Event badges and tickets",
    body: "A code per attendee or session from your registration export.",
    icon: <IconTicket aria-hidden="true" />,
  },
  {
    title: "Equipment and asset tags",
    body: (
      <>
        Codes that open each machine&apos;s manual or{" "}
        <Link href="/blog/sds-qr-code" className={inlineLinkClass}>
          safety data sheet
        </Link>
        .
      </>
    ),
    icon: <IconTool aria-hidden="true" />,
  },
];

const planRows: { label: string; values: [string, string, string] }[] = [
  {
    label: "Price",
    values: ["Free, no account", perMonth(PLAN_PRICES_USD.pro), perMonth(PLAN_PRICES_USD.ultra)],
  },
  {
    label: "Codes per batch",
    values: [
      count(BULK_QR_MAX_ROWS),
      batchLimit(pro.bulkQrBatchLimit, "per CSV import"),
      batchLimit(ultra.bulkQrBatchLimit, "per CSV import"),
    ],
  },
  { label: "Edit the link after printing", values: ["No", "Yes", "Yes"] },
  { label: "Scan counts by day, country and device", values: ["No", "Yes", "Yes"] },
  {
    label: "Saved style with your logo",
    values: ["Logo per batch", "Yes, as a preset", "Yes, as a preset"],
  },
  {
    label: "Your own domain on the codes",
    values: ["No", domains(pro.domainLimit), domains(ultra.domainLimit)],
  },
  {
    label: "Files",
    values: [
      "PNG and SVG in a ZIP",
      "PNG and SVG in a ZIP, named by alias",
      "PNG and SVG in a ZIP, named by alias",
    ],
  },
];

const proBatch =
  pro.bulkQrBatchLimit === undefined ? "any number of" : `up to ${count(pro.bulkQrBatchLimit)}`;

const bulkFaqs = [
  {
    q: "How do I make multiple QR codes at once?",
    a: `Put your links in a list or a CSV file, paste or upload it above, and download the ZIP. You get a PNG and an SVG for every row, up to ${count(BULK_QR_MAX_ROWS)} per batch.`,
  },
  {
    q: "Can I make bulk QR codes from Excel?",
    a: "Yes. Save the sheet as CSV (File, Save As, CSV UTF-8) and upload it, or copy the column of links and paste it into the list box.",
  },
  {
    q: "Do the codes have a watermark or a scan limit?",
    a: "No. Each code holds your link or text directly, with no iShortn branding and nothing between the scan and your page, so there's no scan limit and nothing to renew.",
  },
  {
    q: "What columns does the CSV need?",
    a: "Just one, with your links. Name it url, or leave out the header and put the links in the first column. Add a name column to choose the file names. The CSV format section above has an example.",
  },
  {
    q: "How are the files named?",
    a: "From the name, title or alias column if your file has one, otherwise by row number. index.csv in the ZIP lists every file next to its content.",
  },
  {
    q: "Is it free, and do the codes expire?",
    a: "It's free and needs no account. The codes are static, so they never expire and keep working even if you never visit iShortn again.",
  },
  {
    q: "Is my list uploaded anywhere?",
    a: "No. The codes and the ZIP are made in your browser. Your list and logo aren't sent to our servers.",
  },
  {
    q: "Can I add my logo to every code?",
    a: "Yes. Add a PNG or JPEG logo and it's placed in the middle of every code in the batch. Test-scan a few before printing, especially small ones.",
  },
  {
    q: "Can I edit the codes or track scans later?",
    a: "Not these ones. Static codes hold the link itself. For codes you can change after printing and scan counts per code, upload the same CSV to an iShortn Pro or Ultra account with Also create QR codes ticked.",
  },
  {
    q: "How many codes can I make?",
    a: `Up to ${count(BULK_QR_MAX_ROWS)} per batch here, and you can run as many batches as you like. In an iShortn account, a CSV import makes ${proBatch} dynamic codes per file on Pro and has no limit on Ultra.`,
  },
];

export default function BulkQrCodeGeneratorPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "QR Code Generator", url: "https://ishortn.ink/qr-code-generator" },
          { name: "Bulk QR Code Generator", url: `https://ishortn.ink${PATH}` },
        ])}
      />
      <JsonLd data={createFaqSchema(bulkFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "Bulk QR Code Generator",
          url: `https://ishortn.ink${PATH}`,
          description,
          dateModified: UPDATED_ON,
        })}
      />
      <Header />

      {/* Hero + generator */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconFileSpreadsheet aria-hidden="true" />}>
            Bulk QR code generator
          </Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>Free bulk QR code generator</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            iShortn&apos;s bulk QR code generator is free and needs no account. Upload a CSV or
            paste a list of up to {count(BULK_QR_MAX_ROWS)} links, then download one ZIP with a{" "}
            {BULK_QR_PNG_SIZE} px PNG and an SVG for every row, named from your file. The codes are
            static, so they never expire and have no scan limit. Your list never leaves your
            browser.
          </p>
          <p className="mt-4 text-sm text-neutral-600">
            Updated <time dateTime={UPDATED_ON}>{updatedOn}</time>
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <BulkQrGenerator />
          <QrTypeLinks current={PATH} />
        </div>
      </Section>

      {/* How to */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>How it works</Eyebrow>}
          title="How to make QR codes in bulk"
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

      {/* CSV format */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconCodeDots aria-hidden="true" />}>CSV format</Eyebrow>}
          title="What the CSV file should look like"
        />
        <div className="mx-auto mt-14 max-w-3xl">
          <p className={bodyClass}>
            A header row is optional. With one, the generator reads these columns, in any case:
          </p>
          <pre className={cn(cardClass, "mt-6 overflow-x-auto p-5 sm:p-6")}>
            <code className="font-mono text-sm text-neutral-900">{csvExample}</code>
          </pre>
          <ul className={cn(bodyClass, "mt-8 list-disc space-y-3 pl-5")}>
            {csvRules.map((rule, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- fixed list
              <li key={i}>{rule}</li>
            ))}
          </ul>
        </div>
      </Section>

      {/* Uses */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconLayoutGridFilled aria-hidden="true" />}>Ideas</Eyebrow>}
          title="What people make in bulk"
        />
        <IconCardGrid items={uses} />
      </Section>

      {/* Static or dynamic */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconStackFilled aria-hidden="true" />}>Static or dynamic</Eyebrow>
          }
          title="Static codes or codes you can change later?"
        />
        <div className="mx-auto mt-8 max-w-4xl">
          <p className={cn(leadClass, "mx-auto max-w-[60ch] text-center")}>
            The codes from this page are static. Each one holds its link directly, so it can&apos;t
            be edited or tracked once it&apos;s printed. If a page moves, those codes break and you
            reprint them. For labels, packaging and anything that stays in use for months, make the
            batch dynamic instead. Each code then opens a short link that you can point somewhere
            else later, and every scan is counted.
          </p>
          <div className={cn(cardClass, "mt-14 overflow-x-auto")}>
            <table className="w-full min-w-[40rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    <span className="sr-only">Feature</span>
                  </th>
                  {["This page", "iShortn Pro", "iShortn Ultra"].map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="whitespace-nowrap px-5 py-4 font-medium sm:px-6"
                    >
                      {column}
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
                      // oxlint-disable-next-line react/no-array-index-key -- fixed columns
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
            In your dashboard, open the menu next to New Link, choose Upload CSV and tick Also
            create QR codes. Each row becomes a short link with its own QR code. Each link counts
            toward your monthly allowance, which is {proLinks} new links on Pro.
          </p>
          <div className="mt-6">
            <ButtonLink variant="soft" href="/pricing">
              Compare plans
            </ButtonLink>
          </div>
          <p className="mt-6 text-sm text-neutral-600">
            On the Free plan you can make up to {FREE_QR_CODE_LIMIT} dynamic QR codes one at a time.
            Creating them from a CSV needs Pro or Ultra.
          </p>
        </div>
      </Section>

      <Faq faqs={bulkFaqs} title="Quick answers" subtitle="About making QR codes in bulk." />

      <RelatedReading
        links={livePostLinks([
          "qr-code-on-product-packaging",
          "qr-code-on-business-cards",
          "how-to-track-qr-code-scans",
        ])}
      />

      <BulkQrCta />
      <Footer />
    </main>
  );
}
