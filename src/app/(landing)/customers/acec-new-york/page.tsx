import { JsonLd } from "@/components/seo/json-ld";
import { createArticleSchema, createBreadcrumbSchema } from "@/lib/seo/structured-data";
import "@/styles/site-content.css";

import { CTA } from "../../_components/cta";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import { AcecNewYorkStory } from "./_components/acec-new-york-story";

import type { Metadata } from "next";

const PATH = "/customers/acec-new-york";
const PAGE_URL = `https://ishortn.ink${PATH}`;
const PUBLISHED_ON = "2026-12-02";

const title = "How ACEC New York kept a year of link analytics on a nonprofit budget";
const description =
  "ACEC New York, a nonprofit engineering association, moved from Bitly to iShortn Pro for affordable link tracking and a year of click history.";

export const metadata: Metadata = {
  // Absolute: the title already names the brand, so skip the root `%s | iShortn` template.
  title: { absolute: title },
  description,
  alternates: { canonical: PATH },
  openGraph: {
    title,
    description,
    type: "article",
    publishedTime: PUBLISHED_ON,
    url: PATH,
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function AcecNewYorkCustomerStoryPage() {
  const articleSchema = {
    ...createArticleSchema({
      title,
      description,
      url: PAGE_URL,
      datePublished: PUBLISHED_ON,
      dateModified: PUBLISHED_ON,
      author: "iShortn",
    }),
    author: { "@type": "Organization", name: "iShortn", url: "https://ishortn.ink" },
  };
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", url: "https://ishortn.ink" },
    { name: "ACEC New York customer story", url: PAGE_URL },
  ]);

  return (
    <main>
      <Header />

      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <AcecNewYorkStory />

      <CTA />
      <Footer />
    </main>
  );
}
