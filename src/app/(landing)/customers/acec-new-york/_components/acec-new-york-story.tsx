import { testimonials } from "@/lib/copy/testimonials";
import { cn } from "@/lib/utils";

import { SiteIcon } from "../../../_components/site-icon";
import { cardClass, h1Class, leadClass, Section } from "../../../_components/site-primitives";

// The closing pull quote is the testimonial shown on the home and pricing pages.
const quote = testimonials.find((t) => t.id === "jen-waterbury-acec-ny");

/** The customer-approved story, hero to pull quote. Copy is final: don't reword it. */
export const AcecNewYorkStory = () => (
  <>
    <Section className="py-16 sm:py-24">
      <div className="flex flex-col items-center text-center">
        {/* oxlint-disable-next-line nextjs/no-img-element -- static image; the Worker has no image optimizer */}
        <img
          src="/images/customers/acec-new-york.png"
          alt="ACEC New York"
          width={237}
          height={36}
          className="h-9 w-auto"
        />
        <h1 className={cn(h1Class, "mt-8 max-w-[22ch]")}>
          How ACEC New York kept a year of link analytics on a nonprofit budget
        </h1>
        <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
          Customer story: ACEC New York, a nonprofit engineering association
        </p>
      </div>
    </Section>
    <Section className="py-16 sm:py-20">
      <article>
        <div className="site-prose mx-auto">
          <p>
            ACEC New York (the American Council of Engineering Companies of New York) is a nonprofit
            membership association for engineering firms in New York. Jen Waterbury, its
            Communications Manager, runs the association&apos;s links and QR codes. The team is
            small, and she&apos;s the only one who uses iShortn.
          </p>
          <p>
            ACEC New York has been on iShortn Pro since September 2025 and renewed for a second
            year. Over that time Jen has created 58 short links and 9 QR codes.
          </p>

          <h2>The challenge</h2>
          <p>
            Before iShortn, ACEC New York used Bitly. It stopped for two reasons. &ldquo;The
            subscription fees were unaffordable for a nonprofit,&rdquo; Jen says, &ldquo;and the
            free analytics available were not good.&rdquo;
          </p>
          <p>
            She needed history more than anything else. &ldquo;We specifically wanted to be able to
            look back months and see how many clicks per month a link received.&rdquo;
          </p>

          <h2>How ACEC New York uses iShortn</h2>
          <p>
            Jen uses iShortn &ldquo;for most links I share via social media captions.&rdquo; She
            says the links help her &ldquo;further gauge engagement,&rdquo; and they help
            &ldquo;drive registration for our events, share important news, etc.&rdquo;
          </p>
          <p>
            The link list in her account shows what that means in practice. Each issue of the
            association&apos;s newsletter, News Online, gets its own short link, and so does each
            Member Update. There are links for event pages such as the Winter Conference, the Fall
            Conference and the Engineering Resilience program, and for photo galleries, the annual
            report, scholarship pages and press coverage that mentions the association. The newest
            QR code points to the &ldquo;Join ACEC New York&rdquo; page.
          </p>
          <p>
            The account is still busy. In November 2026 alone Jen added links for the November News
            Online and Member Update, the 2027 EEA winners page and the &ldquo;Join ACEC New
            York&rdquo; page.
          </p>
          <p>
            She relies most on the basics. &ldquo;Shortening/tracking links and QR code
            creation.&rdquo;
          </p>

          <h2>The result</h2>
          <p>
            Jen now has the history she couldn&apos;t get on Bitly&apos;s free plan. &ldquo;Having
            one year of data is so helpful,&rdquo; she says.
          </p>
          <p>
            She&apos;s the only person at ACEC New York who uses iShortn, so the whole history sits
            in one account. She doesn&apos;t have to keep copies of it. &ldquo;Even if I don&apos;t
            export data regularly, I don&apos;t have to worry that we&apos;ll lose access to
            historical analytics, which is a relief.&rdquo;
          </p>
          <p>
            She says iShortn has both saved her time and shown her things she couldn&apos;t see
            before.
          </p>

          <h2>Who Jen would recommend it to</h2>
          <p>
            &ldquo;As a nonprofit membership organization, I&apos;d recommend iShortn to other
            associations. Many, like us, have small teams and small budgets, so finding reliable and
            affordable tools is a necessity. It helps us provide easy-to-use links and QR codes to
            our members, future members, sponsors, donors, and more.&rdquo;
          </p>

          <h2>In her words</h2>
        </div>

        {quote && (
          <figure
            className={cn(cardClass, "mx-auto mt-6 flex max-w-[70ch] flex-col gap-8 p-6 sm:p-10")}
          >
            <SiteIcon
              name="quote-filled"
              className="size-10 shrink-0 rotate-180 text-neutral-900"
            />
            <blockquote className="text-pretty font-title text-xl font-medium tracking-[-0.01em] text-neutral-900 sm:text-2xl">
              <p>&ldquo;{quote.quote}&rdquo;</p>
            </blockquote>
            <figcaption className="flex flex-col gap-4 text-base sm:flex-row sm:items-center sm:justify-between sm:text-sm">
              <div className="min-w-0">
                <div className="font-semibold text-neutral-900">{quote.name}</div>
                <div className="mt-0.5 text-neutral-600">
                  {quote.role}, {quote.company}
                </div>
              </div>
              {quote.logo && (
                // oxlint-disable-next-line nextjs/no-img-element -- static image; the Worker has no image optimizer
                <img
                  src={quote.logo}
                  alt=""
                  width={184}
                  height={28}
                  className="h-7 w-auto shrink-0 self-start sm:self-auto"
                  loading="lazy"
                />
              )}
            </figcaption>
          </figure>
        )}
      </article>
    </Section>
  </>
);
