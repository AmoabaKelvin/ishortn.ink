import {
  IconBasketFilled,
  IconChartAreaLineFilled,
  IconCreditCardFilled,
  IconLayoutListFilled,
  IconQrcode,
  IconBulbFilled,
  IconShieldCheckFilled,
  IconSparklesFilled,
  IconWorldFilled,
} from "@tabler/icons-react";
import { Link } from "next-view-transitions";

import { JsonLd } from "@/components/seo/json-ld";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { HELD_VISIT_RETENTION_DAYS, PLAN_CAPS } from "@/lib/billing/plans";
import { isPostLive } from "@/lib/blog";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";
import { createBreadcrumbSchema, createFaqSchema } from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";

import { CheckList } from "../_components/cta";
import { Faq } from "../_components/faq";
import { Footer } from "../_components/footer";
import { Header } from "../_components/header";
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
import { IconCardGrid } from "../whatsapp-link-generator/icon-card-grid";
import { PRICING_HREF, SIGNUP_HREF } from "./utils";

import type { IconCard } from "../whatsapp-link-generator/icon-card-grid";
import type { Metadata } from "next";

// Indonesian page for online sellers and Shopee / TikTok Shop affiliates. Like the pt-BR WhatsApp
// page, the outermost element declares the language (next.config.js adds Content-Language) and the
// shared header and footer stay in English.

const inlineLinkClass =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

// Billing is in USD; the rupiah figure is a guide only. Rate checked 16 December 2026.
const IDR_PER_USD = 16_600;

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const count = (value: number | undefined) =>
  value === undefined ? "Tanpa batas" : value.toLocaleString("id-ID");
const proPrice = `$${PLAN_PRICES_USD.pro}/bulan`;
const proPriceIdr = `sekitar Rp${Math.round((PLAN_PRICES_USD.pro * IDR_PER_USD) / 1000)} ribu`;

const description = `Buat link pendek untuk produk Shopee, TikTok Shop dan WhatsApp dengan domain toko Anda sendiri, lalu lihat jumlah klik tiap link. Ada paket gratis; Pro mulai ${proPrice}.`;

// Hourly, so a related blog post scheduled for a future date shows up on that day.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Pemendek link dengan domain toko sendiri, gratis untuk mulai",
  description,
  keywords: [
    "pemendek link",
    "pemendek link gratis",
    "pemendek link custom domain",
    "shortlink domain sendiri",
    "pemendek link shopee",
    "link affiliate shopee pendek",
    "link tiktok shop pendek",
  ],
  alternates: {
    canonical: "/pemendek-link",
    languages: { id: "/pemendek-link" },
  },
  openGraph: {
    title: "Pemendek link dengan domain toko sendiri | iShortn",
    description,
    type: "website",
    url: "/pemendek-link",
    locale: "id_ID",
  },
};

// A component, not a string, so the date-gated guide link is checked at render time rather than
// at module load.
function QrCodeCardBody() {
  return (
    <>
      Paket Gratis berisi {FREE_QR_CODE_LIMIT} QR code dinamis yang tidak kedaluwarsa. Cetak di
      kemasan atau etalase, lalu ganti tujuannya kapan saja.
      {isPostLive("cara-membuat-barcode-wa") && (
        <>
          {" "}
          Panduan:{" "}
          <Link href="/blog/cara-membuat-barcode-wa" className={inlineLinkClass}>
            Cara membuat barcode WA untuk jualan
          </Link>
          .
        </>
      )}
    </>
  );
}

const features: IconCard[] = [
  {
    title: "Klik untuk tiap link Shopee, TikTok dan WhatsApp",
    body: "Buat satu link untuk tiap produk atau tempat Anda berbagi. Lihat klik per hari, perangkat dan sumbernya, termasuk klik dari browser bawaan TikTok.",
    icon: <IconChartAreaLineFilled aria-hidden="true" />,
  },
  {
    title: "QR code gratis",
    body: <QrCodeCardBody />,
    icon: <IconQrcode aria-hidden="true" />,
  },
  {
    title: "Bio page gratis",
    body: `Satu halaman untuk bio Instagram atau TikTok yang memuat link toko Anda. Paket Gratis berisi ${count(free.bioPageLimit)} bio page dengan ${count(free.bioLinkBlocksPerPageLimit)} blok link.`,
    icon: <IconLayoutListFilled aria-hidden="true" />,
  },
  {
    title: "Domain sendiri di Pro",
    body: `Link seperti link.tokoanda.com/promo, bukan alamat orang lain. Pro mendukung hingga ${count(pro.domainLimit)} domain atau subdomain.`,
    icon: <IconWorldFilled aria-hidden="true" />,
  },
];

const steps: { title: string; body: string }[] = [
  {
    title: "Daftar gratis",
    body: "Buat akun dalam satu menit, tanpa kartu kredit.",
  },
  {
    title: "Tempel link produk",
    body: "Tempel link Shopee, TikTok Shop, link afiliasi atau chat WhatsApp, lalu pilih akhiran yang mudah dibaca seperti /sepatu-promo. Di paket Gratis, akhiran minimal 6 karakter.",
  },
  {
    title: "Bagikan dan pantau",
    body: "Pasang di bio, deskripsi video, grup WhatsApp atau kemasan, lalu lihat link mana yang paling banyak diklik.",
  },
];

