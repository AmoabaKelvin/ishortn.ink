---
title: "Bot Clicks on Email Links: Why Your Click Count Looks Too High"
seoTitle: "Bot Clicks on Email Links: Why Counts Look High"
description: "Mail security scanners open every link in an email minutes after you send it, from cloud data centres. How to spot those clicks, and how iShortn now leaves them out."
date: "2026-12-14"
tags: ["link analytics", "click tracking", "email marketing", "bots"]
published: true
---

You send a newsletter or a sales email with a short link in it. Four minutes later the link has a dozen clicks, all from desktop Chrome, several from small towns in Virginia, Washington state and Iowa. Nobody you emailed lives there.

Those clicks are almost always mail security scanners. Before a message reaches the inbox, many company mail systems open each link in it to check for phishing or malware. The scanner runs on servers in a cloud data centre, sends a normal browser user agent, and follows your short link like a person would. Your analytics count it as a click.

We make iShortn, a link shortener with click analytics, and we found this in our own numbers first. This post covers why it happens, how to spot scanner clicks in any click report, and what iShortn now does about them.

## Why security scanners click every link

Business email often passes through a security service before anyone reads it. Microsoft Defender for Office 365 (Safe Links), Google, Proofpoint, Mimecast and Barracuda all check links in incoming mail. Microsoft's own [Safe Links documentation](https://learn.microsoft.com/en-us/defender-office-365/safe-links-about) says URLs are scanned before the message is delivered, and that URLs without a known reputation "are detonated asynchronously in the background". Detonating a link means visiting it in a sandbox to see what it does.

To a link shortener, that visit looks like a click. It's a normal web request for your short link, from a browser that says it's Chrome on Windows, and it gets redirected to your page like any other.

A few things make these clicks easy to mistake for real ones:

- **They use a real browser user agent.** Most bot filters, including the one iShortn used until now, look for words like "bot" or "crawler" in the user agent. Scanners don't send those.
- **They arrive fast.** Most land within a few minutes of the send, which is also when you're most likely to be watching the numbers.
- **They follow every link.** The logo, the main button, the footer links and the unsubscribe link can all get a click at the same moment.

The more of your list that uses a company email address, the bigger the effect. Newsletters that mostly go to Gmail and personal addresses see less of it than B2B emails sent to offices, schools and councils.

## How big the problem is

We checked our own emails. iShortn's product emails use short links, and on two of them most of the clicks came within 1 to 4 minutes of each send. On one link, 30 of 32 clicks arrived in that window. On another, 44 of 64 did. The locations were Boydton, Moses Lake, Des Moines, San Jose, Dublin and Boardman, which are towns with large Microsoft, Google and Amazon data centres. Every one of those clicks had been stored as a human click from desktop Chrome.

Across all iShortn accounts in the week of 7 to 13 December 2026, at least 8% of the clicks we recorded as human came from towns that only host data centres. That's a lower bound. Scanners in big cities don't stand out by location, so the real share is higher.

## How to spot scanner clicks in your own reports

You can check any link, on any shortener, with a few questions.

1. **When did the clicks arrive?** Look at the hourly view for the day you sent. A burst in the first few minutes, before most people have opened the email, is the first sign.
2. **Where did they come from?** Small towns with big data centres are the giveaway: Boydton (Virginia), Moses Lake (Washington) and Boardman (Oregon) came up again and again in our data. Cities with large cloud regions, such as Des Moines, San Jose and Dublin, show up too, but there the location alone doesn't tell you much.
3. **Which device?** Scanner clicks look like desktop Chrome or Edge on Windows. If an email that mostly goes to phones shows almost all-desktop clicks in the first hour, that's another sign.
4. **Did anyone arrive?** Compare clicks with visits in your website analytics for the same link and [UTM tags](/blog/utm-naming-convention). If a link shows 50 clicks and your site shows 5 sessions from it, look for scanners before you blame the landing page.
5. **Did every link get clicked at once?** If the footer link and the main button got the same number of clicks at the same minute, a program clicked them.

No single sign proves a click is fake. Two or three together usually do.

## What iShortn does about it now

iShortn now looks at the network each click comes from, not just the browser's user agent.

We keep a list of networks that host mail scanners and cloud crawlers, including Microsoft, Google Cloud, Amazon Web Services, Proofpoint, Mimecast and Barracuda. When a click comes from one of those networks, iShortn treats it the same way it already treats known bots:

- It isn't counted in your link's clicks, so the totals, charts, locations and devices on your [analytics](/blog/how-to-track-link-clicks) show people.
- It doesn't count toward your plan's monthly tracked clicks. On the Free plan, scanners no longer use up your allowance.
- The redirect still works. Everyone who opens the link, scanner or person, goes to your page as before. Only the click count changes.

Real people sometimes browse from those same networks, for example on a work laptop that routes traffic through a cloud security service, or on a cloud desktop. When a request from a listed network also carries the headers a real browser sends when someone opens a page, iShortn still counts it as a click.

Two limits are worth knowing. The check applies to clicks from now on; clicks recorded before this change stay as they were. And it's a network list, so a scanner running somewhere we haven't listed can still get through. We'll add networks to the list as we find them.

You don't need to change anything. The check is on for every account and every plan, including links on your own [custom domain](/blog/custom-short-links-for-your-brand).

## Measuring email links when scanners are around

Even with scanner clicks filtered out, a few habits keep email numbers honest.

- **Judge an email by what happened next.** Sign-ups, sales, replies and bookings can't be faked by a scanner. Clicks are a step on the way there.
- **Use one short link per email and per placement.** A separate link for the newsletter button and the footer, each with its own UTM tags, shows you which one people use. Our guide for [marketers using a URL shortener](/blog/url-shortener-for-marketers) has more on this.
- **Wait before you compare.** Most real clicks on an email don't arrive in the first few minutes. In [our study of 368 short links](/blog/short-link-click-lifespan-study), a link got 16% of its first six months of clicks on its first day. Compare emails a few days after each send, not an hour after.
- **Don't trigger automations on a single click.** If your email tool tags contacts or sends follow-ups when someone clicks, a scanner can trigger it. A visit to your site or a form fill is a safer trigger.

## Frequently asked questions

### Why do my email links have clicks right after I send them?

Usually because a mail security scanner opened them. Services such as Microsoft Safe Links, Proofpoint and Mimecast visit the links in incoming email to check for phishing, often before the message is delivered. Those visits come from cloud data centres a few minutes after the send.

### Are bot clicks on email links a sign of click fraud?

Almost never. Scanner clicks are a side effect of the recipient's email security, not someone trying to inflate your numbers. They're harmless to your link, but they make your click counts look better than they are.

### Can I stop security scanners from clicking my links?

No. The scanner runs on the recipient's side, and you can't opt out of it. What you can do is leave those clicks out of your numbers, which iShortn now does for clicks from known scanner networks.

### Does iShortn still redirect scanners to my page?

Yes. Every request is redirected as normal, so the scanner can check your page and your email reaches the inbox. iShortn only leaves the scanner's visit out of your click count.

### Do filtered scanner clicks count toward my monthly click limit?

No. Clicks iShortn treats as bot traffic, including clicks from known scanner networks, don't count toward your plan's monthly tracked clicks.

### Will my old click numbers change?

No. The network check applies to clicks recorded from the day it launched. Earlier clicks stay as they were, so a link's history from before then can still include scanner clicks.

## Track your email links

[Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=email-link-bot-clicks) and put a short link in your next email to see clicks from people, by hour, country and device.
