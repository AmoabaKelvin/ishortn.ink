---
title: "Dead and Changed Link Shorteners and QR Tools, 2025-26"
seoTitle: "Dead URL Shorteners and QR Tools: goo.gl, ow.ly"
description: "A checked list of 19 link shorteners, QR code generators, URL expanders and UTM builders that shut down or changed, with dates, sources, what happens to old links and what to do."
date: "2026-12-15"
tags: ["link rot", "url shortener", "qr code", "goo.gl", "reference"]
published: true
---

This page lists link shorteners, QR code generators, URL expanders and UTM builders that have shut down, changed hands or changed in a way that breaks old links or old instructions. Each entry gives the date, a source, what happens to links made with the tool, and what to do about it. Some of these tools closed years ago, but library guides, course pages and help articles still recommend them, so they're here too.

Every entry was checked on 14 December 2026. Where the company published a notice, help page or FAQ, we link to that. We also requested each domain on that day and recorded what it returned. When we couldn't find a notice from the company itself, the entry says so.

We make iShortn, a link shortener, so we have a stake in this topic. The list covers tools of every kind and doesn't rank anyone. If you spot a change or a mistake, email support@ishortn.ink and we'll check it and update the page.

## The short version

- **goo.gl.** Google stopped making new links in 2019. On 25 August 2025 it switched off the goo.gl links that showed no activity in late 2024. Links that were still in use, and links made by Google apps such as Maps, still redirect.
- **Firebase Dynamic Links.** Links on `page.link` and custom domains still work today. Google's FAQ now gives **11 January 2027** as the shutdown date, later than the 25 August 2025 date that many guides repeat. After the shutdown every link returns a 404.
- **ow.ly.** You can only make new ow.ly links inside Hootsuite now. Old ow.ly links still redirect.
- **Google Chart API QR codes.** The `chart.googleapis.com` image service returns a 404, so web pages and spreadsheets that built QR images from it now show a broken image. QR codes already printed still scan, because the image itself holds the data.

## Shut down or shutting down

