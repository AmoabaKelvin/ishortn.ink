---
title: "One QR Code for the App Store and Google Play: How It Works and What It Costs"
seoTitle: "One QR Code for App Store and Google Play"
description: "One QR code can send iPhones to the App Store, Android phones to Google Play and everyone else to your website. How it works, a 10-minute setup, the iPad catch, and what each tool charges."
date: "2026-12-30"
author: "Kelvin Amoaba"
tags: ["qr code", "app download", "dynamic qr code", "device targeting", "guide"]
published: true
---

Yes, one QR code can work for both iPhone and Android. The code holds a short link, and the short link checks which phone opened it: iPhones go to your App Store page, Android phones go to Google Play, and anything else, such as a laptop, goes to your website. You print one code instead of two and nobody has to pick the right badge.

This guide explains how that works, how to set one up, the one device that catches people out (the iPad), and what the tools that do it charge. We make iShortn, a link shortener with QR codes, and our version of this is a Pro feature. Every competitor detail comes from that company's own pricing or help pages, read on 4 December 2026.

## The short answer

- **Can one QR code work for Apple and Android?** Yes, if the code is dynamic. It opens a short link that redirects by operating system.
- **Can a free static QR code do it?** No. A static code stores one URL, so it can only open one store.
- **What you need:** your App Store link, your Google Play link, and a website page for everyone else.
- **What it costs:** Short.io includes it on its free plan. iShortn includes it on Pro at $8 a month. QR TIGER starts at $7 a month, Bitly at $29 and Dub at $30. Details are in the table further down.

## How a single app download QR code works

A normal QR code stores a URL in its pattern. Point it at `apps.apple.com/...` and every phone that scans it opens the App Store, including Android phones that can't install anything there.

An app download code stores a short link instead, such as `go.yourapp.com/get`. When someone scans it, the link service reads the phone's operating system from the request and redirects:

| Who scans | Where they go |
|---|---|
| iPhone | Your App Store page |
| Android phone | Your Google Play page |
| Everyone else (laptops, most iPads, anything unrecognised) | Your website |

This all happens in a fraction of a second, and the person scanning just sees their store open. Because the rules live behind the short link, you can change them after the code is printed: add a new store link, swap the fallback page, or point the code at a launch page while the app is in review.

## Get your store links first

You need the public listing URL from each store, not a link to your developer console.

