---
title: "How to Make a Link or QR Code That Expires (and One That Goes Live on Time)"
seoTitle: "How to Make a Link or QR Code Expire"
description: "Set a short link or QR code to stop working after a date or a number of clicks, or to go live at a set time. Step by step, what people see after it ends, and which tools include it free."
date: "2026-12-28"
author: "Kelvin Amoaba"
tags: ["short links", "qr code", "link expiration", "scheduled links", "guide"]
published: true
---

A January sale ends on the 31st. Bookings for a New Year's Eve dinner close on the 30th. An early-bird price is for the first 100 people. In each case you want the link, or the QR code printed on the poster, to stop working when the offer does, so nobody turns up in February asking for a price you've stopped honouring.

You can't do this with a plain URL or a static QR code. Both point straight at your page and work for as long as the page exists. To make a link expire, it has to go through a short link that a service controls, and that service has to support an expiry date or a click limit.

This guide shows how to set one up, how to make a link go live at a set time, what people see once it has ended, and which link tools include expiry on a free plan. We make iShortn, a link shortener with QR codes, so the steps use it. Competitor details come from their own help and pricing pages, read on 4 December 2026.

## The short answer

- **To make a link expire:** shorten it with a tool that has an expiry setting, then set a date, a number of clicks, or both. The link stops working at whichever comes first.
- **To make a QR code expire:** make a dynamic QR code (one that encodes a short link) and set the expiry on that link. A static code can't expire, because there's nothing between the code and your page.
- **To make a link go live later:** set a go-live time. Until then, visitors see a "not live yet" page instead of your offer.
- **Cost:** iShortn includes expiry by date or by clicks on the free plan. Go-live scheduling is on Pro ($8 a month). Bitly, Short.io, Dub and Rebrandly keep expiry on paid plans.

## When an expiring link is the right tool

Expiry suits anything with a hard end:

- **Sales and discount codes.** A January sale link that stops on 1 February.
- **Event registration.** A sign-up form that closes when the event is full or the day before it starts.
- **First-come offers.** A freebie or early-bird price for the first 50 or 100 clicks.
- **Temporary access.** A shared folder, a preview build or a download you only want open for a week.
- **Contests and giveaways.** An entry link that closes at the deadline, so late entries don't arrive.

It's the wrong tool for printed codes that should outlive the offer. More on that further down.

## How to make a link expire

In iShortn, expiry works on every plan, including Free.

1. [Create a free account](/auth/sign-up) and click **New Link**. Paste the page you want to share.
2. Open **Optional Settings**. You'll see **Disable after date** and **Disable after clicks**.
3. Pick a date, enter a number of clicks, or set both. The link stops at whichever limit it reaches first.
4. Save, then copy the short link and share it.

**Pick the day after the offer ends.** The date setting is a calendar day, and the link stops at the start of that day. For a sale that runs through 31 January, pick 1 February.

To check what visitors will see without counting a click, add `!` to the end of the short link, like `ishortn.ink/january-sale!`. It shows where the link goes, or the expired page once it has ended.

You can change or remove the expiry at any time from **Edit link**. That's handy when a sale gets extended by a week.

## How to make a QR code expire

A QR code that should expire has to be dynamic. The code stores a short link, and the short link carries the expiry.

1. In iShortn, open **QR Codes** and click **New QR Code**. Choose the **Link** type and paste your destination.
2. Style it if you like (colours, logo, corner shapes) and download it as PNG or SVG.
3. Open the code again and set **Disable after date** or **Disable after scans**, the same date and click limits as any short link.

Codes you've already printed pick up the change straight away, because the pattern never changes. Only the rules behind the short link do. The free plan includes 5 QR codes. Pro has no limit.

If you made the code with a free static generator, including ours at [/qr-code-generator](/qr-code-generator), it can't expire. The URL is stored in the pattern itself. [How to check if a QR code works](/blog/how-to-check-if-a-qr-code-works) shows how to tell the two kinds apart.

## How to make a link go live at a set time

The other half of a time-limited offer is the start. A New Year sale that opens at midnight shouldn't be live on the 30th just because the poster went up early.

On iShortn Pro, set **Go live at** under **Optional Settings** on a link or QR code. Until that moment, visitors see a "Link not active yet" page that says it's scheduled to go live later. At the time you set, the link starts redirecting. No one has to be awake at midnight to switch it on.

Combine the two and the link handles the whole offer:

| Setting | Value | What happens |
|---|---|---|
| Go live at | 1 January, 00:00 | Before then: "not live yet" page |
| Disable after date | 1 February | From 1 February: "Link expired" page |
| Disable after clicks | 500 (optional) | Ends early if 500 people have used it |

