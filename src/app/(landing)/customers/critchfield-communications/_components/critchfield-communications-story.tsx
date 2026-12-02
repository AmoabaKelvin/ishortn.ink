import { testimonials } from "@/lib/copy/testimonials";
import { cn } from "@/lib/utils";

import { SiteIcon } from "../../../_components/site-icon";
import { cardClass, h1Class, leadClass, Section } from "../../../_components/site-primitives";

// The closing pull quote is the testimonial shown on the home and pricing pages.
const quote = testimonials.find((t) => t.id === "jade-critchfield-critchfield-communications");

/** The customer-approved story, hero to pull quote. Copy is final: don't reword it. */
export const CritchfieldCommunicationsStory = () => (
  <>
    <Section className="py-16 sm:py-24">
      <div className="flex flex-col items-center text-center">
        {/* oxlint-disable-next-line nextjs/no-img-element -- static image; the Worker has no image optimizer */}
        <img
          src="/images/customers/critchfield-communications.png"
          alt="Critchfield Communications"
          width={256}
          height={278}
          className="h-20 w-auto"
        />
        <h1 className={cn(h1Class, "mt-8 max-w-[22ch]")}>
          How a one-person agency shows nonprofit clients which print and newsletter ads work
        </h1>
        <p className={cn(leadClass, "mt-5 max-w-[52ch]")}>
          Customer story: Critchfield Communications, Akron, Ohio
        </p>
      </div>
    </Section>
    <Section className="py-16 sm:py-20">
      <article>
        <div className="site-prose mx-auto">
          <p>
            Critchfield Communications is a marketing, public relations and content agency in Akron,
            Ohio. Jade Critchfield, its owner, runs it on her own. Most of her clients are
            nonprofits, and she plans their social media, advertising and print deliverables.
          </p>
          <p>
            Jade has used iShortn since January 2026 and has been on Pro since April. In that time
            she has created 137 tracked links for client campaigns.
          </p>

          <h2>The challenge</h2>
          <p>
            Jade mainly used Bitly before. She switched on price. &ldquo;My clients are mainly
            non-profits and our budgets aren&apos;t big, so we needed a tool that would give us
            customizable, trackable links for a decent price,&rdquo; she says.
          </p>
          <p>
            Her own budget matters too. &ldquo;I&apos;m also a small, one-person agency, so I need
            to be tactful with what resources I get.&rdquo;
          </p>
          <p>
            The harder problem was proof. A lot of what nonprofits pay for doesn&apos;t report back
            on its own: brochures, rack cards and ads in other organizations&apos; email
            newsletters. Without a trackable link, it becomes very difficult to see if print tactics
            are working to draw in an audience.
          </p>

          <h2>How Critchfield Communications uses iShortn</h2>
          <p>
            In a normal week Jade makes &ldquo;custom links for social media posts or for making a
            custom link to track ROI on advertisements.&rdquo;
          </p>
          <p>
            Every piece gets its own link, named by month and channel. A month of social posts might
            have a link for each week&apos;s schedule and one for each event. Each newsletter ad,
            website banner and print ad gets its own link as well. At least 25 of her links are for
            print pieces such as rack cards, flyers, posters and magazine ads, and 9 are for ads in
            third-party email newsletters.
          </p>
          <p>
            For print, she turns the short links into QR codes. &ldquo;We use these links for QR
            codes for print deliverables, which has been a huge help in figuring out if our print
            tactics are working or not.&rdquo;
          </p>
          <p>
            What she relies on most is &ldquo;the link tracking and seeing how many people clicked
            on the link during any point in time.&rdquo; Her links have recorded more than 6,000
            clicks since March.
          </p>

          <h2>The result</h2>
          <p>
            iShortn hasn&apos;t saved Jade time, and she says so. What it gave her is evidence.
            &ldquo;This has given me data that I couldn&apos;t previously show clients,&rdquo; she
            says. &ldquo;I can show them if a certain brochure worked well or if an email ad in a
            third-party newsletter performed well without the publication giving me their digital
            reporting.&rdquo;
          </p>
          <p>
            Pro keeps her click history, so she can hold a new campaign up against similar ones from
            earlier in the year. &ldquo;I like that with premium I can make as many links as I want
            and the data is always there so I can look back and compare it to similar campaigns done
            that year,&rdquo; she says.
          </p>
          <p>
            That history now feeds her planning for the year. &ldquo;This has been crucial to my
            annual planning in evaluating how or if we should switch gears in our print and digital
            advertising.&rdquo;
          </p>
          <p>
            On paying for Pro as a one-person agency, she&apos;s clear. &ldquo;I&apos;d definitely
            say it&apos;s been worth it.&rdquo;
          </p>

          <h2>Who Jade would recommend it to</h2>
          <p>
            &ldquo;I think iShortn is a great tool for small businesses, agencies and non-profits
            who want a link tracking tool to get a sense on if their advertising and marketing
            efforts are actually paying off rather than just guessing.&rdquo;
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
                  width={256}
                  height={278}
                  className="h-12 w-auto shrink-0 self-start sm:self-auto"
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
