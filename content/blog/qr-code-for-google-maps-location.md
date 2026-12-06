---
title: "How to Make a QR Code for a Google Maps Location or Directions"
seoTitle: "QR Code for a Google Maps Location or Directions"
description: "Make a QR code that opens your shop, venue or event on Google Maps, choose between a place and a directions link, and send iPhones to Apple Maps."
date: "2027-01-13"
author: "Kelvin Amoaba"
tags: ["qr code", "google maps", "events", "small business", "guide"]
published: true
---

To make a QR code for a Google Maps location, find the place in Google Maps, tap **Share**, copy the link and paste it into a QR code generator. Scanning the code opens the place on the map, ready for directions. It works for a shop, a restaurant, a church hall, a wedding venue or a pin in a field with no address.

Two choices make the code more useful than most. You can link to the **place**, which shows your opening hours and photos, or straight to **directions**, which starts the route. And if the venue might change, as event venues often do, a dynamic code lets you move the pin after the invitations are printed. This guide covers both, plus what iPhone users see.

We make iShortn, a link shortener with QR codes. The quick way below needs no account with us. Google's and Apple's steps come from their own help and developer pages, read on 5 December 2026.

## The short version

1. In Google Maps, search for the place or drop a pin, tap **Share** and copy the link.
2. Paste the link into a QR code generator and download PNG for screens or SVG for print.
3. Scan the printed code with an iPhone and an Android phone before you print a full run.
4. If the location might change, or you want to count scans, make the code dynamic so you can edit where it points.

## Step 1: Get the link

### On a phone

From Google's [sharing help page](https://support.google.com/maps/answer/144361):

1. Open Google Maps and search for the place. If it has no listing, touch and hold the map to drop a pin.
2. Tap the place's name or address at the bottom.
3. Tap **Share**. On Android, if you don't see it, tap **More** first.
4. Choose **Copy** or send the link to yourself.

You get a short link that usually starts with `maps.app.goo.gl`.

### On a computer

Open the place in Google Maps, click **Share**, then **Send a link** and **Copy link**. For a route, click **Directions**, choose the route, then **Share** and copy the link.

### Will the link stop working?

Google turned off many old goo.gl short links in 2025, and Maps share links use a goo.gl address. Google's [announcement](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/) says links "generated via Google apps (such as Maps sharing) will continue to function." Maps share links are safe to print.

## Step 2: Place link or directions link?

This is the choice most guides skip.

**A place link** opens your listing: name, photos, reviews, opening hours and a **Directions** button. Use it for a shop, a restaurant or an office, where people want to check you're open before they set off.

**A directions link** opens the route to you straight away, from wherever the person is standing. Use it for an event, a wedding, a pop-up or a venue that's hard to find, where nobody needs your reviews, just the way there.

