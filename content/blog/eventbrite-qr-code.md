---
title: "How to Make a QR Code for an Eventbrite Event (and See Which Poster Sells Tickets)"
seoTitle: "How to Make a QR Code for an Eventbrite Event"
description: "Eventbrite doesn't make QR codes for your event page. How to make one for posters and flyers, track ticket sales per placement, and reuse it next year."
date: "2026-12-13"
tags: ["qr code", "eventbrite", "events", "event marketing", "guide"]
published: true
---

Eventbrite doesn't make a QR code for your event page. The QR codes it does create are on attendees' tickets, for check-in at the door. To put a code on a poster or flyer that opens your event page, copy your event link from the Eventbrite dashboard and turn it into a QR code with another tool. Chrome on a computer can do it for free in a few seconds.

That's enough for a single poster. If your codes are going in several places, a few extra minutes buys you two things Eventbrite's help pages don't cover: a count of ticket sales for each poster, and codes you can point at next year's event without reprinting. Both are explained below.

We make iShortn, a link shortener with dynamic QR codes, so the tracking steps use it. Eventbrite's details come from its help center articles [Create a QR code for your event/ticket](https://support.eventbrite.com/hc/en-us/articles/36771820441618-Create-a-QR-code-for-your-event-ticket), [Customize your event link](https://support.eventbrite.com/hc/en-us/articles/34824437947282-Customize-your-event-link) and [Set up promotional tracking links](https://support.eventbrite.com/hc/en-us/articles/34863530607378-Set-up-promotional-tracking-links), read on 12 December 2026. Eventbrite says it doesn't have a built-in generator "yet", so check those pages if your dashboard looks different.

## The short version

1. Publish your event. A code made from a draft link leads nowhere useful.
2. Optional: give the event a custom link like `summerfair.eventbrite.com`.
3. One poster, no tracking needed: open the live event page in Chrome, use the share menu, pick **Create QR Code**, download it.
4. Several placements: create an Eventbrite tracking link for each one, then a dynamic QR code for each tracking link. Eventbrite counts ticket sales per link and the QR tool counts scans.
5. Print a test copy and scan it with an iPhone and an Android phone.

## Ticket QR codes and event page QR codes are different things

| | Ticket QR code | Event page QR code |
|---|---|---|
| Who makes it | Eventbrite, automatically, one per ticket | You, with any QR generator |
| Where it goes | The attendee's confirmation email and the Eventbrite app | Posters, flyers, slides, social posts |
| What it does | Checks the attendee in when scanned with Eventbrite's organizer app | Opens your event page so people can buy tickets |
| Setup | None | About two minutes |

If you searched "Eventbrite QR code" because you need to scan people in at the door, you want the first one. Eventbrite generates those with no setup, and you scan them with its free organizer app. It also has a setting under **Tickets** > **Settings** called **Delay QR code release**, which holds back ticket codes until 24 or 48 hours before the start, to make reselling harder.

The rest of this guide is about the second kind: a code on your promotion that sells tickets.

## Step 1: Publish the event and copy its link

Eventbrite's help article says to publish first, because a code made from a draft link "won't lead anywhere useful until the event is live." Then:

1. Open your event dashboard.
2. Under the event title, find **Event link** and select **Copy link**.

Paste the link into a new browser tab, signed out or in a private window, and check that it opens the public event page.

One thing to know: the code always opens your event page, not checkout. Eventbrite's help article says so directly. People land on the page and select **Get Tickets** from there.

## Step 2: Give the event a shorter link, if you want one

Eventbrite lets you swap the long `eventbrite.com/e/...-tickets-1234567890` address for a custom one in the format `YourLink.eventbrite.com`. In your event dashboard, select the edit icon next to your event link, type the first part, and save. No spaces or symbols like @, # or &.

This helps when people will type or read the address, say on a slide or a radio spot. It doesn't change much for a QR code, since nobody reads what's inside the code. Two rules from Eventbrite matter later on:

