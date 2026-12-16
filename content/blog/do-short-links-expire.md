---
title: "Do Short Links Expire? What Bitly, TinyURL, Rebrandly and Google Actually Say"
seoTitle: "Do Short Links Expire? Bitly, TinyURL and More"
description: "Most short links don't expire, but they can stop working. What Bitly, TinyURL, Rebrandly, Short.io and Google say about link lifetimes, what happened to goo.gl, and a 20-minute new-year check for your own links."
date: "2027-01-01"
author: "Kelvin Amoaba"
tags: ["short links", "link expiration", "bitly", "tinyurl", "guide"]
published: true
---

Short answer: on most link shorteners, a short link doesn't expire unless you set it to. Bitly, TinyURL, Rebrandly and iShortn all say so. But "doesn't expire" isn't the same as "works forever". Links stop working when someone deletes them, when a plan or domain lapses, or when the service behind them shuts down, as Google's goo.gl did in 2025.

If you have short links on business cards, packaging, old posts or printed QR codes, the start of the year is a good time to check them. This post sets out what each major shortener says about link lifetimes, the ways links really die, and a quick check you can run on your own.

We make iShortn, a link shortener, so we're one of the services below. Every competitor statement is quoted from that company's own help, blog or pricing pages, read on 4 December 2026.

## What each shortener says

