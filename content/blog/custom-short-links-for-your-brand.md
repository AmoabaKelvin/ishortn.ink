---
title: "Branded URL Shortener: Put Your Short Links on Your Own Domain (Free and Paid Options)"
seoTitle: "Branded URL Shortener: Free vs Paid Custom Domains"
description: "A branded URL shortener puts your links on your own domain, like go.yourbrand.com/sale. Which tools do it free, what paid plans cost, and the DNS setup step by step."
date: "2026-03-04"
updated: "2026-12-02"
author: "Kelvin Amoaba"
tags: ["custom links", "branding", "custom domains", "branded links", "tutorial"]
published: true
---

A branded URL shortener lets you make short links on a domain you own. Instead of a link on someone else's short domain with a random ending, like `https://generic.link/x7kQ9p`, you share `https://go.yourcompany.com/spring-sale`. Both go to the same page. The second one tells people whose link it is before they tap it.

This guide covers which link shorteners give you a custom domain for free, what the paid plans cost, how to choose the domain, and how to set it up. We make iShortn, a link shortener with custom domains, so the setup walk-through uses it. The other tools' limits come from their own pricing pages, checked on 2 December 2026, with links so you can check them yourself.

## The short version

- **A branded short link has two parts you choose:** the domain (`go.yourcompany.com`) and the alias after the slash (`/spring-sale`).
- **You can get one free.** Short.io (5 domains), Dub (3) and Rebrandly (1) include custom domains on their free plans. iShortn's free plan doesn't include a custom domain.
- **Free plans cap how many links you make**, by month or in total. Check the cap against how many links you make in a month before you print anything.
- **iShortn Pro is $8 a month or $80 a year, with 3 custom domains** and 1,000 new links a month. Ultra is $15 a month with unlimited domains.
- **Use a subdomain of your website's domain**, such as `go.yourcompany.com`. It costs nothing extra, it works with every DNS provider, and your website isn't touched.

## What a branded URL shortener does

A normal short link lives on the shortener's domain. A branded one lives on yours. You point a domain or subdomain at the link shortener with one DNS record. From then on, the shortener answers for that domain. When someone opens `go.yourcompany.com/spring-sale`, it looks up the alias and sends them to the page you set.

Everything else works the same as on the shortener's own domain. You can change where a link goes after you've shared it, count clicks, and make a QR code for it. The difference is the address people see, and who owns it. If you change link shorteners later, the domain comes with you, and you can recreate the same addresses on the new tool.

Ownership matters most for print. A link printed on a flyer, a menu or packaging stays in circulation for years. On the vendor's domain, it only works while that vendor keeps it working. On your domain, you decide where it points.

## Can you get a branded URL shortener for free?

Yes, from a few tools, with limits on how many links you can make. From each company's pricing page, checked 2 December 2026:

