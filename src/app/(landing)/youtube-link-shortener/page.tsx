import {
  IconBrandYoutubeFilled,
  IconBulbFilled,
  IconClockFilled,
  IconCreditCardFilled,
  IconDeviceMobileFilled,
  IconEyeFilled,
  IconInfoCircleFilled,
  IconLinkFilled,
  IconMapPinFilled,
  IconShieldCheckFilled,
  IconUserFilled,
  IconVideoFilled,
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
import { socialPlanRows } from "../_components/social-plan-rows";
import { CAMPAIGN, CTA_SIGNUP_HREF } from "./utils";

import type { Metadata } from "next";
import type { ReactNode } from "react";

const free = PLAN_CAPS.free;
const pro = PLAN_CAPS.pro;
const freeLinks = count(free.linksLimit);
const freeClicks = count(free.eventsLimit);
const freeQr = count(free.qrCodeLimit);

const description =
  "Shorten YouTube video, channel and playlist links. See every click by country, device and source, and point the link at a new video without changing it.";

// YouTube Help: "Sharing links with your audiences" (where links are clickable, Shorts included).
const YOUTUBE_LINKS_HELP_URL = "https://support.google.com/youtube/answer/13748639";
// YouTube Help: "Manage your YouTube channel's profile" (channel links, up to 14).
const YOUTUBE_PROFILE_HELP_URL = "https://support.google.com/youtube/answer/2657964";

// Hourly, so the related blog post list follows its publish dates.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Free YouTube Link Shortener for Videos and Channels",
  description,
  keywords: [
    "youtube link shortener",
    "youtube url shortener",
    "shorten youtube link",
    "youtube video link shortener",
    "youtube channel link shortener",
    "short link for youtube",
  ],
  alternates: { canonical: "/youtube-link-shortener" },
  openGraph: {
    title: "Free YouTube Link Shortener for Videos and Channels | iShortn",
    description,
    type: "website",
    url: "/youtube-link-shortener",
  },
};

const inlineLink =
  "font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-4 hover:decoration-neutral-900";

const linkRules: { place: string; clickable: string; todo: string }[] = [
  {
    place: "Channel profile links",
    clickable: "Yes, up to 14. The first one shows next to the Subscribe button.",
    todo: "Put your main short link first, then change where it goes from your dashboard.",
  },
  {
    place: "Long-form video descriptions and comments",
    clickable: "Yes, once your channel has access to advanced features",
    todo: "Give each video its own short link so you can see which video sent the clicks.",
  },
  {
    place: "Shorts descriptions and comments",
    clickable: "No. YouTube shows them as plain text.",
    todo: "Show a short, readable link on screen or say it out loud, and point people to your channel links.",
  },
  {
    place: "Related video link on a Short",
    clickable: "Yes, to another YouTube video",
    todo: "Use it to send Shorts viewers to a longer video.",
  },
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
    body: "The site or app the click came from, when it sends one. Clicks that arrive from youtube.com show as YouTube, separate from your newsletter or a QR code.",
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
  "Copy a video link from Share on YouTube, or your channel or playlist address. Paste it above and click Shorten for YouTube.",
  "Create a free account, or sign in. Your first link is made as soon as your account is ready. After that, the link editor opens with your link filled in.",
  "Pick a readable ending if you like, such as isht.app/sourdough-101. On the Free plan, endings are at least 6 characters.",
  `Add it to your channel links or a video description. Every short link also has a QR code you can download as PNG or SVG. The Free plan includes ${freeQr} QR codes.`,
];

const youtubeFaqs = [
  {
    q: "Does YouTube have its own link shortener?",
    a: "Yes, for videos. Share gives you a youtu.be link, and on a computer you can tick Start at to add a start time. That link always opens the same video, and YouTube doesn't show how many people opened that particular link. An iShortn link counts its clicks and can point somewhere else later.",
  },
  {
    q: "Can I put a clickable link in a YouTube Short?",
    a: "Not in the description or comments. YouTube's help page says URLs there aren't clickable, to cut down on spam and scams, and a short link doesn't change that. A Short can link to another YouTube video through the related video link. For a website, use your channel links, or show a short link on screen.",
  },
  {
    q: "How many links can I add to my YouTube channel?",
    a: "Up to 14. The first one shows on your channel next to the Subscribe button, and the rest appear when someone taps to see more. Add them in YouTube Studio under Customization, then Profile, then Links.",
  },
  {
    q: "Why aren't the links in my video description clickable?",
    a: "YouTube only makes external links in long-form descriptions clickable for channels with access to advanced features. Check your channel's access in YouTube Studio.",
  },
  {
    q: "Can I change which video my short link opens?",
    a: "Yes, on every plan. Edit the link's destination in your dashboard and paste the new video's link. The short link, its QR code and its click history stay the same.",
  },
  {
    q: "Will the link open in the YouTube app?",
    a: "iShortn sends people to the normal YouTube address. Whether that opens the YouTube app or the browser depends on the visitor's phone and settings, the same as with the long link.",
  },
  {
    q: "Does it work for channels, playlists, Shorts and timestamps?",
    a: "Yes. Any youtube.com or youtu.be address works, including @handle channel links, playlist links, Shorts and links with a start time.",
  },
  {
    q: "Is it free?",
    a: `Yes. The Free plan includes ${freeLinks} new short links, ${freeClicks} tracked clicks and ${freeQr} QR codes, with no credit card. Pro adds ${count(pro.linksLimit)} links a month, ${count(pro.eventsLimit)} tracked clicks, custom domains and passwords on links.`,
  },
];

