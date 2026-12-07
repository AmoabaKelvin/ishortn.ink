---
title: "How to Change Where a Bitly Link Goes (and How Many Times You Can)"
seoTitle: "Edit a Bitly Link Destination: Steps and Limits"
description: "You can change a Bitly link's destination on paid plans only. Bitly calls it a redirect and caps it: 5 a month on Core, 20 on Growth, 110 on Premium. Steps, limits and what to do on Free."
date: "2026-11-29"
author: "Kelvin Amoaba"
tags: ["bitly", "edit link", "redirect", "qr code", "url shortener"]
published: true
---

Yes, you can change where a Bitly link goes after you've shared it, but only on a paid plan, and only a few times a month. Bitly calls a destination change a "redirect". Bitly's [pricing page](https://bitly.com/pages/pricing) lists none on Free, 5 a month on Core, 20 on Growth and 110 on Premium. The short link stays the same, and any QR code attached to it follows the new destination.

To do it, open **Links** in Bitly, click the pencil icon on the link, click **Redirect** next to the destination URL, enter the new URL and click **Redirect** again.

We make iShortn, so weigh what we say about our own product accordingly. The Bitly facts here come from Bitly's pricing page and help center, checked on 28 November 2026. Bitly changes its plans often, so check those pages before you decide anything.

## Bitly redirect limits by plan

| Plan | Price | Redirects a month | Short links a month |
|---|---|---|---|
| Free | $0 | None | 5 |
| Core | $10/month, billed yearly only | 5 | 100 |
| Growth | $29/month billed yearly | 20 | 500 |
| Premium | $199/month billed yearly | 110 | 3,000 |
| Enterprise | Custom | Custom | Custom |

The limit covers links and QR codes together. Bitly's help article ["What are my monthly limits?"](https://support.bitly.com/hc/en-us/articles/11243274022413-What-are-my-monthly-limits) says link redirects include bit.ly links, links on your custom domain and QR codes. Changing the URL behind a QR code uses up the same allowance as changing a link. For everything else each plan includes, see [Bitly pricing, plan by plan](/blog/is-bitly-worth-it).

Two more rules from the help center change how far those numbers go:

1. **A redirect also counts as a new link.** ["How do I redirect a Bitly Link?"](https://support.bitly.com/hc/en-us/articles/230900588-How-do-I-redirect-a-Bitly-Link) says a redirected link "counts against your monthly link limit", and that once you hit the link limit you can't redirect anything until the next month starts. On Core, five redirects use five of your 100 links too. Bitly's API article, ["How do I redirect links via the Bitly API?"](https://support.bitly.com/hc/en-us/articles/19002537149965-How-do-I-redirect-links-via-the-Bitly-API), says the opposite for API redirects: they use a redirect "but will not consume a Short Link." If the difference matters to you, make one change and check the usage numbers in your account.
2. **Limits reset at the end of each calendar month, at midnight UTC.** That's from ["When do my monthly limits reset?"](https://support.bitly.com/hc/en-us/articles/10796542543373-When-do-my-monthly-limits-reset). Unused redirects don't roll over.

## How to change a Bitly link's destination

From Bitly's help article on redirecting a link:

1. Log in to Bitly and click **Links** in the left sidebar.
2. Find the link. Search or filters help if you have a lot of them.
3. Click the pencil icon to edit it.
4. Next to the destination URL, click **Redirect**. If a warning appears, click **Yes, continue**.
5. Enter the new URL and click **Redirect**.

The short link now opens the new page. If the link has a QR code or sits on your Bitly Page, those point to the new page as well.

Bitly keeps a redirect history for each link. Open the link from your list and scroll down to see every past destination, how many clicks each one got and how long each was live. That's useful when you want to know how a link did before and after a change.

### Changing a Bitly QR code's destination

QR codes work the same way, from the **QR Codes** page. Click the pencil icon, click **Redirect**, then **Yes, continue**, enter the new URL and click **Save changes**. Bitly's article ["How do I redirect a Bitly Code?"](https://support.bitly.com/hc/en-us/articles/7995084842765-How-do-I-redirect-a-Bitly-Code) says this works on all paid plans and that the code's short link changes with it. It also counts toward both your redirect limit and your link limit.

Printed codes don't need reprinting. The pattern on paper stays the same, and only the page it opens changes.

### Changing it through the API

Send a `PATCH` request to `/v4/bitlinks/{bitlink}` with the new URL in `long_url`. The same monthly redirect limit applies.

## Don't change the back-half when you mean the destination

The back-half is the part after the slash, as in `bit.ly/spring-menu`. Bitly's edit screen lets you change it, and Bitly's help article ["What happens when I edit a link's back-half?"](https://support.bitly.com/hc/en-us/articles/21972882834445-What-happens-when-I-edit-a-link-s-back-half) explains what that does:

- Bitly creates a new link card with its own click data. The old card stays.
- The old back-half keeps working and goes to the same destination.
- You can't use the old back-half again on that domain.
- If the link had a QR code, Bitly creates a new QR code for the edited link.

That last point catches people out. A new back-half means a new code, and the code you printed still opens the old address. If the page behind a printed code has moved, change the destination with **Redirect** and leave the back-half alone.

## Why you can't edit your Bitly link

If the **Redirect** option isn't there, or Bitly won't let you save, it's usually one of these:

- **You're on Bitly Free.** Free includes no redirects at all.
- **You made the link without logging in.** Bitly's [anonymous link FAQ](https://support.bitly.com/hc/en-us/articles/32500359495565-Free-Short-Link-Generator-Anonymous-Link-FAQ) says links created without an account "cannot be managed, redirected, or otherwise customized", and can't be moved into an account later. The fix Bitly suggests is to create a new link in an account and replace the old one wherever you shared it.
- **You've used this month's redirects or links.** You wait until the month resets, buy extras or upgrade.

### Buying more redirects

On some plans you can buy extra redirects for the current month from **Settings > Billing and usage > Purchase extras**. Bitly's article ["How many additional links or redirects can I purchase?"](https://support.bitly.com/hc/en-us/articles/14392537571981-How-many-additional-links-or-redirects-can-I-purchase) says Growth can buy them one at a time, up to 15 more a month, and Premium up to 60 more. Extras don't carry over to the next month. The card on file is charged on the first day of the next month.

## If you're on Bitly Free

You can't change the destination of a free Bitly link, so the only fix Bitly offers is a new link. For a link in an email or a bio, that's annoying but quick. For anything printed, like a menu, a flyer, a sign or packaging, it means a new QR code and a reprint.

For the next thing you print, put the code on a link you can edit. Any of these works:

- **A Bitly paid plan,** if 5 to 20 changes a month is enough for you.
- **A page on your own website,** such as `yoursite.com/menu`, that you redirect or update yourself. It costs nothing if you already run a site, but you won't get scan counts unless your site tracks them.
- **A link tool that doesn't count edits.** On iShortn you can change a link's destination as often as you like on every plan, including Free. Editing doesn't use up any of your monthly links either. Free includes 30 links a month and 5 dynamic QR codes with scan counts. Pro is $8 a month.

There's one thing iShortn doesn't have yet. It keeps no redirect history the way Bitly does, so if you want before-and-after numbers, note the date you changed the destination.

Our [Bitly free plan limits](/blog/bitly-free-plan-limits) post lists every other cap on Free. [Bitly alternatives](/blog/bitly-alternatives) compares six other options, and [iShortn vs Bitly](/compare/bitly) compares the two of us feature by feature.

## Changing a destination on iShortn

1. Open the link's menu in the [dashboard](/dashboard) and choose **Edit link**.
2. Paste the new destination and save.

Visitors go to the new URL straight away. We check every new destination against threat lists before it goes live, the same check new links get. For QR codes, open the code and edit the destination there, and printed copies follow the change. Through the API, send a `PATCH` to the [update a link](/docs/api/update-link) endpoint. [Editing a link](/docs/short-links#editing-a-link) in our docs has the details.

Like Bitly, changing the alias (our name for the back-half) gives the link a new address, so do that before you share a link, not after.

## Moving your Bitly links instead

If you're tired of counting redirects, you can move. How much moves depends on the domain your links use:

- **Links on your own domain,** like `go.yourbrand.com/menu`, can keep their exact addresses. You export from Bitly, point the domain at the new tool and import the file. Printed QR codes that open those addresses keep working.
- **Links on bit.ly** can't move, because Bitly owns that domain. They keep working on Bitly. You can bring their destinations across and use new short links from then on.
- **Links on Bitly's complimentary domain** stay with Bitly. Bitly registered the domain for you and says it can't be transferred.

iShortn imports Bitly's CSV export as it is, with no editing. [Move your links from Bitly](/docs/migrate-from-bitly) walks through it step by step, including the DNS records to swap. CSV import and custom domains are on Pro and Ultra. If you're also thinking about leaving Bitly, read [how to cancel Bitly without breaking your links](/blog/cancel-bitly-subscription) first.

## Questions

### Can I edit a Bitly link for free?

You can edit its title and tags on a free account. You can't change its destination. Bitly's pricing page lists no redirects on Free, and the first plan that includes them is Core at $10 a month, billed yearly.

### How many times can I change a Bitly link's destination?

There's no limit per link, only per account per month: 5 redirects on Core, 20 on Growth, 110 on Premium and a custom number on Enterprise. Every change to any link or QR code uses one.

### Does changing the destination change the short link?

No. A redirect keeps the same short URL and only changes where it goes. Changing the back-half does create a new short URL. The old one keeps working.

### Will my printed Bitly QR code still work after I change the destination?

Yes, if you used **Redirect**. The code opens the same short link, which now goes to the new page. If you changed the back-half, Bitly creates a new QR code, and the printed one still opens the old address.

### Do I lose my click history when I redirect a Bitly link?

No. Bitly keeps the link's clicks and shows a redirect history with the clicks each destination got.

### Does a redirect count as a new link in Bitly?

According to Bitly's help article on redirecting links in the app, yes. Each redirect counts toward your monthly link limit as well as your redirect limit. Bitly's API article says API redirects don't use a short link, so the two pages disagree.

## Try iShortn

If you'd like to fix a link without checking how many changes you have left this month, [create a free iShortn account](/auth/sign-up). It takes about a minute and needs no card. Destination edits are unlimited on every plan, and the free plan includes 5 dynamic QR codes. When you want your own domain, [Pro is $8 a month](/pricing).