Google publishes the official format for both in its [Maps URLs documentation](https://developers.google.com/maps/documentation/urls/get-started). You can type these by hand:

| What it opens | Link format |
|---|---|
| A place or address | `https://www.google.com/maps/search/?api=1&query=` followed by the name or address |
| Directions to a place | `https://www.google.com/maps/dir/?api=1&destination=` followed by the name or address |
| Directions on foot | add `&travelmode=walking` to the directions link. Other options are `driving`, `bicycling`, `transit` and `two-wheeler` |

Use `+` for spaces, so a hall becomes `destination=St+Marks+Church+Hall+Leeds`. Always open your link before you print it. A vague name can pick a place with the same name in another town, so a full address is safer.

**No address?** For a farm gate, a field entrance or a marquee in a park, drop a pin and share that. Google's [Plus Codes](https://support.google.com/maps/answer/7047426) give any spot a short code, which is handy to print next to the QR code as a backup.

## Step 3: Make the code

**For a location that will never change.** Paste the link into our free [QR code generator](/qr-code-generator) and download. This makes a static code: the Maps link is stored in the pattern. It never expires and doesn't depend on us, but you can't change it after printing.

**For an event, a venue you might change, or scan counts.** Use a dynamic code. It stores a short link, and the short link forwards to Google Maps. To make one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste the Maps link.
3. Add a logo or colours if you like, pick PNG or SVG under **Download as**, and click **Generate & Download**.
4. If the venue moves, open the code, choose **Edit QR code** and paste the new Maps link into **Destination URL**. Every printed invitation, flyer and sign opens the new location from then on.

Print the code at least 2 to 3 cm wide on an invitation or a flyer, and much bigger on a sign people read from the car park. Our [flyer QR code guide](/blog/qr-code-for-flyers) has a size table by distance.

## What iPhone users see

Most iPhones have Apple Maps, and plenty don't have Google Maps installed. When an iPhone user scans a Google Maps link, it opens in the Google Maps app if they have it, or in the browser if they don't. The browser version shows the place and offers directions, so the code still works for them. On Android, Google's documentation says the link opens the Maps app.

If you'd rather send iPhone users to Apple Maps, there are two options:

- **Print two codes,** one labelled Google Maps and one Apple Maps. Simple, but it takes space and people scan the wrong one.
- **Use one code with a device rule.** In iShortn, open the code's **Targeting Rules**, add a rule for **Operating system** is **iOS**, set it to **Redirect to URL** and paste an Apple Maps link to the same place. To get that link, find the place in Apple Maps and copy it from **Share**. Everyone else goes to Google Maps.

Targeting rules are on Pro, with up to 3 rules per link. Test it on both kinds of phone before you print.

## Where location QR codes work well

- **Invitations and save-the-dates.** Weddings, parties, school events and church services, especially at a venue guests haven't been to. Use a directions link.
- **Event flyers and tickets.** One code for the venue, and a dynamic code if the venue isn't confirmed yet when the flyers go to print.
- **Shop windows, receipts and business cards.** A place link, so people can save you and see your hours. For reviews rather than directions, see our [Google review QR code guide](/blog/qr-code-for-google-reviews).
- **Trade show and conference materials.** The stand location, the after-event venue or the car park. See [QR codes for trade shows](/blog/qr-codes-for-trade-shows).
- **Holiday lets and rentals.** A place link in the welcome folder for the nearest shop, beach or station. For the Wi-Fi and guidebook codes hosts use most, see [QR codes for your Airbnb](/blog/qr-code-for-airbnb).
- **Moving premises.** Put a dynamic code on the "we've moved" sign and the new business cards. When you open a second branch, you can change it without reprinting.

For a page with the map, the date and your other links together, an iShortn bio page can hold a Google Map embed next to your buttons. Paste the full Google Maps address for the embed, not the `maps.app.goo.gl` short link. Our page on [QR codes and links for events](/solutions/events) covers the rest of an event's printed material.

## Count the scans

Google Maps doesn't tell you how people found your listing from a printed code. A dynamic code counts each scan before it opens the map, with the time, a rough location and the device type. Give the invitations, the flyers and the sign their own codes and you can see which one people use. We don't know who scanned, and nobody signs in to anything.

## What it costs

- **Free, no account.** Static codes from the [QR code generator](/qr-code-generator). They never expire.
- **Free account.** 5 dynamic codes you can point at a new location at any time, with scan counts for the last 7 days. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of scan history, device rules that send iPhones to Apple Maps, and codes on your own domain, such as `go.yourshop.com/find-us`.

See [pricing](/pricing) for the full comparison.

## Questions

### How do I make a QR code for my location for free?

Find the place in Google Maps, tap **Share**, copy the link and paste it into a free QR code generator. The code works for as long as the link does.

### Does Google Maps make QR codes?

Google's help pages document one QR code: the review code in Google Business Profile, which opens the review form, not the map. For a location, copy the share link and use a QR code generator.

### Can a QR code open directions instead of the map?

Yes. Use a directions link, such as `https://www.google.com/maps/dir/?api=1&destination=` followed by the address. Scanning it starts the route from wherever the person is.

### Do Google Maps QR codes work on iPhone?

Yes. They open in the Google Maps app if it's installed, or in the browser if it isn't. To send iPhones to Apple Maps instead, use a dynamic code with an iOS device rule.

### Can I change the location after printing?

Only with a dynamic QR code. Open the code, paste the new Maps link as its destination, and every printed copy opens the new location.

### Do maps.app.goo.gl links expire?

Google says links made by its own apps, including Maps sharing, keep working, even though it turned off many other goo.gl links. A static code built from one keeps working too.

## Make a code that follows the venue

If your shop isn't moving, a free static code is all you need. For events, invitations and anything where the venue could still change, make the code dynamic now and avoid a reprint.

**[Create a free account for editable QR codes →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
