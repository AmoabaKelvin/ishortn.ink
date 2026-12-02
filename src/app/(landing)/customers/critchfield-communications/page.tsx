import { JsonLd } from "@/components/seo/json-ld";
import { createArticleSchema, createBreadcrumbSchema } from "@/lib/seo/structured-data";
import "@/styles/site-content.css";

import { CTA } from "../../_components/cta";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import { CritchfieldCommunicationsStory } from "./_components/critchfield-communications-story";

import type { Metadata } from "next";

const PATH = "/customers/critchfield-communications";
const PAGE_URL = `https://ishortn.ink${PATH}`;
const PUBLISHED_ON = "2026-12-02";

const title = "How a one-person agency shows nonprofit clients which print and newsletter ads work";
const description =
  "Critchfield Communications, a one-person agency for nonprofits, moved from Bitly to iShortn Pro to track print, social and newsletter ads and plan each year from real click data.";

export const metadata: Metadata = {
  // Absolute: keep the approved headline as-is, without the root `%s | iShortn` template.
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

export default function CritchfieldCommunicationsCustomerStoryPage() {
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
    { name: "Critchfield Communications customer story", url: PAGE_URL },
  ]);

  return (
    <main>
      <Header />

      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />

      <CritchfieldCommunicationsStory />

      <CTA />
      <Footer />
    </main>
  );
}
