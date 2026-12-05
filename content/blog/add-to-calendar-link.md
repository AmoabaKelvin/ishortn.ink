---
title: "How to Make an Add to Calendar Link and QR Code for Your Event"
seoTitle: "Add to Calendar Link and QR Code for an Event"
description: "Build an add to calendar link for Google Calendar, Outlook and iPhone, share a term's schedule, and print a QR code that survives a date change."
date: "2027-01-15"
author: "Kelvin Amoaba"
tags: ["add to calendar", "qr code", "events", "google calendar", "guide"]
published: true
---

An add to calendar link opens a calendar with your event already filled in: the title, the date and time, the place and a description. The person checks it and saves it. Google documents how to build one for Google Calendar, Outlook links can be built the same way, and iPhones can add an event from an `.ics` file. Turn the link into a QR code and the same thing works from a poster, a newsletter or a church bulletin.

Before you build one, decide whether you're sharing **one event** or **a whole schedule**. A parents' evening or a fundraiser is one event. A term's dates, a season of fixtures or a year of services is a schedule, and a single add to calendar link is the wrong tool for it. This guide covers both, plus the catch Google mentions in its own documentation: once someone has added your event, changing it later doesn't change their copy.

We make iShortn, a link shortener with QR codes. Google's, Apple's and Microsoft's details come from their own help and developer pages, read on 5 December 2026.

## The short version

1. **One event:** build a Google Calendar link, and an Outlook link or `.ics` file if your audience uses those. Free generators make all three from one form.
2. **A whole schedule:** make a Google Calendar public and share its public link, so people always see the current dates.
3. Put the links on one page with a button for each calendar, and point your QR code at that page.
4. Use a dynamic QR code if the date, time or venue might still change, so the printed code can follow.

## One event or a whole schedule?

| You're sharing | Use | What people get |
|---|---|---|
| One event: a fair, a workshop, an open day | An add to calendar link | A copy of the event in their own calendar |
| A season: term dates, fixtures, a service rota | A public calendar link | The live schedule, always current |
| A season, in their own calendar app | The calendar's iCal address, to subscribe | A calendar that updates itself in their app |

The difference matters because of what happens when plans change. An add to calendar link makes a **copy**. Google's [developer documentation](https://developers.google.com/workspace/calendar/api/concepts/inviting-attendees-to-events) says this kind of link "creates a distinct event on the user's calendar, which you can't update." If the fair moves from 10 am to 11 am, everyone who saved it still has 10 am. A public calendar doesn't have that problem.

## One event: the Google Calendar link

Google publishes the format in the same documentation. A link looks like this:

```
https://calendar.google.com/calendar/r/eventedit?action=TEMPLATE&text=Spring+Fair&dates=20270306T100000Z%2F20270306T140000Z&location=St+Marks+Church+Hall&details=Cake+stall+and+raffle
```

The parts:

- **text** is the event title.
- **dates** is the start and end, separated by `%2F`. The format is year, month, day, `T`, then hours, minutes and seconds. A `Z` on the end means UTC. Google's example also sets the time zone with `stz` and `etz` and a name such as `Europe/London`.
- **location** and **details** are the place and the description.
- Spaces become `+`, and other symbols need URL encoding, so build it with a tool rather than by hand if your text has commas or apostrophes.

Two things to know before you rely on it:

- **People need a Google account.** The link opens Google Calendar's own "new event" screen, so anyone not signed in sees a Google sign-in page. That's fine for a school whose parents mostly use Gmail, and a problem for an audience on iPhones and Outlook.
- **Times are easy to get wrong.** Test the link on your own phone and check the time shown. If you wrote local time but added a `Z`, the event will be off by your distance from UTC.

**Google's "Publish event" option** also gives you a link for one event, from the event's **More actions** menu on a computer. It only works for events on a public calendar, and Google's [help page](https://support.google.com/calendar/answer/41207) warns that these links "work best on desktop web browsers" and may show "as a blank event" in the mobile app. For a QR code that people scan on their phones, the template link above is the safer choice.

## One event: Outlook and iPhone

**Outlook.** Outlook on the web accepts a similar link that opens a new event with your details filled in. Microsoft doesn't document it, so the format has changed before and reports of what works differ. Build it with a generator and test it in a real Outlook account before you print. Work and school accounts use a different address from personal ones.

**iPhone and Apple Calendar.** Apple Calendar adds events from an `.ics` file, the standard calendar file format. Put the file on your website and link to it. An iPhone that opens the link shows the event and offers to add it, but test that on a real iPhone before you print. Most add to calendar generators will make the `.ics` file for you. iShortn doesn't host files, so the file has to live on your own site or another host.

**Android.** Android phones with the Google Calendar app work best with the Google link. Google's [import help page](https://support.google.com/calendar/answer/37118) says importing an `.ics` file works on a computer, not in the app.

