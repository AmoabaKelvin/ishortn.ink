---
date: 2026-12-17T00:30:00
version: 2.32.9
title: Short links now pass query parameters to your page
shortDesc: Parameters on a short URL, like fbclid, gclid or ref, now reach the destination, so ad pixels can match visits to clicks
category: improved
---

## Parameters on the short URL reach your page

When a short link was opened with a query string, such as `ishortn.ink/sale?fbclid=...`, the redirect used to drop it. Now those parameters are added to the destination URL.

This matters most for ads. Meta, Google, TikTok and Microsoft add a click ID (`fbclid`, `gclid`, `ttclid`, `msclkid`) to the ad URL, and their pixels read it from the landing page to match visits to ad clicks. With a short link in an ad, that ID now arrives with the visit.

- **Your destination wins on conflicts.** If the destination already has a parameter with the same name, such as a `utm_source` you set on the link, its value is kept.
- **Geo and device rules get them too.** Parameters are added to whichever destination the visitor is sent to.
- **Password-protected links** don't forward parameters.

Read more in the [short links docs](/docs/short-links) and in our guide to [link clicks vs landing page views](/blog/link-clicks-vs-landing-page-views).