| Tool | Custom domains on the free plan | Free plan link limit | Cheapest paid plan with a custom domain |
|---|---|---|---|
| [Short.io](https://short.io/pricing) | 5 | 1,000 links in total, for the life of the account | Hobby, $5 a month, 7 domains |
| [Dub](https://dub.co/pricing) | 3 | 25 new links a month | Pro, $30 a month or $27 a month billed yearly, 10 domains |
| [Rebrandly](https://www.rebrandly.com/pricing) | 1 | 10 new links a month | Essentials, 2 domains |
| [iShortn](/pricing) | None | 30 new links a month | Pro, $8 a month or $80 a year, 3 domains |
| [Bitly](https://bitly.com/pages/pricing) | None | 5 links a month | Growth for branded links, $35 a month or $29 a month billed yearly, 1 domain |

"Free" means the link shortener costs nothing. You still need a domain, but a subdomain of the domain your website already uses costs nothing extra.

How to read the table:

- **If free is a hard requirement and you make only a few links,** Short.io has the most room. Its free plan gives you 5 domains and 1,000 links, but that's 1,000 for the life of the account, not per month.
- **If you make more than a handful of links a month,** the free caps run out quickly. Short.io Hobby is $5 a month and iShortn Pro is $8; Bitly's first plan with a domain is $29 a month billed yearly.
- **If you need click data,** check how many days of history and how much detail each free plan shows, not just whether it counts clicks.
- **Two paid plans come with a domain you don't have to buy.** Dub's paid plans include a free `.link` domain for the first year, then $12 a year ([Dub help](https://dub.co/help/article/free-dot-link-domain)). Bitly's Growth plan includes a complimentary domain, but Bitly keeps it, and our [Bitly custom domain guide](/blog/bitly-custom-domain) explains what that means if you leave.

### Why iShortn's custom domains are on Pro

We chose to put click analytics on the free plan, with location, device and referrer data for 7 days, and keep custom domains on Pro. Each custom domain needs its own SSL certificate and DNS checks, and we check some new domains for abuse before they go live. Pro is $8 a month, or $80 a year, and includes:

- 3 custom domains, or unlimited on Ultra
- 1,000 new links a month
- QR codes on your domain, with no cap on how many
- A link-in-bio page at the root of your domain, so `yourbrand.com` shows the page and `yourbrand.com/<alias>` still redirects
- A one-time allowance of 5,000 imported links on your own domains, for moving from another tool
- Password protection, geo targeting and the API

The [pricing page](/pricing) has the full comparison.

## Subdomain or root domain?

You have two choices for a short-link domain.

**A subdomain of the domain you already use**, such as `go.yourcompany.com` or `links.yourcompany.com`. Your website stays where it is, every DNS provider supports it, and people already recognise the name. This is what we suggest for most businesses.

**A separate root (apex) domain used only for short links**, such as `yourco.link`. It's shorter, but you have to buy it, and nothing else can be served from it.

You can't use the exact domain your website runs on. One domain can't send visitors to your website and to a link shortener at the same time, which is why every branded URL shortener asks for a subdomain or a separate domain.

Common subdomain names:

- `go.yourcompany.com`
- `link.yourcompany.com`
- `get.yourcompany.com`, often used for app downloads
- `qr.yourcompany.com`, for printed QR codes

## How custom domains work: DNS and SSL

Connecting a domain takes one or two DNS records at the company that runs your domain's DNS, which is usually where you bought it.

On iShortn the records are:

| Setup | Record | Name | Value |
|---|---|---|---|
| Subdomain | `CNAME` | The subdomain part, such as `go` | `cname.ishortn.ink` |
| Root domain | `ALIAS`, `ANAME` or flattened `CNAME` | `@` | `cname.ishortn.ink` |
| Both, when shown | `TXT` | `_cf-custom-hostname` (or `_cf-custom-hostname.go` for a subdomain) | The value on your domain card |

The `CNAME` sends requests for your domain to iShortn. The `TXT` record proves you own the domain, and it only appears on the domain card when it's needed. Copy the exact names and values from the card, because they're generated for your domain.

A root domain needs a DNS provider that supports ALIAS, ANAME or CNAME flattening at the root. Cloudflare, Namecheap, Porkbun and Route 53 do. GoDaddy doesn't. If your root domain is at GoDaddy, either use a subdomain or move the domain's DNS to Cloudflare's free plan while it stays registered at GoDaddy; the [custom domain docs](/docs/custom-domains#apex-domain-on-a-provider-without-alias-records) walk through it.

You don't need to buy or install an SSL certificate. iShortn issues one for your domain and renews it, so your links open over HTTPS.

## How to set up a custom domain on iShortn

1. **Start Pro** from the [pricing page](/pricing). Custom domains are on Pro and Ultra.
2. **Add the domain.** Open [Domains](/dashboard/domains) in the dashboard, click **Add Domain** and type the domain without `https://`, for example `go.yourcompany.com`. It shows as **Pending**, with the records to create.
3. **Create the DNS records** shown on the domain card. For a subdomain, enter only the part before your domain (`go`) as the name, because most providers add the rest. If your DNS is on Cloudflare, set the record to **DNS only** (grey cloud) and SSL/TLS to **Full**.
4. **Wait for Active.** iShortn checks the records every 30 seconds while the Domains page is open, and you can click **Check Now**. DNS changes usually show up within minutes and can take up to 48 hours. The domain turns **Active** once the record and the SSL certificate are in place.
5. **Make it your default domain** so new links use it, then create a link with an alias people can read, such as `go.yourcompany.com/catalogue`.

One extra step can apply to new accounts. If your account is less than two weeks old and the domain was registered in the last four months, the domain shows **In review** while we check it for abuse. That usually takes less than 24 hours, and you don't need to do anything.

The [custom domain docs](/docs/custom-domains) have troubleshooting for the usual mistakes. Before you start, know that deleting a domain in iShortn also deletes the links on it, so move any links you want to keep to another domain first.

## QR codes and bio pages on your domain

Once the domain is active, you can choose it when you create a QR code. The code then holds a link like `qr.yourcompany.com/menu`, and that's the address people see when they scan it. Because the code holds a short link, you can change where it goes after printing, and every scan is counted. Our guide to [QR codes on your own domain](/blog/qr-code-custom-domain) covers this in more detail, including what agencies should do for clients.

The same domain can also serve a link-in-bio page at its root on Pro and Ultra, so `yourbrand.com` shows your page and `yourbrand.com/<alias>` keeps working as a short link. [Linktree custom domains](/blog/linktree-custom-domain) compares this with Linktree.

## Best practices for branded short link aliases

The alias, the part after the slash, matters as much as the domain. A good one tells people what they'll get.

- **Keep it short and descriptive.** One to three words. `go.yourcompany.com/pricing` beats `go.yourcompany.com/2026-pricing-page-updated-version`.
- **Use lowercase and hyphens.** `spring-sale` is easier to read aloud and type than `SpringSale` or `springsale`.
- **Pick a naming pattern and keep to it.** For example, `campaign-name` for promotions and `product-feature` for product links. Predictable aliases are easier for a team to manage.
- **Leave dates out of links you'll reuse.** `go.yourcompany.com/webinar` can point at next month's webinar too. You change the destination, and the printed or shared link keeps working.
- **Don't reuse an alias for something unrelated.** If an old flyer still has `/offer` on it, sending that alias to a new page confuses anyone who scans the old one.

## Where branded short links help most

- **Marketing campaigns.** One alias per campaign or channel, such as `go.yourcompany.com/summer-launch` and `go.yourcompany.com/partner-promo`, so you can compare clicks. Add UTM tags to the destination and the short link keeps them out of sight.
- **Email.** Long tracking URLs clutter an email. A short link on your own domain stays readable and matches the sender.
- **Social media and bios.** A link in a bio or a post is one of the few places your brand name can appear in the text itself.
- **Print and spoken channels.** On a business card, a menu, packaging, a slide or a podcast, people have to type the link or scan it. `go.yourcompany.com/menu` is easy to type and clearly yours. Print a QR code next to it for people who'd rather scan.

## What happens to your links if you stop paying

Ask this of any tool before you print a link.

On iShortn, if you cancel Pro:

- Links and QR codes already on your domain keep redirecting, and nothing is deleted. You can't create or edit links on that domain until you upgrade again.
- You can export your links as CSV or JSON at any time, on any plan. The export has each link's alias, domain and destination.
- The domain is still yours, so you can point it at another service and recreate the same addresses.
- The code is open source, and the [self-hosting guide](/docs/self-hosting) explains how to run it yourself.

On Bitly, a domain you bought yourself keeps redirecting but stops getting SSL renewals, and links on Bitly's complimentary domain stop when its registration runs out. Our [Bitly custom domain guide](/blog/bitly-custom-domain) has the details and sources.

## FAQ

### Is there a free branded URL shortener?

Yes. Short.io (5 custom domains, 1,000 links in total), Dub (3 domains, 25 new links a month) and Rebrandly (1 domain, 10 new links a month) include custom domains on their free plans. iShortn's custom domains start on Pro at $8 a month with 3 domains.

### Do I need to buy a domain for branded short links?

No. A subdomain of the domain your website already uses, such as `go.yourcompany.com`, costs nothing extra. Buy a separate domain only if you want something shorter, like `yourco.link`.

### Can I use my website's domain for short links?

Not the exact domain your website runs on, because one domain can't point at two services. Use a subdomain of it or a separate short domain.

### How long does it take to connect a custom domain?

Adding the records takes a few minutes. DNS changes usually show up within minutes and can take up to 48 hours. On iShortn, the domain goes active as soon as the record and the SSL certificate are in place.

### Do QR codes use my custom domain?

On iShortn, yes. Pick the domain when you create the QR code, and the code holds a short link on your domain that you can redirect later.

### How many custom domains do I get on iShortn?

Pro includes 3 custom domains. Ultra has unlimited domains. The free plan has none.

### What happens to my branded links if I cancel?

On iShortn, links already on your domain keep redirecting and nothing is deleted. You can't create or edit links on that domain until you upgrade again, and you can export your links at any time.

## Put your links on your own domain

Pick a subdomain such as `go.yourcompany.com`, connect it in a few minutes, and every link and QR code you make from then on carries your name.

**[Start iShortn Pro with 3 custom domains →](https://ishortn.ink/auth/sign-up?next=%2Fdashboard%2Fpricing%3Fplan%3Dpro%26interval%3Dmonthly&utm_source=blog&utm_medium=content&utm_campaign=custom-short-links-for-your-brand)**

Pro is $8 a month or $80 a year. Want to try iShortn first? [Create a free account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=custom-short-links-for-your-brand) (no card needed) and upgrade when you add your domain.