**Free generators.** Sites such as [labnol.org/calendar](https://www.labnol.org/calendar) make the Google link, the Outlook link and an `.ics` file from one form, free and without an account. Use one, then test each link.

## A whole schedule: share a public calendar

For term dates, fixtures, rehearsals or a year of services, keep everything in one Google Calendar and share it. From Google's [sharing help page](https://support.google.com/calendar/answer/37083), on a computer:

1. Open Google Calendar's **Settings** and choose the calendar under **Settings for my calendars**.
2. Under **Access permissions for events**, tick **Make available to public**.
3. Under **Integrate calendar**, copy the **Public URL to this calendar**. It opens the schedule in any browser, with no sign-in.

Use a separate calendar for public events, not your personal one, because everything on a public calendar can be seen by anyone with the link.

**Subscribing.** The same section has a **Public address in iCal format**. Someone who adds that address to their calendar app gets a calendar that updates itself when you change a date. On an iPhone, Apple's [guide](https://support.apple.com/guide/iphone/set-up-mail-contacts-and-calendar-accounts-ipha0d932e96/ios) puts it under **Settings** > **Apps** > **Calendar** > **Calendar Accounts** > **Add Account** > **Other** > **Add Subscribed Calendar**. In Google Calendar, Google says [subscribing by address](https://support.google.com/calendar/answer/37100) needs a computer web browser, not the app. That's a lot of steps for a parent at a school gate, so offer the public link for viewing and the iCal address for the people who want it.

**On a school or church Google Workspace account,** the **Make available to public** box may be missing. Google says your administrator may restrict sharing settings, and many schools turn public sharing off. Ask them, or keep the public calendar on a separate account.

## Put it all on one page, then make the QR code

A poster can't hold three QR codes for three calendar apps. Point one code at one page with a button for each:

- **Add to Google Calendar**, with the Google link,
- **Add to Outlook**, with the Outlook link,
- **Add to Apple Calendar**, linking to the `.ics` file,
- and, for a schedule, **See all dates**, with the public calendar link.

That page can be your website's event page, or a free iShortn bio page: three link buttons on the free plan, plus text for the date, time and place. On Pro, a bio page can hold more buttons.

Then make the code. To make a dynamic one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste the page's address.
3. Add a logo or colours if you like, pick PNG or SVG under **Download as**, and click **Generate & Download**.
4. Scan the printed proof with an iPhone and an Android phone, and add the event on each.

If you'd rather skip the page and the code is going somewhere almost everyone uses Gmail, you can point the code straight at the Google link. A Google template link is long, and a short link in front of it keeps the QR code simpler to scan.

## When the date changes

It happens: the hall is double-booked, the speaker moves, the weather moves the fair. What you can fix depends on what you printed.

- **A static QR code** with the event inside it, or with a Google link stored in the pattern, keeps the old date for good. Every printed copy is wrong.
- **A dynamic code** points at a link you can edit. Update the event page, or open the code, choose **Edit QR code** and paste the new add to calendar link into **Destination URL**. Everyone who scans from then on gets the new time.
- **People who already added the event** still have the old time in their calendar, whichever way you printed. Tell them by email, in the newsletter or from the front. A public calendar avoids this, because subscribers see the change.

When the event is over, you can point the same code at the next event, or at your public calendar. If you'd rather it stopped, iShortn can switch a link or QR code off after a date. See [how to make a link or QR code that expires](/blog/expiring-links-and-qr-codes).

## Count the scans

Calendars don't tell you how many people added your event. A dynamic code counts each scan before it opens the page, with the time, a rough location and the device type. Give the poster, the bulletin and the newsletter their own codes and you'll see which one people use. We don't know who scanned, and nobody signs in to anything.

## Where calendar QR codes work well

- **Schools:** term dates, parents' evenings, sports days, on the noticeboard and the newsletter. See [QR codes for teachers](/blog/qr-codes-for-teachers).
- **Churches:** service times, youth group, special services and the year's calendar on the bulletin. See [QR codes for churches](/blog/qr-codes-for-churches).
- **Events and workshops:** a "save the date" code on the flyer, with a [location code](/blog/qr-code-for-google-maps-location) for the venue on the ticket.
- **Clubs and teams:** a season's fixtures as a public calendar, one code on the clubhouse wall.
- **Trade shows:** a meeting-booking or session link on the stand. See [QR codes for trade shows](/blog/qr-codes-for-trade-shows).

## What it costs

- **Free, no account.** Static codes from our [QR code generator](/qr-code-generator). They never expire, and they can't be changed.
- **Free account.** 5 dynamic codes you can repoint after printing, with scan counts for the last 7 days, and a bio page with 3 link buttons. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of scan history, up to 3 bio pages, and codes and links on your own domain, such as `events.yourschool.org/spring-fair`.

See [pricing](/pricing) for the full comparison.

## Questions

### How do I create an add to calendar link for free?

Use a free generator such as labnol.org/calendar, or build the Google Calendar link yourself from the format Google documents: `calendar.google.com/calendar/r/eventedit?action=TEMPLATE` with the title, dates, location and details added.

### Can I make a QR code for a Google Calendar event?

Yes. Make an add to calendar link for the event, then turn it into a QR code. Scanning it opens Google Calendar with the event filled in. People need to be signed in to a Google account.

### Does an add to calendar link update if I change the event?

No. Google says the link creates a separate copy of the event in each person's calendar, which you can't update. Tell people who already added it. For a schedule that changes, share a public calendar instead.

### How do I share a whole calendar with a QR code?

Make the Google Calendar public in its settings, copy the **Public URL to this calendar** and turn it into a QR code. People see the live schedule without signing in.

### Do add to calendar links work on iPhone?

The Google link works on an iPhone for people with a Google account. For Apple Calendar, link to an `.ics` file on your website, which the iPhone offers to add.

### Why doesn't Make available to public show in my Google Calendar?

On a work, school or church Google Workspace account, your administrator controls sharing outside the organisation and may have turned public calendars off.

## One code for the next date

Calendars change. Print a code you can repoint, so the poster on the wall stays right after the plan changes.

**[Create a free account for editable QR codes →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
