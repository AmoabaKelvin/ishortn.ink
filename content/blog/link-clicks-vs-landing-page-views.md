---
title: "Link Clicks vs Landing Page Views in Meta Ads: Why the Numbers Don't Match"
seoTitle: "Link Clicks vs Landing Page Views in Meta Ads"
description: "Link clicks count taps on your ad. Landing page views count the times your page loaded. Why Meta's two numbers differ, what the ratio tells you, and how to get a third count you own."
date: "2026-12-19"
updated: "2026-12-19"
author: "Kelvin Amoaba"
tags: ["meta ads", "facebook ads", "link analytics", "click tracking", "guide"]
published: true
---

In Meta Ads Manager, link clicks count the taps on links in your ad. Landing page views count the times your website loaded after one of those taps. The second number is almost always smaller, because some people tap and leave before your page appears, and because a link click can go somewhere other than your website.

Meta describes the two metrics as "related to each other, but they aren't the same" in its help article on [link clicks and landing page views](https://www.facebook.com/business/help/172641445757289). This guide goes through what each one counts, why the gap opens, how to read it, and how to add a third count of visits that doesn't come from Meta.

## The three numbers side by side

| Number | What it counts | Who counts it |
| --- | --- | --- |
| Clicks (all) | Every click on the ad, including likes, comments, shares, profile clicks and photo expands | Meta |
| Link clicks | Clicks on links in the ad that go to the destinations set in the ad, on or off Facebook and Instagram | Meta |
| Outbound clicks | Clicks that take people off Facebook and Instagram | Meta |
| Landing page views | Times your page loaded after a click on the ad | Meta, through the Meta Pixel or its in-app browser |
| Short link clicks | Every request that reached your tracked link, minus bots | Your link shortener |

Most advertisers compare the second and fourth rows. The last row is the one you control, and it sits between them.

## What Meta counts as a link click

Meta defines [link clicks](https://www.facebook.com/business/help/659185130844708) as "the number of clicks on links within the ad that led to advertiser-specified destinations, on or off Meta technologies." Swipes and other gestures count too.

"On or off Meta technologies" matters. According to Meta's article on [link clicks and outbound clicks](https://www.facebook.com/business/help/284415655604125), a link click can be:

- a tap on the image or the call-to-action button of a Traffic ad
- a tap on a URL in the ad text
- a tap that opens a full-screen format such as a lead form, Instant Experience or collection
- a tap that goes straight to a website or app store from the ad in Feed

Only some of those reach your website. A tap that opens an Instant Experience is a link click. If the person then taps through to your site from inside it, Meta reports that second tap as an [outbound click](https://www.facebook.com/business/help/186560398499760), and only as an outbound click.

[Clicks (all)](https://www.facebook.com/business/help/787506997938504) is wider still. It adds post reactions, comments, shares, clicks on your Page name or profile picture, and taps that expand a photo or video. That's why it's always the biggest of the click numbers.

### What "inline link clicks" means

If you pull reports through the Marketing API or a reporting tool built on it, you'll see `inline_link_clicks`. Meta's developer blog defined it in 2016 as "the number of clicks on links to select destinations or experiences, on or off Facebook-owned properties," with a fixed 1-day click attribution window ([Link Clicks Updates](https://developers.facebook.com/ads/blog/post/v2/2016/03/16/link-clicks-updates/)). It's the API name for the link clicks you see in Ads Manager. "Inline" doesn't mean links inside the ad text only, though at least one reporting tool's documentation says so.

## What Meta counts as a landing page view

A [landing page view](https://www.facebook.com/business/help/646884317670110) is "the number of times a click on an ad resulted in the successful loading of a destination web page, mobile app or shop on Meta technologies."

Meta can see the page load in two ways, both listed on its [website landing page views](https://www.facebook.com/business/help/361750134220832) page:

1. The Meta Pixel is installed on the page and fires when it loads.
2. The person opened your page in the Facebook or Instagram [in-app browser](https://www.facebook.com/business/help/206578174518231), which is where ad links open by default on mobile.

When neither signal is complete, Meta fills the gap with a model. Its definition says "statistical modeling may be used to account for some events," and the metric carries the "may be estimated" label. Meta's page on [estimated metrics](https://www.facebook.com/business/help/metrics-labeling) says estimated numbers come from "statistical sampling or modeling, not a straight count." So landing page views are partly a count and partly an estimate. Link clicks aren't labelled that way.

## Why link clicks are higher than landing page views

Meta gives two reasons in its [comparison article](https://www.facebook.com/business/help/172641445757289):

- "The web page isn't fully loading or the app failed to open after a link click."
- "You may have specified multiple link click destinations while creating an ad that doesn't click through to your landing page."

In practice, the first reason covers a lot of behaviour. Someone taps, sees a white screen for three seconds on a slow mobile connection, and swipes back to the feed. Someone taps by accident while scrolling and backs out at once. A cookie banner or a heavy script holds up the page so the pixel fires late, or not at all, before the visitor leaves.

The second reason catches ads that send people to a lead form, an Instant Experience or your Facebook Page. Those taps are link clicks that were never going to load your website.

Two smaller things widen the gap on some accounts:

- **No pixel on the page.** If the visitor chose to open the link in their phone's own browser, Meta's in-app browser never saw the load. Without a pixel, Meta can only model that view.
- **Comparing unique and total numbers.** [Unique link clicks](https://www.facebook.com/business/help/491429337684346) count accounts, not clicks, and Meta calculates them from sampled data. Divide landing page views by unique link clicks and you're mixing two kinds of number.

## How to read the ratio

Divide landing page views by link clicks for the same ad and the same dates. If an ad had 400 link clicks and 300 landing page views, 75% of clicks became a loaded page.

I wouldn't chase a benchmark for this. Your own ratio, tracked over time and compared across ads, tells you more:

- **One ad has a much lower ratio than the others.** Check where its links go. It may point to a slower page, or its format may send taps to a lead form or Instant Experience.
- **Every ad's ratio drops in the same week.** Something changed on the site. A new script, a pop-up, a slower host or a broken pixel are the usual suspects.
- **The ratio is low and you have no pixel.** Part of the gap may be the views Meta couldn't count directly. Install the pixel before you blame the page.

### Which one to optimise for

Meta's own advice, in its [landing page view best practices](https://www.facebook.com/business/help/203012060587398), is to optimise for landing page views over link clicks if you want traffic to specific pages, "since the former can improve traffic quality." If you want sales or leads, Meta suggests optimising for conversions first. It says a conversion-optimised ad set "needs to get about 50 or more of the conversion it's optimized for per week," and that landing page views are a reasonable fallback when you get fewer than that or don't have purchase events set up yet.

## A third number: the clicks your short link records

Meta's two numbers come from Meta. If you send the ad to a tracked short link, you get a count that doesn't depend on Meta's pixel or its model. Every time someone's browser asks for the short link, the redirect records a click and sends the visitor on to your page.

That count sits between Meta's two:

- It starts after the tap, so taps that went to a lead form or your Page never reach it.
- It records the visit when the redirect happens, before your page loads, so people who leave during a slow load still show up.

That gives you a way to split the gap in two. If link clicks are 400, short link clicks are 370 and landing page views are 300, then about 30 taps never reached your link, and about 70 people reached it but didn't stay long enough for the page to count. The first gap is about the ad format and its destinations. The second is about your page. These are example figures, and real ones won't line up exactly, because Meta models part of its landing page views.

### Bots and scanners

A short link only helps if its count is people. Links get fetched by things that aren't people: link preview crawlers, security scanners, scripts.

iShortn leaves known bots and crawlers out of your analytics. That includes Meta's own link preview crawler, `facebookexternalhit`, which fetches a link to build its preview card. iShortn also leaves out clicks from the cloud and mail-security networks where link scanners run, unless the visit has the headers a real browser sends when a person clicks. Our post on [bot clicks on email links](/blog/email-link-bot-clicks) explains how those scanners behave.

Your link's analytics then split what's left into two numbers. **Human clicks** come from browsers and apps, and the Facebook and Instagram in-app browsers count as human. **All clicks** also includes requests from scripts, HTTP clients and headless browsers. The [analytics docs](/docs/analytics) explain both.

On Pro, you can turn on **Verified Clicks** for a link. iShortn then checks that each click came from a browser that loaded the redirect page, and shows a verified count next to the total. Of the counts a link can give you, that one comes closest to Meta's landing page view.

The referrer column helps too. Taps from the Facebook and Instagram apps show up as `facebook` and `instagram`, so you can separate ad traffic from the same link shared elsewhere.

## Setting up a tracked link for a Meta ad

1. **Make one short link per ad.** A link per ad lets you put its clicks next to that ad's row in Ads Manager. Name the links so you can match them later.
2. **Put your UTM tags in the destination.** Add `utm_source`, `utm_medium` and `utm_campaign` to the page URL you paste into the short link, so your web analytics can tie the visit to the ad too. Our [UTM naming guide](/blog/utm-naming-convention) has a scheme that keeps them consistent.
3. **Use a domain people recognise.** People see it in the browser bar while your page loads, and anyone who copies the link sees it too. A short link on your own domain, like `go.yourshop.com/winter`, looks like yours. Pro includes 3 custom domains.
4. **Point the link straight at the page the ad describes.** Meta reviews the ad's landing page, and its [spam policy](https://transparency.meta.com/policies/community-standards/spam/) bans cloaking and "deceptive redirect behavior." A plain redirect on your own domain to your own page is neither. Don't add a password or link cloaking to an ad link.
5. **Compare like with like.** Use the same dates and time zone in both tools, as Meta recommends in its guide to [reporting differences](https://www.facebook.com/business/help/511923449323749).

### Click IDs pass through

When someone taps an ad, Meta adds a click ID called `fbclid` to the URL, plus any parameters from the ad's URL parameters field. Meta's developer docs say the pixel reads `fbclid` from the page URL and stores it in the `_fbc` cookie to [match visits to ad clicks](https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/fbp-and-fbc).

An iShortn link forwards the query parameters on the short URL to your page, so `fbclid` and anything from the URL parameters field arrive with the visit and the pixel can read them. If the destination already has a parameter with the same name, such as a `utm_source` you put in it, the destination's value is kept.

What that means for you depends on how you run ads:

- **You boost posts or run Traffic ads without a pixel.** The short link is your only count of visits that you own, and the parameters still reach your web analytics.
- **You optimise for purchases or leads through the pixel.** The short link can be the ad's website URL, because the pixel still gets the click ID. Leave the UTM tags you want Meta to set out of the destination, since the destination's own values win on a clash.

## When the numbers disagree in other ways

**Your short link shows more clicks than Meta's link clicks.** The short link counts everyone who opens it, not just people who tapped the ad. If someone copies the link into a group chat, or the ad is shared and opened later, those visits count on the link but not as ad clicks. The referrer and date breakdowns usually show where the extra visits came from.

**Countries don't match.** iShortn works out location from the visitor's IP address. Meta says on its page about [ad clicks in third-party tools](https://www.facebook.com/business/help/1396683767238520) that IP-based tools can place clicks outside your targeted area when people use a VPN, a proxy or mobile data, while Meta uses data people have added to their accounts, such as their current city. Expect some clicks from countries you didn't target.

**You were charged for clicks that look fake.** Meta says it doesn't charge for clicks it decides are [invalid](https://www.facebook.com/business/help/211248262238771), such as repetitive or accidental clicks and clicks from bots or fake accounts. If your short link shows far fewer human clicks than Meta reports link clicks, and the gap isn't explained by lead forms or Instant Experiences, send both numbers to Meta support.

## Frequently asked questions

### What is the difference between link clicks and landing page views?

Link clicks count taps on links in your ad, whether they lead to your website or somewhere on Facebook or Instagram. Landing page views count the times your page loaded after a click, measured by the Meta Pixel or Meta's in-app browser, and partly estimated.

### Why are my landing page views lower than link clicks?

People leave before the page finishes loading, or some of your ad's links go to destinations other than your website, such as a lead form or Instant Experience. A missing or slow pixel can also leave some loads uncounted.

### Is it better to optimise for link clicks or landing page views?

Meta recommends landing page views when you want traffic to your site, because it aims the ads at people likely to wait for the page to load. If you want sales or leads and your ad set gets about 50 conversions a week, Meta suggests optimising for conversions instead.

### What are inline link clicks?

It's the Marketing API name for link clicks. Meta defines it as clicks on links to destinations or experiences on or off Facebook, counted with a 1-day click window.

### What is the difference between link clicks and outbound clicks?

Outbound clicks only count clicks that take people off Facebook and Instagram. A link click can also open a full-screen format on Meta, like an Instant Experience, and the tap from there to your website is reported only as an outbound click.

### Can I use a short link as the destination of a Meta ad?

Yes, if it goes straight to the page the ad promises. Use a domain you own. The `fbclid` click ID Meta adds, and any other parameters on the short URL, are forwarded to your page, so the pixel can still match visits to ad clicks. Google Ads is stricter: see [URL shorteners in Facebook, Google and TikTok ads](/blog/url-shortener-for-ads).

## Count the visits yourself

[Create a free iShortn account](/auth/sign-up) to make a tracked short link and see human clicks, countries, devices and referrers for each ad. The free plan includes 1,000 tracked clicks a month. [Pro](/pricing) is $8 a month or $80 a year, adds custom domains and Verified Clicks, and tracks 10,000 clicks a month.
