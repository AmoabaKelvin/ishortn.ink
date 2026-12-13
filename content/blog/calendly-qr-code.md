---
title: "How to Make a QR Code for Your Calendly Link (and Keep It Working)"
seoTitle: "Calendly QR Code: Make One That Won't Break"
description: "Calendly makes QR codes in its app, but a printed code breaks if you rename your link. Make one that survives changes and shows which flyer got bookings."
date: "2027-01-01"
tags: ["calendly", "qr code", "small business", "freelancers", "guide"]
published: true
---

Calendly can make a QR code for you, but only in its mobile app. Open the app, go to your event types, pick the one you want people to book, tap **More share options**, then **Create QR code**. You can show the code on your screen or save it to your photos.

That's enough for a code you show someone across a table. For anything printed, like a business card, a salon window, a flyer or a slide at a workshop, there's a catch. The code holds your Calendly address. Calendly's help centre is blunt about what happens when that address changes: "When you change a link, old links stop working. Old links do not redirect." It also tells you to update "QR codes, or printed materials" to match. If you've printed 500 cards, that means reprinting them.

The fix is a QR code that holds a short link you control. The printed code stays the same, and you change where the short link sends people. We make iShortn, a link shortener with QR codes and click counts, so the steps below use it. Calendly's steps come from its own blog and help centre, read on 13 December 2026.

## Get the QR code from Calendly's app

Calendly's [QR code guide](https://calendly.com/blog/calendly-qr-code) gives these steps for iPhone and Android:

1. Install the Calendly app and sign in.
2. Open your event types and tap the one you want to share.
3. Tap **More share options**.
4. Tap **Create QR code**. Show it, or save it to your phone.

Calendly describes the QR option in the mobile app only. On a laptop, copy your booking link instead and make the code somewhere else. It's the same link either way: `calendly.com/yourname` for your page with every event type on it, or `calendly.com/yourname/30min` for one event type.

Pick the one you print with care. Your main page lets people choose between a free intro call and a paid session. A single event type skips that step, which is better on a flyer for one offer.