export default function YoutubeLinkShortenerPage() {
  return (
    <main>
      <JsonLd
        data={createBreadcrumbSchema([
          { name: "Home", url: "https://ishortn.ink" },
          { name: "YouTube Link Shortener", url: "https://ishortn.ink/youtube-link-shortener" },
        ])}
      />
      <JsonLd data={createFaqSchema(youtubeFaqs.map((f) => ({ question: f.q, answer: f.a })))} />
      <JsonLd
        data={createWebApplicationSchema({
          name: "iShortn YouTube Link Shortener",
          url: "https://ishortn.ink/youtube-link-shortener",
          description,
          applicationCategory: "BusinessApplication",
        })}
      />
      <Header />

      {/* Hero + form */}
      <Section className="py-16 sm:py-24">
        <div className="flex flex-col items-center text-center">
          <Eyebrow icon={<IconBrandYoutubeFilled aria-hidden="true" />}>Free for YouTube</Eyebrow>
          <h1 className={cn(h1Class, "mt-5 max-w-[20ch]")}>YouTube link shortener</h1>
          <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
            Paste a YouTube video, channel or playlist link and get a short one, like
            isht.app/sourdough-101. Put it in a description, on a poster or in a QR code, or say it
            at the end of a Short. Every click shows up in your dashboard, and you can point the
            link at a newer video without sharing a new one. The Free plan covers {freeLinks} new
            links and {freeClicks} tracked clicks a month.
          </p>
        </div>
        <div className="mt-12 sm:mt-14">
          <SocialLinkShortenerForm platform="YouTube" campaign={CAMPAIGN} />
        </div>
      </Section>

      {/* Where links work on YouTube */}
      <Section>
        <SectionHeading
          eyebrow={
            <Eyebrow icon={<IconInfoCircleFilled aria-hidden="true" />}>YouTube rules</Eyebrow>
          }
          title="Where links are clickable on YouTube"
          subtitle="Some places on YouTube turn a link into something people can tap. Others show it as plain text, and Shorts are where most people get caught."
        />
        <div className="mx-auto mt-14 max-w-4xl">
          <div className={cn(cardClass, "overflow-x-auto")}>
            <table className="w-full min-w-[36rem] text-left text-base sm:text-sm">
              <thead className="text-neutral-900">
                <tr className="border-b border-neutral-950/[0.07]">
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Place
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    Clickable link?
                  </th>
                  <th scope="col" className="px-5 py-4 font-medium sm:px-6">
                    What to do
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                {linkRules.map((row) => (
                  <tr key={row.place} className="align-top">
                    <th scope="row" className="px-5 py-4 font-normal text-neutral-900 sm:px-6">
                      {row.place}
                    </th>
                    <td className="px-5 py-4 sm:px-6">{row.clickable}</td>
                    <td className="px-5 py-4 sm:px-6">{row.todo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-pretty text-sm text-neutral-500">
            From YouTube Help,{" "}
            <a href={YOUTUBE_LINKS_HELP_URL} rel="noopener noreferrer" className={inlineLink}>
              &ldquo;Sharing links with your audiences&rdquo;
            </a>{" "}
            and{" "}
            <a href={YOUTUBE_PROFILE_HELP_URL} rel="noopener noreferrer" className={inlineLink}>
              &ldquo;Manage your YouTube channel&apos;s profile&rdquo;
            </a>
            . YouTube says it made Shorts links non-clickable &ldquo;to reduce spam and scam
            attempts&rdquo;. Checked 11 December 2026.
          </p>
        </div>
      </Section>

      {/* youtu.be or a short link */}
      <Section>
        <div className="mx-auto grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>When youtu.be is enough</h2>
            <p className={cn(bodyClass, "mt-3")}>
              YouTube&apos;s Share button already gives you a short youtu.be link. If you just need
              a video link that fits in a message, use that. It always opens the same video, and it
              can&apos;t tell you how many people opened that particular link.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h2 className={h3Class}>When you need more than youtu.be</h2>
            <p className={cn(bodyClass, "mt-3")}>
              Use an iShortn link when you want to know where your viewers come from, or when the
              link has to outlast the video. A name like isht.app/sourdough-101 is easier to read
              out than an 11-character video ID. You can count clicks from each newsletter, poster
              or podcast mention, and switch the link to a re-upload later. It also works for
              channels and playlists, and for pages that aren&apos;t on YouTube at all.
            </p>
          </div>
        </div>
      </Section>

      {/* Recorded fields */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconEyeFilled aria-hidden="true" />}>Analytics</Eyebrow>}
          title="What you see for each click"
          subtitle="iShortn counts the click when someone opens your short link, then sends them on to YouTube."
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

      {/* Videos */}
      <Section>
        <SectionHeading
          eyebrow={<Eyebrow icon={<IconVideoFilled aria-hidden="true" />}>Videos</Eyebrow>}
          title="One link for every new video"
        />
        <div className="mx-auto mt-14 grid max-w-5xl gap-4 md:grid-cols-2">
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h3 className={h3Class}>Point one link at your latest video</h3>
            <p className={cn(bodyClass, "mt-3")}>
              You can&apos;t swap the file behind a YouTube video. If you upload a fixed version, it
              gets a new address. Put one short link in your channel links, your email signature or
              a printed card, then edit its destination each time you publish, and everyone who has
              the link opens the newest video. The short link and its click history stay the same.
              Editing the destination works on every plan.
            </p>
          </div>
          <div className={cn(cardClass, "p-6 sm:p-8")}>
            <h3 className={h3Class}>Promoting a website from a Short</h3>
            <p className={cn(bodyClass, "mt-3")}>
              Links in Shorts descriptions and comments don&apos;t work, and a short link won&apos;t
              change that. What it gives you is a link people can remember and type. Show
              isht.app/sourdough-101 on screen or say it at the end, and the dashboard counts
              everyone who types it in. For print, turn it into a{" "}
              <Link href="/qr-code-tracker" className={inlineLink}>
                QR code
              </Link>
              . To check where someone else&apos;s short link goes before you open it, paste it into
              the free{" "}
              <Link href="/url-expander" className={inlineLink}>
                URL expander
              </Link>
              .
            </p>
          </div>
        </div>
      </Section>

      {/* One link, several places */}
      <Section>
        <div className={cn(cardClass, "mx-auto max-w-3xl p-6 sm:p-8")}>
          <h2 className={h3Class}>Need more than one link?</h2>
          <p className={cn(bodyClass, "mt-3")}>
            Point your first channel link at an iShortn bio page. That one link then opens a page
            with your shop, your newsletter, your other socials and anything else, each one tracked.
            A bio page can also embed a YouTube video. On the Free plan you get{" "}
            {count(free.bioPageLimit)} bio page with {count(free.bioLinkBlocksPerPageLimit)} link
            blocks and {count(free.bioEmbedBlocksPerPageLimit)} video or music embed. Pro gives{" "}
            {count(pro.bioPageLimit)} pages with as many links as you need, removes the &ldquo;Made
            with iShortn&rdquo; badge and lets the page run on your own domain.
          </p>
          <div className="mt-6">
            <ButtonLink variant="soft" href="/solutions/creators">
              See link in bio for creators
            </ButtonLink>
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
                {socialPlanRows.map((row) => (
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
            On Pro you can also put a password on a link, and get an email when a link reaches a
            click count you choose, up to {count(pro.milestonesPerLinkLimit)} counts per link.
          </p>
          <p className={cn(bodyClass, "mt-3")}>
            Shortening links for another platform? See the{" "}
            <Link href="/tiktok-link-shortener" className={inlineLink}>
              TikTok link shortener
            </Link>{" "}
            and the{" "}
            <Link href="/instagram-link-shortener" className={inlineLink}>
              Instagram link shortener
            </Link>
            .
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

      <Faq faqs={youtubeFaqs} title="Quick answers" subtitle="About short links for YouTube." />

      <RelatedReading
        links={livePostLinks([
          "qr-code-for-youtube-video",
          "short-links-social-media-marketing",
          "how-to-track-link-clicks",
        ])}
      />

      <CTA
        title="Give your YouTube videos a short link"
        body={`Make a short link for any video, channel or playlist, count every click and point it at your newest video whenever you publish. ${freeLinks} links and ${freeClicks} tracked clicks a month on the Free plan.`}
        primaryHref={CTA_SIGNUP_HREF}
        primaryLabel="Create a free account"
      />
      <Footer listedOn />
    </main>
  );
}