- **App Store:** find your app on apps.apple.com in a browser and copy the address. It looks like `https://apps.apple.com/us/app/your-app/id1234567890`. Apple also has an official [marketing tools page](https://developer.apple.com/app-store/marketing/guidelines/) that makes App Store links, badges and its own QR codes, but those point at the App Store only.
- **Google Play:** the format is `https://play.google.com/store/apps/details?id=` followed by your package name, as described in Google's [linking guide](https://developer.android.com/distribute/marketing-tools/linking-to-google-play), for example `https://play.google.com/store/apps/details?id=com.yourcompany.app`.
- **Fallback:** a page on your website about the app, ideally with both store badges on it. This is where desktops and most iPads land, so make it useful.

Open each link on a phone before you go on. A typo here is printed on every flyer.

## How to set it up in iShortn

1. In iShortn, open **QR Codes**, click **New QR Code** and choose the **Link** type. Paste your website page or one of your store links as the destination.
2. Add your logo and colours if you like, then download the code: PNG for screens, SVG for print.
3. Open the code again and expand **Targeting Rules**. Under **App download link**, click **Set up**. If the destination is a store link, iShortn suggests this for you.
4. Fill in **App Store URL**, **Google Play URL** and **Website URL**. The website becomes the code's main destination, for everyone who isn't on an iPhone or Android phone. iShortn won't accept a store link there, so nobody gets stranded in the wrong store.
5. Click **Add 2 rules** and save. The printed code now sends each phone to its own store.

The same setup works on any short link, under **New Link**, if you also want a link for your bio, emails or ads.

Targeting rules are a Pro feature, and the app download setup uses 2 of the 3 rules Pro allows on each link. You can keep the third for something else, such as sending visitors from one country to a local page.

**Test it on real devices before you print.** Scan the code with an iPhone and an Android phone, open the short link on a laptop, and check that each one lands in the right place.

## The iPad catch

Since iPadOS 13, Safari on iPad identifies itself as a Mac. Apple's WebKit team [put it this way](https://webkit.org/blog/9674/new-webkit-features-in-safari-13/): "Safari on iPad will now send a user-agent string that is identical to Safari on macOS", with the exception of iPad mini. A rule that sends iOS to the App Store therefore misses most iPads, and they get your fallback page instead.

That's not a disaster as long as the fallback page has an App Store badge on it. It's one more reason to make the fallback a real page about your app, not your homepage. If your app is iPad-heavy, such as a drawing or kids' app, you could also add a rule that sends macOS visitors to the App Store, since Apple's App Store pages open on Macs too.

## Where to put the code

App download codes do best where people already have their phone out and a reason to install:

- **At the till or counter.** "Order ahead next time" next to a QR code.
- **On packaging and inserts** for products with a companion app. Our [product packaging QR guide](/blog/qr-code-on-product-packaging) covers size and placement on labels.
- **On flyers and posters.** See [how to put a QR code on a flyer](/blog/qr-code-for-flyers) for size and quiet zone.
- **On receipts and delivery bags** for restaurants and shops with loyalty apps.
- **At events and trade stands.** One code per stand tells you which placement drove installs. Our [trade show QR guide](/blog/qr-codes-for-trade-shows) shows how.
- **In slides and on screens,** where a laptop viewer scans with their phone.

Two practical points. Store badges have rules of their own: Apple asks you not to modify, angle or animate its badge, and Google says its badge should be the same size as or larger than other store badges. And put a short line of text next to the code, such as "Scan to get the app", so people know what they'll get.

## Measuring installs from your QR code

Every scan is a click on the short link, so you can see scans over time, by country and by device. In iShortn, the link's analytics also show which targeting rule matched each visit. That tells you how many iPhone, Android and fallback visitors each code sent, which is close to a split of store traffic by platform.

Scans aren't installs. For installs, look in App Store Connect's App Analytics and the Google Play Console, and compare the dates with your print run or campaign. If you use separate codes for separate placements, such as a counter sign and a flyer, the scan counts tell you which one to print again.

## What each tool charges for a single app download code

| Tool | One code for both stores | Cheapest plan with it | Notes | Source |
|---|---|---|---|---|
| **iShortn** | Yes, via iOS and Android targeting rules | Pro, $8/mo or $80/yr | Unlimited QR codes on Pro, 3 rules per link, 3 custom domains | [Pricing](/pricing) |
| **Short.io** | Yes, mobile targeting | Free | "Mobile targeting is available in every price plan." Pro is $18/mo | [Short.io docs](https://docs.short.io/articles/features/features/how-to-use-mobile-targeting) |
| **QR TIGER** | Yes, "App Stores" QR type | Regular, $7/mo, for 12 dynamic codes | Not on its free plan, which also caps codes at 500 scans | [QR TIGER pricing](https://www.qrcode-tiger.com/payment) |
| **Uniqode** | Yes, Mobile App QR | Essential, $9/mo billed yearly | 14-day trial, then dynamic codes need a plan | [Uniqode pricing](https://www.uniqode.com/pricing) |
| **Bitly** | Yes, routing by platform | Growth, $29/mo billed yearly ($348) | "Available starting on Growth plans and above" | [Bitly dynamic routing](https://bitly.com/pages/features/dynamic-routing/) |
| **Dub** | Yes, device targeting | Pro, $30/mo | "Only available on Pro plans and above" | [Dub help](https://dub.co/help/article/device-targeting) |
| **QR Code Generator PRO** | Yes, App Store QR type | Paid plan after a 14-day trial | Pricing page doesn't say which plan includes it | [QR Code Generator](https://www.qr-code-generator.com/solutions/app-qr-code/) |

Prices change, so check the live pages before you buy.

If all you need is one app download code, and you don't care about your own domain or other codes, Short.io's free plan does the job and costs nothing. iShortn makes more sense once the code is part of something bigger: several codes for different placements, a custom domain like `go.yourapp.com` on everything you print, and scan analytics for a year.

Where iShortn falls short: no mobile deep linking (opening a specific screen inside an installed app), which Bitly includes on Premium and Short.io on Team. Our codes open the store page or your website.

If you make apps or games, our [page for app and game developers](/solutions/app-developers) shows how studios use one link for both stores in posts, trailers and press kits as well as on print.

## Questions

### Can one QR code work for both iPhone and Android?

Yes. Make a dynamic QR code whose short link redirects by operating system: iOS to the App Store, Android to Google Play, and everything else to your website. A static code can't do this, because it stores a single URL.

### Is there a free QR code for both the App Store and Google Play?

Short.io's free plan includes mobile targeting. Most QR generators keep this on paid plans: QR TIGER from $7 a month, Uniqode from $9 and Bitly from $29. On iShortn it's part of Pro at $8 a month.

### What happens when someone scans it on a computer or an iPad?

They go to your fallback page, usually a page on your site about the app. Safari on most iPads reports itself to websites as a Mac, so those iPads land there too. Put App Store and Google Play badges on that page.

### Can I change the store links after printing the QR code?

Yes, with a dynamic code. Edit the targeting rules or the fallback, and printed codes pick up the change straight away. That's useful if your app's listing URL changes or you add a new store.

### Does an app download QR code open my app if it's already installed?

Not with store links alone. The store page opens and shows an **Open** button instead of **Get** or **Install**. Opening a specific screen in the app needs deep linking, which is a different feature.

### How big should an app download QR code be?

At least 2 by 2 cm (about 0.8 inches) for something scanned at arm's length, and larger for posters seen from further away. Keep a clear margin around the code, and test the printed proof with both an iPhone and an Android phone.

## Make your app download code

Put one code on your packaging, flyers and counter cards, and let each phone find its own store.

**[Create your iShortn account →](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=one-qr-code-for-app-store-and-google-play)**

Free to start, with 30 links a month and 5 dynamic QR codes. App download routing, unlimited QR codes and 3 custom domains are on Pro for $8 a month or $80 a year.