Don't print a single-use link. Calendly's [single-use links](https://calendly.com/help/how-to-create-a-single-use-link) expire after one booking, so the second person to scan gets nothing. The same goes for one-off meeting links.

## Why a printed Calendly QR code breaks

The QR code is your Calendly address drawn as a pattern, so it works as long as that address does. Calendly's page on [customising your scheduling links](https://calendly.com/help/how-to-customize-your-scheduling-page-links) lists the ways it stops:

- **You rename your main link.** Every event link sits under it, so `calendly.com/janedoe-coaching/30min` changing to `calendly.com/janedoe/30min` breaks codes for all your event types at once.
- **You rename an event type's link.** `/intro` becomes `/discovery-call`, and the old address stops working.

Neither redirects. Calendly's own advice is to change the link back if you need the old one to work again.

There are other ways a code ends up pointing at the wrong place without breaking. You replace the 30-minute session with a 45-minute one, you start a new paid event type with new prices, or you leave Calendly for another booking tool. The printed code still opens the old page, or no page at all.

January is when a lot of this happens. New prices, new session lengths, a new business name, or a move to a cheaper tool. If your booking link is printed anywhere, check it before you change anything.

## Make a Calendly QR code that keeps working

Put a short link in the code instead of the Calendly address. The code always opens the short link, and the short link sends people to whatever booking page you give it. In iShortn:

1. Copy your Calendly link: the main page or one event type.
2. [Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=calendly-qr-code) and click **New Link**.
3. Paste the Calendly link as the destination.
4. Type a custom alias, the part after the slash, that people could type if they can't scan: `ishortn.ink/book-jane`, `ishortn.ink/bookhaircut`, `ishortn.ink/tax-consult`. Free accounts need at least 6 characters.
5. Save. The **Your link is ready** window shows the link's QR code with a **Download PNG** button.

You can download the code again later from the link's menu. For your logo in the middle, your brand colours or an SVG for large print, click **Customize QR code** in the same window. That opens the QR code designer, where you paste the Calendly link again, style the code and download PNG or SVG. Styling is free on every plan. Codes made in the designer get their own short link, so note which one you printed.

Test before you print. Scan the code with your phone's camera and check you land on the right booking page with real times on it. Then print the short link in text under the code, with a label that says what happens next. "Scan to book a free 15-minute call" tells people what they'll get. "Scan me" doesn't.

## When your Calendly link changes, update one thing

If you rename the link, swap the event type or switch booking tools:

1. Copy the new booking link.
2. In iShortn, open the short link's menu, choose **Edit link**, paste the new link as the destination and save. For a code made in the designer, open the code on the QR Codes page and change its destination there.
3. Scan a printed code to check it opens the new page.

Every card, flyer and window sticker now goes to the new page. Editing the destination works on the free plan.

Leave the alias alone once it's printed. The alias is what's in the code, so renaming it breaks every copy, which is the same problem you were avoiding.

## Find out which flyer brought the bookings

A QR code on its own can't tell you whether people book. Two numbers together can.

iShortn counts every scan as a click on the short link, with the date, country, city and device. Calendly can record where a booking came from if the booking link carries UTM tags. Its [UTM help page](https://calendly.com/help/how-to-track-conversions-with-utm-parameters) says this works on all plans and supports the five standard tags: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` and `utm_term`.

So make one short link for each place you put a code, and tag the destination of each:

- Business cards: `ishortn.ink/book-jane` pointing to `calendly.com/janedoe/intro?utm_source=business-card`
- Gym noticeboard: `ishortn.ink/book-jane-gym` pointing to `calendly.com/janedoe/intro?utm_source=gym-flyer`
- Workshop slide: `ishortn.ink/book-jane-talk` pointing to `calendly.com/janedoe/intro?utm_source=workshop`

Typing the tags into the destination works on any iShortn plan. Pro also has separate UTM fields on each link, so you don't have to edit the address by hand.

In Calendly, open the Calendar page, select **Filter**, choose **All IDs** under **Tracking IDs** and enter a tag such as `gym-flyer`. You'll see the bookings that came through that code, and you can export them as a CSV. Put that next to the scan count in iShortn. Lots of scans and few bookings usually means the page asks too much or shows no times that suit people. Few scans means the code is in the wrong place or too small. Our guide to [tracking QR code scans](/blog/how-to-track-qr-code-scans) covers reading the numbers.

iShortn counts scans, not people, and doesn't tell you who scanned. Calendly has the names, because people type them in when they book.

## Where to put a booking QR code

Some places a booking code is useful:

- **Business cards.** "Scan to book a call" is a clearer ask than a phone number. Our guide to [QR codes on business cards](/blog/qr-code-on-business-cards) covers size, labels and team cards.
- **Shop and salon windows.** People walk past when you're closed. A code that opens your booking page lets them book anyway.
- **Flyers and posters.** Put one offer and one code on each. See [how to put a QR code on a flyer](/blog/qr-code-for-flyers) for size and print settings.
- **The last slide of a talk.** Leave it up during questions. People scan while they wait.
- **Invoices and receipts.** "Book your next session" with a code at the bottom.

Small businesses use the same short links and codes for reviews, menus and Wi-Fi. See [iShortn for small businesses](/solutions/small-business). Coaches and creators who book calls from social profiles can put the same short link on a bio page. See [iShortn for creators](/solutions/creators).

Anyone can check where an iShortn link goes before opening it by adding `!` to the end, as in `ishortn.ink/book-jane!`. iShortn then shows the destination instead of redirecting.

## Use your own domain

`ishortn.ink/book-jane` is short. `book.janedoe.com` or `go.yoursalon.com/book` also tells people whose code it is before they scan. On iShortn Pro you can connect up to 3 of your own domains or subdomains. You add the DNS records the dashboard shows, and iShortn handles the SSL certificate. Our guide to [QR codes on a custom domain](/blog/qr-code-custom-domain) walks through it.

## What it costs

- **Free.** 30 new short links a month, 1,000 tracked clicks a month, 7 days of scan history, custom aliases of 6 characters or more, destination editing on every link, and 5 QR codes in the designer.
- **Pro, $8 a month or $80 a year.** 1,000 links and 10,000 tracked clicks a month, unlimited QR codes, UTM fields on links, up to 3 custom domains and a year of scan history. See [pricing](/pricing) for the full list.

A freelancer with one booking page and a handful of printed placements fits in the free plan.

## Frequently asked questions

### Does Calendly have QR codes?

Yes, in the Calendly mobile app. Open an event type, tap **More share options**, then **Create QR code**. Calendly's guide describes no option in the web app, so on a computer you copy your link and use a QR code generator.

### How do I make a QR code for my Calendly link on a computer?

Copy your Calendly link, paste it into a QR code generator and download the code. If the code will be printed, put a short link in it instead of the Calendly address, so you can change the destination later without reprinting.

### Why did my Calendly QR code stop working?

Usually the link changed. Calendly says old links stop working and don't redirect after you rename your main link or an event type's link. A code made from a single-use link also stops after the first booking.

### Does a Calendly QR code expire?

Not by itself. It works as long as the Calendly link inside it works. A code that holds an iShortn short link keeps working after a Calendly link change, once you update the short link's destination.

### Can I see how many people scanned my Calendly QR code?

Not in Calendly, which doesn't count scans. An iShortn code counts every scan with its date, country, city and device. Add UTM tags to the Calendly link behind it and Calendly shows which bookings came from that code.

### Can I put my logo on a Calendly QR code?

Calendly's guide doesn't describe any design options for its codes. In iShortn's QR code designer you can add a logo, change colours and download PNG or SVG on the free plan.

## Make your code

[Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=calendly-qr-code) and make a Calendly QR code you can keep printing after your booking link changes.