This lets you print posters, send the email and schedule social posts in December, all with the same link, and know it will open and close on its own.

## What people see after a link expires

On iShortn, an expired link shows a page titled "Link expired". If it hit the date, the page says the link "has expired and no longer accepts visits". If it hit the click limit, it says the link "reached its visit limit". Nobody is sent to your old offer, and the short link isn't handed to anyone else.

Other tools differ. Bitly sends expired links to a Bitly 410 page or a custom error page. Dub lets you set an expiration URL to send people to instead.

iShortn doesn't have a custom "offer ended" destination for expired links yet. If you want people to land on a page of your own, don't set an expiry. When the sale ends, edit the link's destination to a "this offer has ended, here's what's on now" page. That takes a reminder in your calendar, but it keeps the traffic.

## Before you set an expiry on a printed QR code

Posters stay on walls and flyers stay in drawers. If a printed code expires, everyone who scans it later hits a dead end, and you lose a customer you could have kept.

For print, it's usually better to keep the code alive and change where it goes:

- During the sale, the code goes to the sale page.
- After the sale, edit the destination to your current offers or your homepage.
- Next January, point the same code at the new sale if the posters are still up.

Use expiry on a printed code only when a late scan would cause harm: a discount you can't honour, a form for an event that's over, or a ticket that shouldn't be reused. For everything else, editing beats expiring. Our [restaurant menu QR guide](/blog/qr-code-for-restaurant-menu) uses the same approach for menus that change.

## Which link tools let you set an expiry, and on which plan

| Tool | Expiry by date | Expiry by clicks | Cheapest plan with expiry | Source |
|---|---|---|---|---|
| **iShortn** | Yes | Yes | Free. Go-live scheduling on Pro, $8/mo | [Docs](/docs/short-links) |
| **Bitly** | Yes | Not listed | "Some paid plans". Not on Free | [Bitly help](https://support.bitly.com/hc/en-us/articles/43445764258957) |
| **Short.io** | Yes | Yes | Pro, $18/mo | [Short.io docs](https://docs.short.io/articles/features/features/how-to-set-up-link-expiration-or-temporary-url), [pricing](https://short.io/pricing) |
| **Dub** | Yes, with a custom expiration URL | Not listed | Pro, $30/mo | [Dub help](https://dub.co/help/article/link-expiration) |
| **Rebrandly** | Yes | Not listed | Professional, $22/mo billed yearly | [Rebrandly pricing](https://www.rebrandly.com/pricing) |

Prices change, so check the live pages before you buy. A few details worth knowing:

- Dub doesn't track clicks on a link after its expiration date.
- Rebrandly has a separate workspace setting that deletes links when they expire, not only switches them off. Read [its help article](https://support.rebrandly.com/en/articles/469602-how-do-i-set-an-expiration-date-to-delete-links-in-a-workspace) before you turn it on.
- Bitly applies expiry to links and QR codes alike.

Where iShortn falls short: no custom page or redirect for expired links, and go-live scheduling needs Pro. If you need an expiration URL today, Dub has one on Pro.

## Questions

### Can you make a link expire for free?

Yes. iShortn's free plan lets you set an expiry date, a click limit or both on any short link or QR code, and that includes the 5 free QR codes. Most other shorteners keep expiry on paid plans.

### Can a QR code have an expiration date?

Only a dynamic one. Set the date on the short link inside the code, and the printed code stops working on that day. A static code stores the URL directly, so it works for as long as the page does.

### What happens when someone clicks an expired link?

On iShortn they see a "Link expired" page, and they aren't redirected. You can switch the link back on by editing or removing the expiry, and the same link and QR code work again.

### Can I make a link stop working after a certain number of clicks?

Yes. Set **Disable after clicks** to the number you want, such as 100. Once the link has had that many visits, it shows a page saying it reached its visit limit. This works on the free plan.

### Can I schedule a link to go live at midnight?

On iShortn Pro, yes. Set a go-live time, and until then the link shows a "not live yet" page. It starts redirecting at the time you picked, so you can share it in advance.

### Should I set an expiry on a QR code I'm printing?

Usually not. Printed codes get scanned long after the offer ends. Change the destination to a current page instead. Expire it only when a late scan would cause a real problem, such as a discount you can't honour.

## Set up your January links now

Create the sale link, set its end date, and share it with everyone before the holidays are over.

**[Create a free iShortn account →](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=expiring-links-and-qr-codes)**

Expiry by date or clicks on every plan, 30 links a month and 5 dynamic QR codes free. Pro adds go-live scheduling, unlimited QR codes and 3 custom domains for $8 a month.