| Service | Do links expire by default? | What they say | Source |
|---|---|---|---|
| **Bitly** | No | "Bitly Links never expire. You can, however, set your links and QR Codes to expire." | [Bitly help](https://support.bitly.com/hc/en-us/articles/360002288272-Will-the-links-I-create-on-Bitly-ever-expire) |
| **TinyURL** | No on Free and Pro. 90 days on Bulk | "Our TinyURL links do not expire!", as long as they're made and kept "in accordance with our Terms of Use". The pricing page lists a default expiration of 90 days on the Bulk 50K plan. | [TinyURL blog](https://tinyurl.com/blog/do-tinyurls-expire/), [pricing](https://tinyurl.com/app/pricing) |
| **Rebrandly** | No | "Rebrandly links don't expire unless you explicitly set an expiration date or delete them." | [Rebrandly help](https://support.rebrandly.com/en/articles/469550-how-long-does-a-rebrandly-link-last) |
| **Short.io** | No | If you cancel, "your account automatically moves to the free plan and your links keep working within its limits." | [Short.io pricing](https://short.io/pricing) |
| **iShortn** | No | Links work until you delete them or set an expiry. QR codes keep redirecting after a paid plan ends. | [iShortn docs](/docs/short-links) |
| **Google (goo.gl)** | Shut down | Inactive goo.gl links were switched off on 25 August 2025. | [Google Developers Blog](https://developers.googleblog.com/en/google-url-shortener-links-will-no-longer-be-available/) |

A detail most answers online miss: TinyURL links made without an account "are only associated with your browser session", according to [TinyURL's help page](https://tinyurl.com/blog/help/). The link itself keeps working, but if you clear your browser you lose the list of links you made, and you can't edit or track them.

## The 5 ways a short link really stops working

### 1. Someone deletes it

This is the most common one. Bitly says that when you delete a link, "anyone clicking on the link or scanning a QR Code associated with it will get a 404 error message." Most services work the same way. Deleting an account usually deletes its links too: Rebrandly says "Deleting your account will delete your links." Watch for this when a former employee's account gets cleaned up, or when you close an old account you no longer pay for.

### 2. Someone set an expiry date

Expiry is a feature on most shorteners, and people forget they set it. A campaign link with a 30-day expiry can end up printed on a brochure that lasts three years. Rebrandly also has a workspace-wide expiration setting that [deletes links](https://support.rebrandly.com/en/articles/469602-how-do-i-set-an-expiration-date-to-delete-links-in-a-workspace) when they expire, rather than switching them off. If you want links that end on purpose, our guide to [links and QR codes that expire](/blog/expiring-links-and-qr-codes) covers how to set one up safely.

### 3. The custom domain lapses

A branded link such as `go.yourbrand.com/menu` depends on two things: the domain staying registered, and its DNS still pointing at the shortener. Bitly says links on a custom domain "continue to work as long as your DNS settings still point to Bitly and the custom domain is attached to a Bitly account."

If the domain registration expires, every link on it stops at once, and someone else can buy the domain. Domains are often registered on a card that has since expired, or by an agency or employee who has moved on. This is the failure that hurts most, because it takes out every printed link in one go. Check who owns your link domain and when it renews.

### 4. The service shuts down or changes the rules

Google announced in July 2024 that goo.gl links "will no longer return a response after August 25th, 2025". Its reason was that "more than 99% of them had no activity in the last month". In August 2025 [it changed course](https://blog.google/technology/developers/googl-link-shortening-update) to "preserve actively used links". Only links that "showed no activity in late 2024" were switched off, and goo.gl links made by Google's own apps, such as Maps sharing, kept working.

So even Google switched off part of its own link shortener. If a link matters to you, think about what happens if the company behind it changes its plans. The only full protection is a link on a domain you own, which you can point at another service. More on that below. For other link shorteners and QR tools that have closed or changed, see [our tracker](/blog/dead-url-shorteners-and-qr-tools).

### 5. The destination page is gone

The short link still works, but it redirects to a page that returns "not found". The shortener can't fix this, and you won't hear about it unless someone tells you or your tool checks for it. It happens after website redesigns, shop platform moves and expired product pages, and it's the most likely reason an old QR code "stopped working". See [why QR codes stop working](/blog/qr-code-stopped-working) for the QR side of it.

## The safest kind of short link: one on your own domain

A link on `bit.ly`, `tinyurl.com` or `ishortn.ink` belongs to that company's domain. It keeps working while the company keeps it running, and you can't take the address with you. iShortn's [Bitly migration guide](/docs/migrate-from-bitly) puts it plainly: "`bit.ly` belongs to Bitly, so those addresses can't move."

A link on your own domain is different. If `go.yourbrand.com/menu` is on your domain and you want to change providers, you point the domain at the new service and recreate the links with the same paths. Printed menus, cards and packaging keep working. That's why we recommend a custom domain for anything you print or expect to keep for years. Our [branded URL shortener guide](/blog/custom-short-links-for-your-brand) explains how to set one up.

Bitly is a special case. Its free complimentary domain is registered by Bitly, and Bitly says it can't be transferred. Links on it keep working until that registration expires. If you're relying on one, read [our guide to Bitly custom domains](/blog/bitly-custom-domain) before your plan renews.

## A 20-minute new-year check for your links

Do this once a year. Early January works well, before the year's printing starts.

1. **List the links that matter.** Anything printed (cards, packaging, signs, menus, flyers), your bio link, links in email signatures, and links in your most-viewed old posts and videos.
2. **Open each one on your phone.** For a printed code, scan the actual print. You're checking that the link redirects and that it lands on the page you expect, not a homepage or a "not found" page. The free [URL expander](/url-expander) shows every redirect step for links on any shortener.
3. **Check for expiry dates** on those links in your shortener's dashboard. Remove any that no longer make sense.
4. **Check your link domain's renewal date and who controls it.** Turn on auto-renew, and make sure the card on file is current and the account belongs to the business, not one person.
5. **Find links in accounts nobody watches**, such as an old free account, a former employee's login or an agency's workspace. Move the important ones into an account the business controls, and don't delete the old ones until the new links are printed everywhere.
6. **Fix dead destinations** by editing where the short link points. If your shortener doesn't let you edit links, which is common on free plans, you'll need new links and new prints. That's worth knowing before the next print run.

If you have more than a handful of links, a tool that checks destinations for you saves this job from becoming a chore. iShortn Pro checks link destinations once a day and emails you when one starts returning errors such as a 404, so you can fix it before people notice.

## How iShortn handles link lifetimes

- **Links don't expire** unless you set an expiry date or click limit. That works on every plan, including Free.
- **Clicks over your monthly tracked number still redirect.** On Free, up to 10,000 more a month are still recorded but hidden for 30 days, and they appear in your analytics if you upgrade.
- **QR codes keep working after a paid plan ends.** They only switch off if you set an expiry or turn them off yourself.
- **Deleted links aren't reassigned.** When you delete a link on one of our domains, its address is retired, so a printed link can't start pointing somewhere new under someone else's account. We wrote about why that matters in [hijacked Bitly links](/blog/bitly-link-hijacking).
- **Destinations stay editable on every plan,** so a dead page is a two-minute fix, not a reprint.
- **Custom domains on Pro** ($8 a month, 3 domains) give you links you can take with you, plus daily checks on where your links point.

Where we fall short: Free has no custom domain, and free click history covers 7 days. If you need years of click history, look at Pro (1 year) or Ultra.

## Questions

### Do Bitly links expire?

No. Bitly says its links "never expire" unless you set an expiry date, which Bitly offers on some paid plans. A Bitly link stops working if it's deleted, and links on a custom domain stop working if the domain stops pointing at Bitly.

### Do TinyURL links expire?

Not on the Free and Pro plans. TinyURL says its links "do not expire" as long as they follow its Terms of Use. Links on the Bulk 50K plan have a default expiration of 90 days, according to TinyURL's pricing page.

### Do free short links expire?

On the major shorteners, no. Free links on Bitly, TinyURL, Rebrandly and iShortn don't expire by default. The bigger risk for free links is that you often can't edit them, so if the destination page moves, the link can't be fixed.

### Do goo.gl links still work?

Some do. Google switched off goo.gl links that showed no activity in late 2024, on 25 August 2025. Links that were still being used, and goo.gl links created by Google apps such as Maps, kept working.

### How can I make a short link that never stops working?

Put it on a domain you own, keep the domain renewed, and use a shortener that lets you edit the destination. Then you can change the page it points to, or move to a different shortener, without changing the link.

### How do I check if an old short link still works?

Open it, or paste it into a [URL expander](/url-expander), which shows each redirect and the final page without opening it. If it ends on a 404 or a homepage instead of the page you meant, edit the link's destination.

## Start the year with links you control

Make links that don't expire, edit them when pages move, and add your own domain when you're ready.

**[Create a free iShortn account →](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=do-short-links-expire)**

30 links a month and 5 dynamic QR codes, free and with no expiry date. Pro adds 3 custom domains, daily destination checks and a year of click history for $8 a month.
