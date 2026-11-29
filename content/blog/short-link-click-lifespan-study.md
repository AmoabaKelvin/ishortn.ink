---
title: "How Long Do Short Links Get Clicks? Data From 368 Links (2026 Study)"
seoTitle: "How Long Do Short Links Get Clicks? 2026 Study"
description: "Original iShortn data: a short link gets 16% of its first six months of clicks on day one, a quarter after day 60, and about 3 in 10 recorded clicks look automated."
date: "2026-12-01"
tags: ["link analytics", "click tracking", "research", "data study"]
published: true
---

Ask how long a shared link stays useful and the usual answer is a few hours, maybe a day. The figure people quote most comes from a [2011 Bitly analysis](https://searchengineland.com/why-second-chance-tweets-matter-after-3-hours-few-care-about-socially-shared-links-92125) that put the half-life of a popular link at about three hours. We wanted to check it against our own data, so we looked at how clicks arrive on short links created on iShortn in 2026.

The short version: links last much longer than that. The first day matters, but most clicks come later, and a real share come months later. Along the way we found something less comfortable. About 3 in 10 of the clicks we recorded in the last 30 days didn't look like people.

## Key findings

- A short link gets **16%** of its first six months of clicks on the day it's created, **44%** in its first week and **65%** in its first 30 days.
- **A quarter of clicks (25%) arrive after day 60**, and 12% after day 120. 63% of links were still being clicked more than 90 days after they were made.
- The median link reached half of its first-60-day clicks **four days** after it was created. Only a quarter of links got there on day one.
- About **3 in 10 recorded clicks (31%) looked automated**, even after the usual bot filter: 15% came from cloud data-centre locations, 13% had no identifiable browser or device, and 2% arrived in bursts of 30 or more a minute on a single link. On the strictest count it is still more than 1 in 5.
- Clicks from inside social apps (Facebook, Instagram and TikTok's built-in browsers) were **more than 99% mobile**. Links opened from other websites were **65% desktop**.

Source: iShortn, November 2026 analysis of 72,334 clicks on 368 short links (created February to September 2026) and 53,677 recorded clicks (30 October to 28 November 2026). You're welcome to use these figures and charts with a link to this page.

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

## About 3 in 10 recorded clicks didn't look like people

To see who clicks, we looked at every click recorded on eligible accounts in the 30 days to 28 November 2026: 53,677 clicks across 1,119 accounts.

All of these had already passed the bot filter at the redirect, which drops visits whose browser identifies itself as a crawler. Many still looked automated.

![Bar chart: clicks that got past the bot filter, by what they looked like. Looked human 67%, from cloud data-centre towns 15%, no identifiable browser or device 13%, bursts of 30+ a minute on one link 2.2%, developer testing 2.1%.](/images/blog/short-link-click-lifespan-study/chart-3-automated-clicks.png)

- **15%** came from places where the big cloud providers run data centres. Small US towns such as Ashburn in Virginia, Council Bluffs in Iowa and Boardman in Oregon, which have far more servers than residents, made up 7% on their own. Email security scanners, link-preview services and monitoring tools run in these places. They open links to check them before a person does.
- **13%** had no browser or device we could identify.
- **2.2%** came in bursts of more than 30 clicks a minute on the same link.
- Another **2.1%** came from developers testing their own links on their own computers. That's people, but not an audience.

That leaves about two thirds of recorded clicks that looked like real visitors. The size of the gap surprised us. Some of the data-centre traffic will be real people, on VPNs or simply living in San Jose, so treat 31% as an upper estimate. Counting only the small data-centre towns, clicks with no identifiable browser and the bursts, the automated share is still 22%. But if a link sent in an email gets a burst of desktop clicks from Virginia and Oregon a few seconds after the send, those clicks are probably the recipients' mail filters, not the recipients.

Any tool that counts redirects sees this traffic. The habit to build is to look at where and when clicks happen before trusting the total.

## Where a link is shared decides the device

Among the 36,123 clicks that looked human, we compared devices by where the click came from.

![Bar chart: share of human-looking clicks made on a phone or tablet. Inside a social app more than 99%, no referrer 40%, another website 35%, all human-looking clicks 44%.](/images/blog/short-link-click-lifespan-study/chart-4-mobile-by-source.png)

Clicks from inside social apps were almost all mobile, at more than 99%. Clicks with no referrer, which covers emails, chat apps, typed links and QR codes, were 40% mobile. Clicks from other websites were 35% mobile, or 65% desktop.

Overall, 44% of human-looking clicks were on a phone or tablet. We'd be careful with that number. Some automated desktop traffic is surely still in it, and the mix depends heavily on what people link to. The split by source is the more useful finding: a page you share in Instagram stories needs to work on a phone, while a link on a partner's website will often open on a laptop.

## What to do with this

1. **Wait a week before you judge a link.** Day-one clicks were 16% of six-month clicks in our data, so a 24-hour check shows a small part of the result. Compare campaigns at the same age, such as 7 or 30 days after launch, and give printed or saved links a month.
2. **Never delete or repoint an old link without checking its clicks.** Six in ten links were still being clicked after three months. If a campaign has ended, send the link to a useful page instead of a dead one.
3. **Check where suspicious clicks come from.** A spike of desktop clicks from data-centre towns right after an email send is usually scanners. Look at the [location and device breakdown](/blog/how-to-track-link-clicks) before reporting the number.
4. **Use one link per placement.** A separate link for the newsletter, the bio and the flyer, each with its own [UTM tags](/blog/utm-naming-convention), lets you see which ones keep sending clicks after launch week.
5. **Build the landing page for the device the channel sends.** Social traffic is mobile. Website referrals are often desktop.

## Methodology

**Data.** Click records from iShortn, a link shortener used mostly by small businesses, creators, freelancers and individuals. A click is one request to a short link that reached the destination redirect. All figures are aggregates. We looked at no destination URLs, link names or visitor identities for this analysis, and the study reports no group of fewer than 50 clicks.

**Lifespan cohorts.** Six-month cohort: links created 6 February to 31 May 2026 with at least 50 clicks in their first 180 days (287 links, 186 accounts, 59,866 clicks). Sixty-day cohort: links created 6 February to 29 September 2026 with at least 50 clicks in their first 60 days (368 links, 236 accounts, 72,334 clicks). Day 0 is the calendar day (UTC) the link was created, so it is a partial day. Shares are pooled across links. No single account contributed more than 5% of the clicks in either cohort. Daily counts combine raw click records with the daily rollups iShortn keeps after raw records expire. The study starts in February 2026 because rollups before 6 February 2026 are incomplete.

**Automated-traffic and device sample.** All clicks recorded from 30 October to 28 November 2026 on eligible accounts (53,677 clicks, 1,119 accounts). We classed a click as automated if it had no identifiable browser or device, came from one of 25 locations with large cloud data-centre clusters where the traffic we recorded was mostly desktop (for example Ashburn, Boardman, Council Bluffs, Boydton, Moses Lake, The Dalles, San Jose and Santa Clara in the US, and Groningen in the Netherlands). The strict count uses only eight small US towns: Ashburn, Boardman, Council Bluffs, Boydton, Dulles Town Center, Moncks Corner, Moses Lake and The Dalles, or arrived as part of more than 30 clicks on the same link in the same minute. Clicks referred by localhost were counted as developer testing. City and country come from IP geolocation, which is approximate. The device analysis uses the 36,123 clicks left after these filters.

**Exclusions.** We excluded iShortn's own and admin accounts, banned, restricted and deleted accounts, any account with a link blocked for abuse, accounts that link to online-gambling sites, and the hidden links behind bio pages. For the lifespan cohorts we also excluded accounts that came within 50 clicks of the Free plan's monthly click cap in any month, because clicks above the cap aren't recorded and that would cut off a link's tail.

**Limits.** Links with fewer than 50 clicks behave differently and aren't in the lifespan cohorts. The sample leans toward small accounts, and a big-brand campaign may behave differently. The automated-traffic filter is a heuristic. It will miss some bots and catch some people.

## FAQ

### How long does a short link keep getting clicks?

In our data, months. A typical short link got 16% of its first six months of clicks on the day it was created and 65% in the first 30 days. A quarter arrived after day 60, and 63% of links were still clicked after 90 days.

### What is the half-life of a short link?

The median link in our 60-day cohort reached half of its 60-day clicks four days after it was created. A quarter of links reached half on their first day, and 40% took more than a week.

### Are short link click counts inflated by bots?

Partly. After the standard bot filter, about 3 in 10 clicks we recorded still looked automated, and more than 1 in 5 on the strictest count. Most came from cloud data-centre locations or had no identifiable browser. Email security scanners and link-preview services account for much of it.