| Tool | What changed | Date | What happens to old links | What to do | Source |
|---|---|---|---|---|---|
| goo.gl, Google URL Shortener | Stopped making links, then switched off inactive ones | No new links after 30 Mar 2019. Inactive links switched off 25 Aug 2025 | Links that showed no activity in late 2024 return a 404. Other links, and goo.gl links made by Google apps such as Maps, still redirect | Open each link you rely on. If it redirects with no warning, Google kept it. If it 404s, find the destination and publish a new link | [Google Developers Blog, 18 Jul 2024, updated 1 Aug 2025](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/) |
| Firebase Dynamic Links | Deprecated, shutting down | Deprecation announced 2023. Shutdown 11 Jan 2027 | Work until 11 Jan 2027, then return a 404. `page.link` subdomains go away | Export your link metadata from the Firebase console. Move app links to Android App Links and iOS Universal Links, or to a deep-linking provider on your own domain | [Firebase Dynamic Links deprecation FAQ](https://firebase.google.com/support/dynamic-links-faq) |
| x.co, GoDaddy's shortener | Link creation ended years earlier, then redirects stopped | Redirects ended 4 Jun 2022 | Dead. The x.co domain now redirects to a for-sale listing | Replace with a link on a domain you control | [Domain Incite, June 2022](https://domainincite.com/27936-as-godaddy-shutters-url-shortener-could-x-co-come-back-on-the-market) |
| bit.do | Service doesn't respond | We found no shutdown notice | The domain still resolves, but requests time out, so links don't open | Look up the original destination in the Wayback Machine and publish a new link | Our test, 14 Dec 2026 |
| Linkpop, Shopify's link-in-bio tool | Retired | 7 Jul 2025 | Addresses on linkpop.com that we requested return a 404, and the home page redirects to shopify.com | Move the page to any link-in-bio service and update the link in your social profiles | [Shopify App Store listing](https://apps.shopify.com/linkpop), [Coywolf, 5 Jun 2025](https://coywolf.com/news/ecommerce/shopify-is-shutting-down-linkpop/) |
| Koji, link in bio | Bought by Linktree and closed | Announced 14 Dec 2023. Closed 31 Jan 2024 | withkoji.com no longer loads, so Koji pages are gone | Rebuild the page elsewhere and update profile links | [TechCrunch, 14 Dec 2023](https://techcrunch.com/2023/12/14/linktree-acquires-link-in-bio-platform-koji-in-its-second-investment-of-the-year/) |
| Google Chart API QR codes | Image Charts turned off | Deprecated 20 Apr 2012. Google switched it off for hours at a time from January 2024, and 404 reports began in April 2024 | Any page, email or sheet that builds QR images from `chart.googleapis.com` shows a broken image. Printed codes still scan | Swap the image URL for another QR API, such as goQR's `api.qrserver.com` or QuickChart | [Google Visualization API group, Jan 2024](https://groups.google.com/g/google-visualization-api/c/Pzzya6ed14g) |

## Still running, but changed

| Tool | What changed | Date | What happens to old links | What to do | Source |
|---|---|---|---|---|---|
| ow.ly, Hootsuite | No longer available on its own. New links only inside the Hootsuite dashboard | Hootsuite gives no date | Old links still redirect. Codes that don't exist go to a Hootsuite "lost ow.ly" page | Use Hootsuite for new ow.ly links, or any other shortener outside it | [Hootsuite's Ow.ly page](https://www.hootsuite.com/pages/owly) |
| j.mp, Bitly | No longer offered as a domain for new links | Bitly gives no date | Bitly says existing j.mp links remain active. Old j.mp links redirected in our test | Make new links on bit.ly or another service | [Bitly help article](https://support.bitly.com/hc/en-us/articles/4423884643725-What-happened-to-j-mp-and-bitly-com-short-links) |
| adf.ly | Taken over by Linkvertise | Announced 23 Aug 2022 | Links pass through a Linkvertise migration page and then Linkvertise's own steps before the destination | Replace with direct links | [Linkvertise announcement video](https://www.youtube.com/watch?v=EtjayoaWXg0) |
| Kaywa QR Code generator | You must join and be verified before you can make a code | Notice undated, on the page as of 14 Dec 2026 | Existing codes aren't affected by this change | Join Kaywa, whose free plan still includes static codes, or use another generator | [qrcode.kaywa.com](https://qrcode.kaywa.com/) |
| TagMyDoc | Renamed Convoflo | October 2023 | tagmydoc.com redirects to convoflo.com. We couldn't confirm whether old TagMyDoc QR codes still open their documents | Ask Convoflo before you reprint anything | [Convoflo announcement](https://www.convoflo.com/en/blog/say-hello-to-convoflo-our-new-name-same-vision-of-excellence) |
| Effin Amazing UTM Builder | Renamed UTM.io | Not dated | effinamazing.com redirects to mcgaw.io. The Chrome extension listing is now UTM.io | Install UTM.io from the same listing, or use Google's Campaign URL Builder | [What is UTM.io?](https://help.utm.io/article/22-what-is-utm-io) |
| Google Campaign URL Builder | Moved to a new address | Not dated | ga-dev-tools.appspot.com redirects to the new address, so old links still work | Link to ga-dev-tools.google/campaign-url-builder | Our test, 14 Dec 2026 |
| Polr demo site, polr.me | The open-source project's old demo domain now belongs to someone else | polr.me re-registered 20 Oct 2024 | polr.me and demo.polr.me redirect to an unrelated website | Link to the project at polrproject.org or its GitHub repository, which are both online | Our test and WHOIS, 14 Dec 2026, [polrproject.org](https://polrproject.org/) |

## URL expanders that are gone

These tools showed where a short link leads before you clicked it. Security guides still list them.

| Tool | What changed | Date | Today | What to do | Source |
|---|---|---|---|---|---|
| longurl.org | Gone | The Internet Archive's last copy is from March 2016 | The domain has no DNS record | Use a working expander, listed below | Our test, 14 Dec 2026 |
| untiny.me | Gone | The Internet Archive's last copy is from March 2020 | The domain has no DNS record | Use a working expander | Our test, 14 Dec 2026 |
| urlxray.com | The domain now hosts a German-language magazine | Not dated | No expander on the site | Use a working expander | Our test, 14 Dec 2026 |
| Unshorten.It! Chrome extension | Removed from the Chrome Web Store | Not dated | The store listing is blank. The unshorten.it website still works | Use the website or another expander | Our test, 14 Dec 2026 |

## Notes on the big three

### goo.gl

Google stopped new users from creating goo.gl links on 13 April 2018 and shut the goo.gl console and API on 30 March 2019. Existing links kept working, and Google [pointed people to Firebase Dynamic Links](https://developers.googleblog.com/en/transitioning-google-url-shortener-to-firebase-dynamic-links/), Bitly and Ow.ly.

On 18 July 2024 Google said all goo.gl links "will no longer return a response after August 25th, 2025". Its reason was that "more than 99% of them had no activity in the last month". From 23 August 2024 some links showed a warning page first. Then, on 1 August 2025, Google [changed the plan](https://blog.google/technology/developers/googl-link-shortening-update/). It said it had "adjusted our approach in order to preserve actively used links". Only links that showed no activity in late 2024, which were the ones showing the warning page, were switched off on 25 August 2025. Links generated by Google apps, such as Maps sharing, were never part of the shutdown.

If you have a list of goo.gl links, open each one. A link that redirects with no warning still works. A link that returns a 404 is gone for good, and Google offers no way to bring it back. The Web Science and Digital Libraries group at Old Dominion University found that the Wayback Machine had [archived at least 1.3 million goo.gl URLs](https://ws-dl.blogspot.com/2025/08/2025-08-03-wayback-machine-has-archived.html) before the switch-off, so the archive is the first place to look for a lost destination.

### Firebase Dynamic Links

Google announced in 2023 that it would retire Firebase Dynamic Links, its app-link service on `page.link` subdomains and custom domains. The shutdown was set for 25 August 2025, the same day as the goo.gl switch-off, and many articles still say the service ended then. It didn't. The [Firebase FAQ](https://firebase.google.com/support/dynamic-links-faq) now says: "On January 11th, 2027, Firebase Dynamic Links will shut down." Until then new and existing links keep working. After it, "All links clicked will return a HTTP 404 status response to end users", and the `.page.link` domains "will no longer be available". A `page.link` link we tested on 14 December 2026 still redirected.

If you have Dynamic Links in emails, printed material or app onboarding, you have until 11 January 2027 to replace them. Export your link metadata first, since the FAQ says Google deletes it after the shutdown.

### ow.ly

Hootsuite's [Ow.ly page](https://www.hootsuite.com/pages/owly) says: "Previously, Ow.ly was available to everyone. However, to increase security for our users, we've moved the Ow.ly link shortener into the Hootsuite dashboard." So guides that send readers to ow.ly to shorten a link no longer work, because the ow.ly home page returns a 404. Existing ow.ly links are a different matter. The ones we tested still redirect to their destinations.

## How to check a short link yourself

1. Open it in a private browser window. A redirect to the right page means it works.
2. To see the destination without visiting it, use a URL expander such as [unshorten.it](https://unshorten.it/), [CheckShortURL](https://checkshorturl.com/), [WhereGoes](https://wheregoes.com/) or [ours](/url-expander). Each shows the address the link leads to.
3. From a terminal, `curl -sI https://goo.gl/abc123` prints the HTTP status and, for a working link, a `location:` line with the destination.
4. If the link is dead, search for it in the [Wayback Machine](https://web.archive.org/). An archived copy of the short link often shows where it used to go.

## How to replace them

A short link can't move to another service, because the domain belongs to the company that runs it. A goo.gl, ow.ly or j.mp address will only ever do what Google, Hootsuite or Bitly decide. Fixing a dead one means finding the destination, making a new link and updating every place it's published.

To avoid doing this twice, put links that need to last on a domain you own. Most paid shorteners support custom domains, and self-hosted ones such as [YOURLS](https://yourls.org/), [Shlink](https://shlink.io/), Kutt and Polr run on your own server. If the service behind your domain ever closes, you point the domain at a new one and recreate the same paths. For printed QR codes, a static code that holds your own website's address doesn't depend on any provider. A dynamic code depends on the provider staying up and on your plan.

What we offer, since we make iShortn:

- The [URL expander](/url-expander) shows every redirect hop and needs no account.
- The [free QR code generator](/qr-code-generator) makes static codes with no sign-up, as PNG or SVG.
- A free account includes 30 new links a month and 5 dynamic QR codes that don't expire.
- On Pro and Ultra, [CSV import](/docs/bulk-import) turns a spreadsheet of destinations into new short links in one upload, on your own [custom domain](/docs/custom-domains) if you connect one.
- You can export all your links as CSV or JSON on every plan, and iShortn is [open source](/open-source-url-shortener), so you can run it yourself.

For more on why links stop working, see [what a URL shortener is and how it fails](/blog/what-is-a-url-shortener), [why QR codes stop working](/blog/qr-code-stopped-working) and [do short links expire](/blog/do-short-links-expire).

## Frequently asked questions

### Do goo.gl links still work?

Some do. On 25 August 2025 Google switched off the goo.gl links that showed no activity in late 2024. Links that were still in use, and goo.gl links made by Google apps such as Maps, still redirect. Open a link to find out which group it's in.

### When do Firebase Dynamic Links stop working?

On 11 January 2027, according to Google's Firebase FAQ. Links on `page.link` and on custom domains keep working until then, and return a 404 afterwards.

### Do ow.ly links still work?

The ones we tested in December 2026 still redirect. You can't make new ow.ly links outside Hootsuite, though.

### Why did my Google Chart QR code stop showing?

The `chart.googleapis.com` Image Charts service returns a 404. Google deprecated it in 2012 and began switching it off in 2024. Replace the image URL with another QR API or generator. Codes you already printed still scan.

### Can I redirect a dead goo.gl link to a new address?

No. Only Google controls goo.gl. Find where the link used to go, make a new link and update the places that publish the old one.

### Is Kaywa's QR code generator still free?

Kaywa's page says you can make unlimited static codes free of charge, but you now have to join and be verified first. Kaywa says the verification step is temporary.

## Changes to this page

- 15 December 2026: first published. All entries checked on 14 December 2026.
