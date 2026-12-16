---
title: "How Long Do Short Links Get Clicks? Data From 368 Links (2026 Study)"
seoTitle: "How Long Do Short Links Get Clicks? 2026 Study"
description: "Original iShortn data: a short link gets 16% of its first six months of clicks on day one, a quarter after day 60, and the device depends on where it's shared."
date: "2026-12-01"
tags: ["link analytics", "click tracking", "research", "data study"]
published: true
---

Ask how long a shared link stays useful and the usual answer is a few hours, maybe a day. The figure people quote most comes from a [2011 Bitly analysis](https://searchengineland.com/why-second-chance-tweets-matter-after-3-hours-few-care-about-socially-shared-links-92125) that put the half-life of a popular link at about three hours. We wanted to check it against our own data, so we looked at how clicks arrive on short links created on iShortn in 2026.

The short version: links last much longer than that. The first day matters, but most clicks come later, and a real share come months later. Where a link is shared also decides which device opens it.

## Key findings

- A short link gets **16%** of its first six months of clicks on the day it's created, **44%** in its first week and **65%** in its first 30 days.
- **A quarter of clicks (25%) arrive after day 60**, and 12% after day 120. 63% of links were still being clicked more than 90 days after they were made.
- The median link reached half of its first-60-day clicks **four days** after it was created. Only a quarter of links got there on day one.
- Clicks from inside social apps (Facebook, Instagram and TikTok's built-in browsers) were **more than 99% mobile**. Links opened from other websites were **65% desktop**.

Source: iShortn, November 2026 analysis of 72,334 clicks on 368 short links (created February to September 2026) and 36,123 clicks recorded from 30 October to 28 November 2026. You're welcome to use these figures and charts with a link to this page.

## Most clicks come after the first day

We followed 287 short links from 186 accounts for six months after each was created, counting every click from the day it was made. Together they collected 59,866 clicks.

![Line chart: share of a short link's first-six-month clicks reached by each day. 16% on the day it's made, 44% after a week, 65% after a month, 75% after two months, 88% after four months.](/images/blog/short-link-click-lifespan-study/chart-1-cumulative-clicks.png)

The curve rises fast and then keeps rising. 16% of six-month clicks landed on the day the link was created. By the end of the first week, the total was 44%. That means more than half of a link's clicks in its first six months arrived after its first week.

The tail is long: 25% of clicks came after day 60 and 12% after day 120. Six in ten links (63%) were still getting clicks after 90 days, and half (51%) after 150 days.

Bitly's three-hour figure and ours measure different things, so they aren't directly comparable. Bitly looked at 1,000 popular links shared on social networks and counted from each link's peak. Our sample is ordinary links made by small businesses, creators and individuals. We didn't track where each one was posted, but links like these usually end up in emails, bios, documents, printed material and chats as well as social posts. That would explain the tail: a bio or a PDF keeps sending clicks long after a post has scrolled out of the feed.

## The median link takes four days to reach half its clicks

For a bigger sample we used a shorter window: 368 links from 236 accounts, created between 6 February and 29 September 2026, each followed for 60 days (72,334 clicks in total). For each link we found the day it reached half of its 60-day clicks.

![Bar chart: links by the day they reached half of their first-60-day clicks. Same day 25%, next day 10%, days 2-7 26%, days 8-30 36%, days 31-59 4%.](/images/blog/short-link-click-lifespan-study/chart-2-time-to-half.png)

A quarter of links were burst links. They got half of their clicks on the day they were made, which is the pattern you'd expect from a social post or a one-off email. Another 36% took between one week and one month to get there, and 4% took more than a month.

The median link reached its halfway point four days after it was created. In the typical case, 10% of a link's 60-day clicks came on its first day.

## Where a link is shared decides the device

To see which devices people click on, we looked at 36,123 clicks recorded on eligible accounts from 30 October to 28 November 2026 and compared devices by where each click came from.

![Bar chart: share of clicks made on a phone or tablet. Inside a social app more than 99%, no referrer 40%, another website 35%, all clicks in the sample 44%.](/images/blog/short-link-click-lifespan-study/chart-3-mobile-by-source.png)

Clicks from inside social apps were almost all mobile, at more than 99%. Clicks with no referrer, which covers emails, chat apps, typed links and QR codes, were 40% mobile. Clicks from other websites were 35% mobile, or 65% desktop.

Across the whole sample, 44% of clicks were on a phone or tablet. We'd be careful with that number, because the mix depends heavily on what people link to. The split by source is the more useful finding: a page you share in Instagram stories needs to work on a phone, while a link on a partner's website will often open on a laptop.

## What to do with this

1. **Wait a week before you judge a link.** Day-one clicks were 16% of six-month clicks in our data, so a 24-hour check shows a small part of the result. Compare campaigns at the same age, such as 7 or 30 days after launch, and give printed or saved links a month.
2. **Never delete or repoint an old link without checking its clicks.** Six in ten links were still being clicked after three months. If a campaign has ended, send the link to a useful page instead of a dead one. Short links rarely expire on their own; [do short links expire?](/blog/do-short-links-expire) covers the ways they do stop working.
3. **Look past the total.** Check the [location and device breakdown](/blog/how-to-track-link-clicks) to see where and on what a link's clicks happen before you report the number.
4. **Use one link per placement.** A separate link for the newsletter, the bio and the flyer, each with its own [UTM tags](/blog/utm-naming-convention), lets you see which ones keep sending clicks after launch week.
5. **Build the landing page for the device the channel sends.** Social traffic is mobile. Website referrals are often desktop.

## Methodology

**Data.** Click records from iShortn, a link shortener used mostly by small businesses, creators, freelancers and individuals. A click is one request to a short link that reached the destination redirect. All figures are aggregates. We looked at no destination URLs, link names or visitor identities for this analysis, and the study reports no group of fewer than 50 clicks.

**Lifespan cohorts.** Six-month cohort: links created 6 February to 31 May 2026 with at least 50 clicks in their first 180 days (287 links, 186 accounts, 59,866 clicks). Sixty-day cohort: links created 6 February to 29 September 2026 with at least 50 clicks in their first 60 days (368 links, 236 accounts, 72,334 clicks). Day 0 is the calendar day (UTC) the link was created, so it is a partial day. Shares are pooled across links. No single account contributed more than 5% of the clicks in either cohort. Daily counts combine raw click records with the daily rollups iShortn keeps after raw records expire. The study starts in February 2026 because rollups before 6 February 2026 are incomplete.

**Device sample.** Clicks recorded from 30 October to 28 November 2026 on eligible accounts, after excluding clicks with no identifiable browser or device, likely automated traffic and developers testing their own links (36,123 clicks). Device and referrer come from each click's request headers.

**Exclusions.** We excluded iShortn's own and admin accounts, banned, restricted and deleted accounts, any account with a link blocked for abuse, accounts that link to online-gambling sites, and the hidden links behind bio pages. For the lifespan cohorts we also excluded accounts that came within 50 clicks of the Free plan's monthly click cap in any month, because clicks above the cap weren't recorded during the study period and that would cut off a link's tail.

**Limits.** Links with fewer than 50 clicks behave differently and aren't in the lifespan cohorts. The sample leans toward small accounts, and a big-brand campaign may behave differently.

## FAQ

### How long does a short link keep getting clicks?

In our data, months. A typical short link got 16% of its first six months of clicks on the day it was created and 65% in the first 30 days. A quarter arrived after day 60, and 63% of links were still clicked after 90 days.

### What is the half-life of a short link?

The median link in our 60-day cohort reached half of its 60-day clicks four days after it was created. A quarter of links reached half on their first day, and 40% took more than a week.

### Do people click short links on mobile or desktop?

It depends on where the link is shared. In our data, clicks from inside social apps were more than 99% mobile, while clicks from other websites were 65% desktop. Clicks with no referrer, such as emails, chats and QR codes, were 40% mobile.
