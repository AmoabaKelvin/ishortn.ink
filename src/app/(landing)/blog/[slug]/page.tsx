import { IconArticleFilled, IconChevronLeft } from "@tabler/icons-react";
import { Link } from "next-view-transitions";
import { notFound } from "next/navigation";

import { JsonLd } from "@/components/seo/json-ld";
import { getAllPosts, getPostBySlug, getRelatedPosts } from "@/lib/blog";
import {
  createArticleSchema,
  createBreadcrumbSchema,
  createFaqSchema,
} from "@/lib/seo/structured-data";
import { cn } from "@/lib/utils";
import "@/styles/site-content.css";

import { CTA } from "../../_components/cta";
import { Footer } from "../../_components/footer";
import { Header } from "../../_components/header";
import {
  bodyClass,
  ButtonLink,
  cardClass,
  Eyebrow,
  h1Class,
  h3Class,
  leadClass,
  Section,
  SectionHeading,
} from "../../_components/site-primitives";

import type { Metadata } from "next";

// Rebuild hourly so posts scheduled with a future `date` appear on that day without a deploy.
export const revalidate = 3600;

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// og:locale for the post languages in use; a tag missing here omits og:locale.
const OG_LOCALES = new Map([["id", "id_ID"]]);

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Post Not Found" };
  }

  const postPath = `/blog/${slug}`;
  const ogLocale = post.lang ? OG_LOCALES.get(post.lang) : undefined;

  return {
    title: post.seoTitle ?? post.title,
    description: post.description,
    keywords: post.tags,
    authors: [{ name: post.author }],
    // Non-English posts declare their language, as /pemendek-link does.
    ...(post.lang && {
      alternates: { canonical: postPath, languages: { [post.lang]: postPath } },
    }),
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
      tags: post.tags,
      url: `https://ishortn.ink/blog/${slug}`,
      ...(ogLocale && { locale: ogLocale }),
      // A cover image replaces the post's generated card (opengraph-image.tsx).
      ...(post.image && { images: [post.image] }),
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      ...(post.image && { images: [post.image] }),
    },
  };
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    // Frontmatter dates are UTC days; a server west of UTC would otherwise show the day before.
    timeZone: "UTC",
  });
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = await getRelatedPosts(slug, 3);
  const primaryTag = post.tags[0];
  // Both are YYYY-MM-DD, so string order is date order.
  const updated = post.updated !== undefined && post.updated > post.date ? post.updated : null;

  const articleSchema = createArticleSchema({
    title: post.title,
    description: post.description,
    url: `https://ishortn.ink/blog/${slug}`,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: post.author,
    image: post.image,
  });

  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Home", url: "https://ishortn.ink" },
    { name: "Blog", url: "https://ishortn.ink/blog" },
    { name: post.title, url: `https://ishortn.ink/blog/${slug}` },
  ]);

  return (
    <main>
      <Header />

      <JsonLd data={articleSchema} />
      <JsonLd data={breadcrumbSchema} />
      {post.faqs.length >= 2 && <JsonLd data={createFaqSchema(post.faqs)} />}

      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconArticleFilled aria-hidden="true" />}>{primaryTag ?? "Blog"}</Eyebrow>
          <h1 lang={post.lang} className={cn(h1Class, "mt-5 max-w-[24ch]")}>
            {post.title}
          </h1>
          <p lang={post.lang} className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            {post.description}
          </p>
          <p className="mt-6 text-base text-neutral-600 sm:text-sm">
            {post.author}
            <span aria-hidden="true"> · </span>
            {updated ? (
              <time dateTime={updated} title={`Published ${formatDate(post.date)}`}>
                Updated {formatDate(updated)}
              </time>
            ) : (
              <time dateTime={post.date}>{formatDate(post.date)}</time>
            )}
            <span aria-hidden="true"> · </span>
            {post.readingTime} min read
          </p>
          {post.tags.length > 0 && (
            <ul lang={post.lang} className="mt-5 flex flex-wrap justify-center gap-2">
              {post.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full bg-neutral-950/[0.06] px-2.5 py-0.5 text-sm font-medium text-neutral-800"
                >
                  {tag}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      <Section className="py-16 sm:py-20">
        <article
          lang={post.lang}
          className="site-prose mx-auto"
          dangerouslySetInnerHTML={{ __html: post.htmlContent }}
        />
        <div className="mx-auto mt-14 max-w-[70ch]">
          <ButtonLink href="/blog" variant="soft" arrow={false} className="pl-2.5">
            <IconChevronLeft aria-hidden="true" className="size-4 shrink-0 opacity-70" />
            All articles
          </ButtonLink>
        </div>
      </Section>

      {relatedPosts.length > 0 && (
        <Section>
          <SectionHeading title="Keep reading" />
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedPosts.map((relatedPost) => (
              <Link
                key={relatedPost.slug}
                href={`/blog/${relatedPost.slug}`}
                className={cn(cardClass, "flex flex-col p-6 hover:bg-neutral-50")}
              >
                <p className="text-sm text-neutral-600">
                  <time dateTime={relatedPost.date}>{formatDate(relatedPost.date)}</time>
                  <span aria-hidden="true"> · </span>
                  {relatedPost.readingTime} min read
                </p>
                <h3 className={cn(h3Class, "mt-3 text-balance")}>{relatedPost.title}</h3>
                <p className={cn(bodyClass, "mt-2 line-clamp-3")}>{relatedPost.description}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <CTA />
      <Footer />
    </main>
  );
}