- Your original event link keeps working alongside the custom one.
- A custom event link "can't be redirected to a different web address." It belongs to that one event. To reuse it for next year's event, you have to delete it from the past event first.

If you plan to set a custom link, do it before Step 4. Eventbrite shows both URLs when you create tracking links after setting it.

## Step 3: Make the code

**One poster, no numbers needed.** Open your live event page in Google Chrome on a computer, open the share menu, choose **Create QR Code** and download it. This is Eventbrite's own first suggestion. You can also use our [free QR code generator](/qr-code-generator), which needs no account and downloads a PNG or SVG with your colours and logo.

Codes made this way are static. The event link is baked into the pattern, so you get two limits:

- You won't know how many people scanned it.
- If the event moves to a new Eventbrite page, the printed code can't follow.

For one flyer on one noticeboard, that's fine. Stop here.

**Codes in several places.** If you're printing posters for three cafés, handing out flyers at a market and showing a slide before the headliner, you'll want to know which of those sells tickets. That needs one more Eventbrite feature and a dynamic QR code.

## Step 4: Track ticket sales for each poster

Eventbrite has tracking links built in. Each one is your event link with a label on the end. Eventbrite counts the page views and ticket sales that come through each label, so you can see that the café window sold 14 tickets and the market flyers sold 2.

To create them, per Eventbrite's help center:

1. In **Manage my events**, open your event dashboard.
2. Under **Marketing**, select **Tracking links**. If it's missing, the account owner has to give you permission in the organization settings.
3. Type a name, such as `poster-cafe-rosa`, and select **Create**. You'll see the link's URL as you type.
4. Repeat for every placement: each poster spot, the flyers, the slide, your newsletter.

Eventbrite's article warns that you "must share the link exactly as it appears." Change the spelling or capitals and the sales won't be tracked. Sales show up right away, but views can take a few hours, so a link with sales and no views yet is normal.

Now put each tracking link inside its own QR code. Use a dynamic QR code, which holds a short link that forwards to your Eventbrite tracking link, full label included. Here's how in iShortn. Other dynamic QR tools work much the same way.

1. Create a free account (the link is at the end of this post) and open **QR Codes** in the dashboard.
2. Create a new code and paste the first tracking link as the destination.
3. Give the code the same name as the tracking link, like "poster-cafe-rosa", so the two reports line up.
4. Pick colours and add your logo if you like. Keep the code dark on a light background, which phones read best.
5. Download a PNG for slides and social posts. For posters, pick SVG or the print-ready PDF. Both stay sharp at any size.
6. Repeat for each tracking link.

You now have two reports that answer different questions. Eventbrite tells you which placement sold tickets. iShortn tells you how many people scanned each code, plus the day, country, city and device. If a poster gets 60 scans and 2 sales, the poster is doing its job and the drop-off is probably on the event page. Look at the price, the date and the ticket options. If it gets 3 scans, move the poster.

iShortn's free plan includes 5 dynamic QR codes. They show no ads, have no expiry date, and keep working without a paid plan. Each code uses one of your 30 free links for the month. Free accounts see the last 7 days of scans and record up to 1,000 scans and clicks a month. Codes keep working past that, and up to 10,000 more scans a month are still recorded but hidden for 30 days; upgrade and they show up in your analytics. [Pro](/pricing) is $8 a month or $80 a year and adds unlimited QR codes, a year of scan history, and your own domain, such as `go.yourfestival.com`.

The same tracking links work without a QR code, too. A short link like `ishortn.ink/summerfair` pointing at the "instagram" tracking link is easy to read out on a podcast or type from a story. Free accounts can pick their own short link name as long as it's at least 6 characters.

## Step 5: Print and test

