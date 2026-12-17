---
title: "Can You Use a URL Shortener in Facebook, Google or TikTok Ads?"
seoTitle: "URL Shortener for Facebook, Google and TikTok Ads"
description: "Meta accepts a short link as an ad's website URL. Google Ads disapproves most of them. TikTok publishes no rule. What each platform allows, and how to keep fbclid, gclid and ttclid through the redirect."
date: "2026-12-20"
updated: "2026-12-20"
author: "Kelvin Amoaba"
tags: ["url shortener", "facebook ads", "google ads", "tiktok ads", "click tracking", "guide"]
published: true
---

You can use a short link as the website URL of a Facebook or Instagram ad, as long as it goes straight to the page the ad describes. In Google Ads, keep shorteners out of the final URL, because Google's destination mismatch policy names them as a reason for disapproval. TikTok doesn't publish a rule on shorteners, so test before you spend.

On every platform, the short link has to pass the ad's click ID through to your page. If it drops `fbclid`, `gclid` or `ttclid` on the way, your pixel can't connect the visit to the ad, and conversions go unreported.

## The rules by platform

| Platform | Short link as the ad's destination? | Click ID the platform adds | Source |
| --- | --- | --- | --- |
| Facebook and Instagram (Meta) | Yes, if it opens the page the ad promises, with no cloaking or extra steps | `fbclid` | [Meta spam policy](https://transparency.meta.com/policies/community-standards/spam/) |
| Google Ads | No. Put your landing page in the final URL | `gclid` | [Google destination mismatch policy](https://support.google.com/adspolicy/answer/16428020) |
| TikTok | No published rule. Keep it to one redirect and test it | `ttclid` | [TikTok Click ID](https://ads.tiktok.com/resources/help/article/tiktok-click-id) |
| Microsoft Advertising | Follow the Google advice: the page has to match the final URL | `msclkid` | [Microsoft Advertising auto-tagging](https://learn.microsoft.com/en-us/advertising/bulk-service/account?view=bingads-13) |

## Facebook and Instagram ads

Meta's advertising policies don't mention URL shorteners. What they ban is cloaking, which means showing Meta's reviewers different content from what people see, and "deceptive redirect behavior", such as a page that makes people solve a captcha or watch an ad before they reach the content. A short link that redirects once to your own product page is neither.

Three rules keep a short link safe in a Meta ad:

1. **Point it at the page the ad describes.** Meta reviews the landing page, and the product in the ad has to be on it.
2. **Use a domain people recognise.** The link shows in the browser bar while your page loads. `go.yourshop.com/winter` looks like you. A random code on a shortener's domain looks like it could be anything.
3. **Don't add a password, a splash page or a cloaking feature.** Any step between the tap and your page can get the ad rejected, and it also costs you visitors.

When someone taps the ad, Meta adds `fbclid` to the URL, along with anything you put in the ad's URL parameters field. Meta's developer docs describe `fbclid` as a parameter "passed with the URL of an advertiser's website when a user clicks an ad", and the pixel reads it from the page address to [match the visit to the ad click](https://developers.facebook.com/documentation/ads-commerce/conversions-api/parameters/fbp-and-fbc). If you run ads to get purchases or leads, the pixel needs that value on your page, so the short link has to forward it.

Why the clicks Meta reports never match the visits your link or analytics records is a separate question. Our guide to [link clicks vs landing page views](/blog/link-clicks-vs-landing-page-views) covers it.

## Google Ads

Google is strict here. Its [destination mismatch policy](https://support.google.com/adspolicy/answer/16428020) lists "Expanded URLs from shorteners that don't lead to the final URL" and final URLs that redirect to a different domain as reasons for disapproval. The fix Google gives is to replace a final URL that "uses a URL shortener, redirect service, or automatically redirects to a different domain" with the direct destination.

So for Search, Shopping and Performance Max ads:

- **Put your real landing page in the final URL.**
- **Leave auto-tagging on.** Google adds `gclid` to that page's URL after the click, and Google Ads conversion tracking reads it there. Google's [auto-tagging help](https://support.google.com/google-ads/answer/3095550) says that if your own site redirects, you should "make sure the GCLID is passed to the final landing page".
- **Don't use a short link as a tracking template either.** Google says third-party click trackers have to come from a Google-certified provider, and that uncertified ones can get ads disapproved.

Short links still help around Google ads, just not inside them. Use them in the YouTube video description, on the flyer that runs alongside the campaign, or in the follow-up email. Google Ads doesn't count clicks in those places, and a short link does.

Microsoft Advertising works much the same way: it adds `msclkid` to the landing page URL when auto-tagging is on, and it expects the page people land on to match the final URL. Use your landing page there too.

## TikTok ads

TikTok's ad policies don't say anything about URL shorteners that we could find. Its ad specs ask for an HTTPS landing page that works on Android and iOS, and they list deep-link and "smart link" redirect types that some formats don't support. Keep it to one redirect. Every extra hop is one more page the ad review has to follow, and one more place a click ID can get lost.

If you use a short link in a TikTok ad:

- Let it redirect once, straight to your HTTPS landing page.
- Check that `ttclid` arrives. TikTok calls it "a tracking parameter appended to a landing page URL when you click on an ad on TikTok", and it matches the click IDs in events from the TikTok Pixel or Events API to your campaigns.
- If the ad is rejected for its landing page, swap in the direct URL before you change anything else.

For your organic TikTok profile, a short link in the bio is fine and common. Our [TikTok link shortener](/tiktok-link-shortener) makes one in a few seconds.

## Does your shortener pass click IDs through?

A short link forwards parameters when it takes whatever is added to the short URL, such as `?fbclid=abc`, and puts it on the destination it redirects to. Without that, the click ID stops at the shortener. Here's what the main shorteners say, and what we saw when we added test parameters to public links on 17 December 2026:

| Shortener | What its docs say | What our test showed |
| --- | --- | --- |
| iShortn | All parameters forwarded on every plan, including Free ([docs](/docs/short-links#query-parameters)) | `fbclid`, `gclid`, `ttclid`, `msclkid`, UTM tags and custom parameters all arrived |
| Bitly | Parameter passing ["is only available with an Enterprise plan, and comes with an added cost"](https://support.bitly.com/hc/en-us/articles/4416831519373-What-is-parameter-passing) | On two bit.ly links, `fbclid`, `gclid` and `ttclid` arrived. `msclkid`, UTM tags and custom parameters were dropped |
| Dub | ["Parameter passing is built into every single Dub link"](https://dub.co/help/article/parameter-passing), free plan included | Everything arrived |
| Short.io | Merges the short URL's parameters into the destination by default ([docs](https://docs.short.io/articles/features/features/understanding-and-managing-query-string-parameter-merging-in-short.io)) | Not tested |
| Rebrandly | ["All branded links"](https://support.rebrandly.com/hc/en-us/articles/224766767-Forward-Parameters-Variables-to-the-Landing-Page) forward parameters | Not tested |
| TinyURL | Not documented | Everything arrived |

Our Bitly result covers two links on accounts we don't control, so your plan may behave differently. Run the test below on your own link before a campaign goes live.

The shorteners also differ when the same parameter is on both sides. Dub and Short.io let the value on the short URL replace the one in the destination. iShortn keeps the destination's value. If your destination already has `utm_source=newsletter`, a visit with `?utm_source=fb` still lands with `utm_source=newsletter`. When you want the ad platform to fill in a UTM tag, for example through Meta's URL parameters field, leave that tag out of the destination.

## Test a short link before the ad goes live

This takes a minute and catches most problems:

1. Take your short link and add made-up click IDs: `go.yourshop.com/winter?fbclid=test1&gclid=test2&ttclid=test3`.
2. Open it in a private browser window, on your phone if the ad runs on mobile.
3. Look at the address bar on the page you land on. All three test values should be there, along with any UTM tags you put in the destination.
4. If one is missing, the shortener or a redirect on your own site is removing it. Fix that before the campaign starts, because the clicks you pay for while it's broken won't be attributed later.

The test visit shows up in your short link's stats like any other click.

## Setting up a short link for a Meta or TikTok ad

1. **Tag the destination.** Add `utm_source`, `utm_medium` and `utm_campaign` to your landing page URL, using `paid_social` as the medium so Google Analytics files the visits under Paid Social. Our [UTM naming convention](/blog/utm-naming-convention) has a full list, and the free [UTM builder](/utm-builder) adds the tags for you.
2. **Shorten it on your own domain,** with one link per ad or ad set, so the click counts sit next to the matching row in Ads Manager.
3. **Run the parameter test above.**
4. **Paste the short link as the ad's website URL.**
5. **Compare three numbers after a few days:** the platform's link clicks, the short link's clicks and the sessions in your analytics. [How to track link clicks](/blog/how-to-track-link-clicks) explains what each one counts.

## Common questions

### Can I use Bitly links in Facebook ads?

Yes. Meta's ad policies don't mention shortened links. Bitly's help center lists parameter passing as an Enterprise feature, and in our test two bit.ly links passed `fbclid` but dropped UTM tags added to the short URL. Run the parameter test before you rely on one, and use a branded domain if you can.

### Can I use a URL shortener in Google Ads?

Not in the final URL. Google's destination mismatch policy names URL shorteners and redirects to another domain as reasons for disapproval. Use your landing page as the final URL and keep auto-tagging on.

### Do short links hurt ad performance?

A redirect adds a short wait before your page starts loading. Meta counts a landing page view only once your page loads, so put the short link on a fast host and keep it to one redirect.

### What is fbclid, and should I remove it?

`fbclid` is the click ID Meta adds when someone taps an ad. The Meta Pixel uses it to match the visit to the ad. Leave it on the URL for ad traffic. Stripping it means Meta can't attribute those visits.

### Does iShortn forward parameters on the free plan?

Yes. Every iShortn plan forwards the parameters on a short link to its destination, including targeting-rule destinations. The one exception is password-protected links, which shouldn't be used in ads anyway.

## Make a short link for your next ad

[Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=url-shortener-for-ads) to make tracked short links that pass ad click IDs through. The free plan includes 30 links and 1,000 tracked clicks a month. [Pro](/pricing) is $8 a month and adds 3 custom domains, so your ad links can run on your own address.
