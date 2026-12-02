import { describe, expect, it } from "bun:test";

import { renderToStaticMarkup } from "react-dom/server";

import { AcecNewYorkStory } from "./_components/acec-new-york-story";
import { metadata } from "./page";

// The customer approved this copy word for word; one entry per block, in page order.
const APPROVED_COPY = [
  "How ACEC New York kept a year of link analytics on a nonprofit budget",
  "Customer story: ACEC New York, a nonprofit engineering association",
  "ACEC New York (the American Council of Engineering Companies of New York) is a nonprofit membership association for engineering firms in New York. Jen Waterbury, its Communications Manager, runs the association's links and QR codes. The team is small, and she's the only one who uses iShortn.",
  "ACEC New York has been on iShortn Pro since September 2025 and renewed for a second year. Over that time Jen has created 58 short links and 9 QR codes.",
  "The challenge",
  'Before iShortn, ACEC New York used Bitly. It stopped for two reasons. "The subscription fees were unaffordable for a nonprofit," Jen says, "and the free analytics available were not good."',
  'She needed history more than anything else. "We specifically wanted to be able to look back months and see how many clicks per month a link received."',
  "How ACEC New York uses iShortn",
  'Jen uses iShortn "for most links I share via social media captions." She says the links help her "further gauge engagement," and they help "drive registration for our events, share important news, etc."',
  'The link list in her account shows what that means in practice. Each issue of the association\'s newsletter, News Online, gets its own short link, and so does each Member Update. There are links for event pages such as the Winter Conference, the Fall Conference and the Engineering Resilience program, and for photo galleries, the annual report, scholarship pages and press coverage that mentions the association. The newest QR code points to the "Join ACEC New York" page.',
  'The account is still busy. In November 2026 alone Jen added links for the November News Online and Member Update, the 2027 EEA winners page and the "Join ACEC New York" page.',
  'She relies most on the basics. "Shortening/tracking links and QR code creation."',
  "The result",
  "Jen now has the history she couldn't get on Bitly's free plan. \"Having one year of data is so helpful,\" she says.",
  "She's the only person at ACEC New York who uses iShortn, so the whole history sits in one account. She doesn't have to keep copies of it. \"Even if I don't export data regularly, I don't have to worry that we'll lose access to historical analytics, which is a relief.\"",
  "She says iShortn has both saved her time and shown her things she couldn't see before.",
  "Who Jen would recommend it to",
  '"As a nonprofit membership organization, I\'d recommend iShortn to other associations. Many, like us, have small teams and small budgets, so finding reliable and affordable tools is a necessity. It helps us provide easy-to-use links and QR codes to our members, future members, sponsors, donors, and more."',
  "In her words",
  '"iShortn has been an excellent tool for us at ACEC New York, and makes shortening links and creating QR codes an easy process. The Pro Plan is affordable for small organizations and unlocked historical data that competitors keep behind steep paywalls."',
  "Jen Waterbury",
  "Communications Manager, ACEC New York",
];

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ");

describe("ACEC New York customer story", () => {
  it("renders the approved copy verbatim and in order", () => {
    const page = text(renderToStaticMarkup(<AcecNewYorkStory />));
    let from = 0;
    for (const block of APPROVED_COPY) {
      const at = page.indexOf(block, from);
      expect(at).toBeGreaterThanOrEqual(from);
      from = at + block.length;
    }
  });

  it("sets the approved title without the brand template", () => {
    expect(metadata.title).toEqual({
      absolute: "How ACEC New York kept a year of link analytics on a nonprofit budget",
    });
    expect(metadata.alternates?.canonical).toBe("/customers/acec-new-york");
  });
});