- **Size.** A code scans from about ten times its own width. A poster read from 2 metres away needs a code about 20 cm wide. On a flyer held in the hand, 2.5 to 3 cm is enough. Our guide to [QR codes on flyers](/blog/qr-code-for-flyers) goes into placement and wording.
- **Quiet zone.** Leave a blank margin around the code. Text or borders touching it make scans fail.
- **A line of text.** "Scan for tickets" next to the code tells people what they'll get.
- **Test the printed copy.** Eventbrite's own blog suggests at least two phones, ideally one Android and one iPhone. Scan from where people will actually stand. Our checklist for [checking a QR code works](/blog/how-to-check-if-a-qr-code-works) covers the rest.

## After the event: point the codes somewhere useful

Posters stay up for weeks after the event ends. With a static code, everyone who scans one lands on a finished event page. With a dynamic code, you change where it goes and the printed posters follow.

Some ideas:

- **Point it at the photos or a recap** for the week after. If your guests took the photos, [a QR code for photo sharing](/blog/qr-code-for-photo-sharing) shows how to collect them in one album.
- **Point it at a feedback form** while people still remember the night.
- **Point it at next year's event.** A new Eventbrite event gets its own address, and a custom event link can't be redirected to it. Your QR code's short link can. Change the destination to the new event page and the posters, flyers and stickers still out there start selling this year's tickets. Your old codes point at last year's tracking links, so create tracking links on the new event and paste those in.

In iShortn, open the QR code, edit the destination URL and save. The next scan goes to the new page.

One catch with dynamic codes: they work only as long as the provider keeps the short link alive. Some QR generators switch off your codes when a free trial ends, which is why people search "QR code expired". We explain that in [why QR codes stop working](/blog/qr-code-stopped-working). Check the terms before you print a few hundred posters.

If you run events all year, our page on [QR codes for events and posters](/solutions/events) covers expiry dates for sign-up deadlines and scheduled go-live. For exhibitors rather than organisers, see [QR codes for trade shows](/blog/qr-codes-for-trade-shows).

## Frequently asked questions

### Does Eventbrite have a QR code generator?

Not for your event page. Eventbrite's help center says it "doesn't have a built-in QR code generator yet". It does create a QR code on every ticket, but that one is for check-in. For a poster or flyer, copy your event link and use Chrome's **Create QR Code** or another QR generator.

### How do I get a QR code for my Eventbrite event?

Publish the event, then in your event dashboard find **Event link** and select **Copy link**. Paste the link into a QR code generator and download the code. Scan a printed copy with your phone before you print the full run.

### Can an Eventbrite QR code go straight to checkout?

No. Eventbrite says the code links to your event page, where people select **Get Tickets**.

### How do I track which poster sold the most tickets?

Create an Eventbrite tracking link for each poster under **Marketing** > **Tracking links**, then make a separate QR code for each tracking link. Eventbrite reports views and sales for each link. A dynamic QR code adds scan counts, so you can see people who scanned and didn't buy.

### How do I shorten an Eventbrite link?

Eventbrite lets you set a custom event link in the format `YourLink.eventbrite.com` from your event dashboard. A link shortener gives you a short link you can redirect to a different event later, which an Eventbrite custom link can't do. iShortn's free plan includes 30 short links a month.

### Will my QR code still work after the event?

A static code keeps opening the old event page. A dynamic code keeps working as long as the provider keeps it alive, and you can change where it points. iShortn's free dynamic codes have no expiry date and keep working without a paid plan.

### Where do attendees find their ticket QR code?

Eventbrite puts it in the confirmation email, their Eventbrite account and the Eventbrite app. If you turned on **Delay QR code release**, it appears 24 or 48 hours before the event starts, and Eventbrite emails attendees when it's ready.

## Make your event codes

Copying the link takes a minute. Setting up a tracking link and a code for each poster takes ten. After that you'll know which posters are worth printing next time.

**[Create free dynamic QR codes for your Eventbrite event →](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=eventbrite-qr-code)**

5 dynamic QR codes on the free plan, with scan analytics, no ads and no expiry date.