const planRows: { label: string; free: string; pro: string }[] = [
  { label: "Harga", free: "Rp0", pro: `${proPrice} (${proPriceIdr})` },
  { label: "Link baru per bulan", free: count(free.linksLimit), pro: count(pro.linksLimit) },
  { label: "Klik tercatat per bulan", free: count(free.eventsLimit), pro: count(pro.eventsLimit) },
  { label: "QR code dinamis", free: count(FREE_QR_CODE_LIMIT), pro: count(pro.qrCodeLimit) },
  { label: "Bio page", free: count(free.bioPageLimit), pro: count(pro.bioPageLimit) },
  {
    label: "Blok link per bio page",
    free: count(free.bioLinkBlocksPerPageLimit),
    pro: count(pro.bioLinkBlocksPerPageLimit),
  },
  { label: "Domain sendiri", free: "Tidak", pro: `Hingga ${count(pro.domainLimit)}` },
];

const faqs = [
  {
    q: "Apakah iShortn gratis?",
    a: `Ya. Paket Gratis berisi ${count(free.linksLimit)} link baru dan ${count(free.eventsLimit)} klik tercatat per bulan, ${FREE_QR_CODE_LIMIT} QR code dinamis, serta ${count(free.bioPageLimit)} bio page dengan ${count(free.bioLinkBlocksPerPageLimit)} blok link. Tidak perlu kartu kredit. Statistik di paket Gratis menampilkan ${free.analyticsRangeLimitDays} hari terakhir.`,
  },
  {
    q: "Bisakah link pendek memakai domain toko saya sendiri?",
    a: `Bisa, di paket Pro (${proPrice}, ${proPriceIdr}). Tambahkan domain atau subdomain seperti link.tokoanda.com, atur DNS-nya sesuai petunjuk di dashboard, lalu semua link baru bisa memakai domain itu. Pro mendukung hingga ${count(pro.domainLimit)} domain.`,
  },
  {
    q: "Apakah boleh dipakai untuk link afiliasi Shopee dan TikTok Shop?",
    a: "Link iShortn adalah pengalihan (redirect) standar. Pengunjung langsung dibawa ke halaman produk, dan alamat Shopee atau TikTok Shop yang asli terlihat di browser. Tujuan link tidak disamarkan, jadi sejalan dengan aturan program afiliasi marketplace yang melarang penyamaran link. Tetap baca syarat program afiliasi Anda.",
  },
  {
    q: "Bagaimana cara melihat jumlah klik per link?",
    a: "Setiap link punya statistiknya sendiri: klik per hari, perangkat, browser dan sumber klik. Buat link terpisah untuk Shopee, TikTok dan WhatsApp, lalu bandingkan di dashboard.",
  },
  {
    q: "Apa yang terjadi jika kuota klik bulanan habis?",
    a: `Link tetap berfungsi dan pengunjung tetap diarahkan. Di paket Gratis, hingga ${count(free.heldEventsLimit)} klik tambahan per bulan tetap dicatat tetapi disembunyikan selama ${HELD_VISIT_RETENTION_DAYS} hari, lalu muncul di statistik saat Anda upgrade ke Pro atau Ultra. Di paket Pro, klik baru tidak tercatat sampai kuota diatur ulang setiap tanggal 1.`,
  },
  {
    q: "Metode pembayaran apa yang bisa dipakai?",
    a: "Kartu kredit atau debit, Google Pay dan PayPal. Tagihan dalam dolar AS, dan bank Anda mengonversinya ke rupiah. QRIS dan dompet digital lokal belum tersedia.",
  },
];

