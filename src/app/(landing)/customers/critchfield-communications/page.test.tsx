import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { CritchfieldCommunicationsStory } from "./_components/critchfield-communications-story";
import { metadata } from "./page";

// The customer approved this copy word for word; one entry per block, in page order.
const APPROVED_COPY = [
  "How a one-person agency shows nonprofit clients which print and newsletter ads work",
  "Customer story: Critchfield Communications, Akron, Ohio",
  "Critchfield Communications is a marketing, public relations and content agency in Akron, Ohio. Jade Critchfield, its owner, runs it on her own. Most of her clients are nonprofits, and she plans their social media, advertising and print deliverables.",
  "Jade has used iShortn since January 2026 and has been on Pro since April. In that time she has created 137 tracked links for client campaigns.",
  "The challenge",
  'Jade mainly used Bitly before. She switched on price. "My clients are mainly non-profits and our budgets aren\'t big, so we needed a tool that would give us customizable, trackable links for a decent price," she says.',
  'Her own budget matters too. "I\'m also a small, one-person agency, so I need to be tactful with what resources I get."',
  "The harder problem was proof. A lot of what nonprofits pay for doesn't report back on its own: brochures, rack cards and ads in other organizations' email newsletters. Without a trackable link, it becomes very difficult to see if print tactics are working to draw in an audience.",
  "How Critchfield Communications uses iShortn",
  'In a normal week Jade makes "custom links for social media posts or for making a custom link to track ROI on advertisements."',
  "Every piece gets its own link, named by month and channel. A month of social posts might have a link for each week's schedule and one for each event. Each newsletter ad, website banner and print ad gets its own link as well. At least 25 of her links are for print pieces such as rack cards, flyers, posters and magazine ads, and 9 are for ads in third-party email newsletters.",
  'For print, she turns the short links into QR codes. "We use these links for QR codes for print deliverables, which has been a huge help in figuring out if our print tactics are working or not."',
  'What she relies on most is "the link tracking and seeing how many people clicked on the link during any point in time." Her links have recorded more than 6,000 clicks since March.',
  "The result",
  'iShortn hasn\'t saved Jade time, and she says so. What it gave her is evidence. "This has given me data that I couldn\'t previously show clients," she says. "I can show them if a certain brochure worked well or if an email ad in a third-party newsletter performed well without the publication giving me their digital reporting."',
  'Pro keeps her click history, so she can hold a new campaign up against similar ones from earlier in the year. "I like that with premium I can make as many links as I want and the data is always there so I can look back and compare it to similar campaigns done that year," she says.',
  'That history now feeds her planning for the year. "This has been crucial to my annual planning in evaluating how or if we should switch gears in our print and digital advertising."',
  "On paying for Pro as a one-person agency, she's clear. \"I'd definitely say it's been worth it.\"",
  "Who Jade would recommend it to",
  '"I think iShortn is a great tool for small businesses, agencies and non-profits who want a link tracking tool to get a sense on if their advertising and marketing efforts are actually paying off rather than just guessing."',
  "In her words",
  '"As a one-person agency working mostly with nonprofits, I needed trackable links at a price our budgets could handle. Putting iShortn links and QR codes on brochures and third-party newsletter ads shows my clients whether they worked. That data is now central to how we plan our print and digital advertising each year."',
  "Jade Critchfield",
  "Owner, Critchfield Communications",
];

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ");

describe("Critchfield Communications customer story", () => {
  it("renders the approved copy verbatim and in order", () => {
    const page = text(renderToStaticMarkup(<CritchfieldCommunicationsStory />));
    let from = 0;
    for (const block of APPROVED_COPY) {
      const at = page.indexOf(block, from);
      expect(at).toBeGreaterThanOrEqual(from);
      from = at + block.length;
    }
  });

  it("sets the approved title without the brand template", () => {
    expect(metadata.title).toEqual({
      absolute:
        "How a one-person agency shows nonprofit clients which print and newsletter ads work",
    });
    expect(metadata.alternates?.canonical).toBe("/customers/critchfield-communications");
  });
});