export default function PemendekLinkPage() {
  return (
    <div lang="id">
      <div lang="en" className="contents">
        <Header />
      </div>
      <main>
        <JsonLd
          data={createBreadcrumbSchema([
            { name: "Beranda", url: "https://ishortn.ink" },
            { name: "Pemendek link", url: "https://ishortn.ink/pemendek-link" },
          ])}
        />
        <JsonLd data={createFaqSchema(faqs.map((f) => ({ question: f.q, answer: f.a })))} />

        {/* Hero */}
        <Section className="py-16 sm:py-24">
          <div className="flex flex-col items-center text-center">
            <Eyebrow icon={<IconBasketFilled aria-hidden="true" />}>Untuk penjual online</Eyebrow>
            <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>
              Pemendek link dengan domain toko sendiri
            </h1>
            <p className={cn(leadClass, "mt-5 max-w-[56ch]")}>
              Ubah link produk Shopee, TikTok Shop dan WhatsApp menjadi link pendek seperti
              link.tokoanda.com/promo, lalu lihat berapa orang yang mengeklik tiap link. Mulai
              dengan paket Gratis, atau pakai domain sendiri dengan Pro mulai {proPrice} (
              {proPriceIdr}).
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink size="lg" href={SIGNUP_HREF}>
                Daftar gratis
              </ButtonLink>
              <ButtonLink size="lg" variant="soft" href={PRICING_HREF}>
                Lihat harga
              </ButtonLink>
            </div>
            <CheckList
              items={["Paket gratis selamanya", "Tanpa kartu kredit", "Batalkan kapan saja"]}
              className="mt-8"
            />
          </div>
        </Section>

        {/* Features */}
        <Section>
          <SectionHeading
            eyebrow={<Eyebrow icon={<IconSparklesFilled aria-hidden="true" />}>Fitur</Eyebrow>}
            title="Yang Anda dapat"
            subtitle="Link pendek, statistik klik, QR code dan bio page dalam satu akun."
          />
          <IconCardGrid items={features} />
        </Section>

        {/* How it works */}
        <Section>
          <SectionHeading
            eyebrow={<Eyebrow icon={<IconBulbFilled aria-hidden="true" />}>Cara pakai</Eyebrow>}
            title="Tiga langkah ke link pertama"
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

        {/* Affiliate rules and payment */}
        <Section>
          <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
            <div className={cn(cardClass, "p-6 sm:p-8")}>
              <IconPlate>
                <IconShieldCheckFilled aria-hidden="true" />
              </IconPlate>
              <h2 className={cn(h3Class, "mt-6")}>Pengalihan standar, aman untuk afiliasi</h2>
              <p className={cn(bodyClass, "mt-3")}>
                Link iShortn adalah pengalihan (redirect) biasa. Pengunjung langsung dibawa ke
                halaman produk, dan alamat Shopee atau TikTok Shop yang asli terlihat di browser.
                Tujuan link tidak disamarkan, jadi sejalan dengan aturan afiliasi marketplace yang
                melarang penyamaran link.
              </p>
              <p className={cn(bodyClass, "mt-3")}>
                Panduan langkah demi langkah:{" "}
                <Link
                  href="/blog/cara-bikin-shortlink-domain-sendiri-affiliate-shopee"
                  className={inlineLinkClass}
                >
                  Cara bikin shortlink dengan domain sendiri untuk affiliate Shopee
                </Link>
                .
              </p>
              {isPostLive("cara-menambahkan-link-di-bio-tiktok") && (
                <p className={cn(bodyClass, "mt-3")}>
                  Untuk link di profil TikTok:{" "}
                  <Link
                    href="/blog/cara-menambahkan-link-di-bio-tiktok"
                    className={inlineLinkClass}
                  >
                    Cara menambahkan link di bio TikTok
                  </Link>
                  .
                </p>
              )}
            </div>
            <div className={cn(cardClass, "p-6 sm:p-8")}>
              <IconPlate>
                <IconCreditCardFilled aria-hidden="true" />
              </IconPlate>
              <h2 className={cn(h3Class, "mt-6")}>Pembayaran</h2>
              <p className={cn(bodyClass, "mt-3")}>
                Bayar dengan kartu kredit atau debit, Google Pay atau PayPal. Tagihan dalam dolar
                AS. QRIS dan dompet digital lokal belum tersedia.
              </p>
            </div>
          </div>
        </Section>

        {/* Plans */}
        <Section>
          <SectionHeading
            eyebrow={<Eyebrow icon={<IconCreditCardFilled aria-hidden="true" />}>Paket</Eyebrow>}
            title="Gratis untuk mulai, Pro untuk domain sendiri"
            subtitle="Naik ke Pro hanya jika Anda butuh domain toko atau kuota lebih besar."
          />
          <div className="mx-auto mt-14 max-w-3xl">
            <div className={cn(cardClass, "overflow-x-auto")}>
              <table className="w-full text-left text-base sm:text-sm">
                <thead className="text-neutral-900">
                  <tr className="border-b border-neutral-950/[0.07]">
                    <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                      <span className="sr-only">Fitur</span>
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                      Gratis
                    </th>
                    <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                      Pro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                  {planRows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                        {row.label}
                      </th>
                      <td className="px-5 py-4 tabular-nums sm:px-6">{row.free}</td>
                      <td className="px-5 py-4 tabular-nums sm:px-6">{row.pro}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-pretty text-sm text-neutral-600">
              Harga dalam rupiah hanya perkiraan; tagihan dalam dolar AS. Lihat semua paket,
              termasuk Ultra, di halaman harga.
            </p>
          </div>
        </Section>

        <Faq
          faqs={faqs}
          eyebrow="Tanya jawab"
          title="Pertanyaan yang sering diajukan"
          subtitle="Yang paling sering ditanyakan penjual online tentang iShortn."
        />

        {/* Closing call to action */}
        <Section>
          <SectionHeading
            title="Link pendek, QR code dan statistik klik di satu tempat"
            subtitle="Buat akun gratis dalam satu menit. Dashboard saat ini dalam bahasa Inggris."
            actions={
              <>
                <ButtonLink href={SIGNUP_HREF}>Daftar gratis</ButtonLink>
                <ButtonLink variant="soft" href={PRICING_HREF}>
                  Lihat harga
                </ButtonLink>
              </>
            }
          />
        </Section>
      </main>
      <div lang="en" className="contents">
        <Footer />
      </div>
    </div>
  );
}
