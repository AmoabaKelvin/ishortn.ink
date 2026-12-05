---
title: "How to Password Protect a Link: Google Drive, Dropbox, OneDrive or Any URL"
seoTitle: "How to Password Protect a Link to Any URL"
description: "Google Drive has no link passwords; Dropbox and OneDrive charge for them. How to password protect any link, what it protects, and what it costs."
date: "2027-01-08"
author: "Kelvin Amoaba"
tags: ["password protected link", "link security", "short links", "google drive", "guide"]
published: true
---

To password protect a link, you either use the password option in the tool that hosts the file, or you put a password-protected short link in front of the page. Google Drive has no password option at all. Dropbox and OneDrive have one, but only on paid plans. A password-protected short link works for any URL: a Drive file, a Notion page, a video, a sale page or a form.

There's one catch: the password guards the short link, not the page behind it. Anyone who already has the page's own address can skip the password. This guide covers when that's fine, when it isn't, and how to set up each option.

We make iShortn, a link shortener, and password-protected links are part of our Pro plan. Every other tool's details come from its own pricing or help pages, read on 5 December 2026.

## The short answer

- **Google Drive.** No link passwords. You control access by Google account instead: share with named people, or with "Anyone with the link".
- **Dropbox.** Passwords and expiry dates on shared links come with Dropbox's business and professional plans, not Basic, Plus or Family.
- **OneDrive.** Passwords and expiry dates on sharing links need a Microsoft 365 subscription. On work or school accounts, your admin decides.
- **Any URL.** A password-protected short link. iShortn includes it on Pro at $8 a month. Rebrandly, Short.io and Dub include it on paid plans that cost more. Bitly doesn't offer it.

## What a password on a link protects

A password-protected short link asks for the password before it redirects. People who don't have it see a password box and nothing else. Once they type the right password, they go to the destination.

That's useful, but it only locks the front door. The destination keeps its own address. If someone has the Drive link, the video URL or the page address, they can open it directly. If the person you shared it with forwards that address, the password no longer protects anything.

So use the password for "keep this out of the wrong hands", not for "keep this secret":

| Good fit | Not enough on its own |
|---|---|
| Course or class materials for paying students | Payroll, contracts, ID scans |
| A client preview before launch | Medical or legal records |
| An event photo gallery for guests | Anything a law or contract says must be access-controlled |
| An early-access link for your email list before a January sale | Passwords or keys |
| A staff-only resource behind a QR code on a noticeboard | Files you'd be in trouble for leaking |

For the right-hand column, use the host's own access controls. In Google Drive, share the file with named people and leave general access on "Restricted". That way only those Google accounts can open it, wherever the link ends up.

## Google Drive: there's no password option

Google Drive doesn't let you put a password on a link. Its [sharing settings](https://support.google.com/drive/answer/2494822) offer two kinds of general access. "Restricted" means only people you've added can open the file. "Anyone with the link" means anyone who has the link can open it without signing in to a Google account.

If your audience all has Google accounts, "Restricted" plus named people is stronger than any password. It fails when you don't know everyone's email address in advance: a class list that changes, event guests, customers.

For that case, set the file to "Anyone with the link" and put a password-protected short link in front of it. Share only the short link. The Drive address stays out of sight, and anyone without the password gets stopped at the short link. Keep in mind the limit above: the Drive address still works if it leaks.

## Dropbox: passwords on paid business plans

Dropbox can add a password and an expiry date to a shared link, but only on certain plans. Its [link permissions help page](https://help.dropbox.com/share/set-link-permissions) lists Professional, Essentials, Standard, Advanced, Business, Business Plus and Enterprise. Basic, Plus and Family aren't on the list.

If you're on one of those plans, open the file's sharing settings, go to the link settings, turn on the password and save. If you're on Basic or Plus, use a password-protected short link in front of the Dropbox link instead.

## OneDrive: passwords need Microsoft 365

OneDrive sharing links can carry a password and an expiry date. Microsoft's [sharing help page](https://support.microsoft.com/en-us/onedrive/share-files-and-folders-in-microsoft-onedrive) says these options are only for Microsoft 365 subscribers. On a work or school account, your IT admin controls which link types are allowed, so the option may be missing even if you pay.

When you share, open the link settings, set a password and an expiry date, and apply. People who open the link have to type the password.

## Any other URL: a password-protected short link

For anything else, a short link with a password works the same way whatever the destination is: a Notion page, a YouTube video set to unlisted, a Google Form, a Calendly page, a sale page that isn't public yet.

Some site builders have their own page passwords. WordPress has a built-in [password-protected visibility](https://wordpress.org/documentation/article/content-visibility/) for posts and pages, and Squarespace has [page passwords](https://support.squarespace.com/hc/en-us/articles/205814618-Page-passwords). If the page lives on your own site, those protect the page itself, which is better than a password in front of it. Notion [doesn't support page passwords](https://www.notion.com/help/public-pages-and-web-publishing), and Google Sites doesn't either.

## How to password protect a link in iShortn

Password-protected links are on Pro and Ultra.

1. In iShortn, click **New Link** and paste the address you want to protect.
2. Open **Optional Settings** and type a password in the **Password** field.
3. Save, then copy the short link and share it. Send the password separately. The next section explains why.

To add a password to a link you've already shared, open the link's menu and choose **Add password**. The short link stays the same, so anyone who has it will see the password box from then on. **Change password** in the same menu swaps it for a new one.

What visitors see is a page that says "This link is password protected" with a single password box. A wrong password shows "Wrong password, try again". After too many wrong guesses the page says "Too many attempts, try again later", so nobody can sit and try thousands of passwords.

A few details that matter in practice:

- **We can't show you the password later.** iShortn stores it as a one-way hash. If you forget it, set a new one.
- **Your click count only includes people who got in.** A visit is recorded after the password is accepted, so the number in your stats is how many people opened the page, not how many hit the password box.
- **Other settings still apply.** If the link also has an expiry date or a click limit, it still stops on time. Expiry by date or clicks is free on every plan.
- **It works on a QR code.** Open the password-protected link's menu, choose **QR code** and download it. Whoever scans it sees the password box first.
- **It works on your own domain.** On Pro you can connect up to 3 domains, so the protected link can look like `go.yourstudio.com/client-preview`.

## How to share the password

The password is only as private as the way you send it. Two habits help:

- **Send it by a different route than the link.** Link in the email, password in a text message. Or link on the flyer, password said out loud at the start of the class.
- **Change it when the group changes.** A new term, a new client or a new event gets a new password. Old guests can't get back in, and you don't have to make a new link.

Don't use a password you use anywhere else. Pick something easy to read out but not guessable, like three unrelated words.

## What password-protected links cost

| Tool | Password-protected links? | Cheapest plan with them | Price |
|---|---|---|---|
| iShortn | Yes | Pro | $8 a month, or $80 a year |
| Short.io | Yes | Pro | $18 a month |
| Rebrandly | Yes, up to 50 links | Professional | From $22 a month billed yearly |
| Dub | Yes | Pro | $30 a month, or $27 a month billed yearly |
| TinyURL | Yes | Paid plans | Not stated on the pages we could read |
| Bitly | No | | |

Sources: [Short.io pricing](https://short.io/pricing) and [password help](https://docs.short.io/articles/features/features/how-to-use-password-protection), [Rebrandly pricing](https://www.rebrandly.com/pricing), [Dub's password help](https://dub.co/help/article/password-protected-links) and [pricing](https://dub.co/pricing/links), [TinyURL's blog](https://tinyurl.com/blog/twitter-link-shortener/), and [Bitly's pricing](https://bitly.com/pages/pricing) and [help page on link privacy](https://support.bitly.com/hc/en-us/articles/231247568-Are-Bitly-links-private), which says "All links and QR Codes created in Bitly are public but anonymous." All read 5 December 2026. Prices change, so check before you buy.

Short.io has a feature we don't: you can style the password page with custom CSS. Dub lets you put the password in the URL so some people skip the box. If you need either of those, they're worth the higher price.

iShortn Pro also includes 1,000 links a month, up to 3 custom domains, unlimited QR codes, a year of analytics and scheduled links. The free plan has no password option, but it does have expiry by date or clicks, 30 links a month and 5 QR codes. See [pricing](/pricing) for the full list.

## Questions

### Can you password protect a Google Drive link?

No. Google Drive has no password option for links. Share the file with named Google accounts and keep general access on "Restricted", or set it to "Anyone with the link" and share it through a password-protected short link.

### Is a password-protected link secure?

It stops people who only have the short link. It doesn't protect the destination if someone has that address directly. For sensitive files, use the file host's own access controls, such as sharing with named people in Google Drive.

### Can I add a password to a link I've already shared?

On iShortn Pro, yes. Open the link's menu and choose **Add password**. The short link doesn't change, so everyone who has it sees the password box from then on.

### Can a QR code have a password?

Yes, if the QR code opens a password-protected short link. Whoever scans it sees the password box before the page opens.

### Is there a free password-protected link generator?

Some small single-purpose sites offer one for free. Check who runs it and what happens to your links if the site closes. For files, WeTransfer includes passwords on every plan, [according to its own page](https://wetransfer.com/resources/password-protected-file-transfer). iShortn's free plan doesn't include passwords; Pro does, at $8 a month.

## Put a password on your next link

If you share class materials, client previews or event galleries with people whose email addresses you don't know in advance, a password on the link is the simplest lock that works for everyone.

**[Create a free account, then upgrade to Pro for password-protected links →](/auth/sign-up)**

Pro is $8 a month or $80 a year, with up to 3 custom domains, unlimited QR codes and a year of analytics. If you only need a link that stops working on a set date, the free plan does that already. See [how to make a link or QR code that expires](/blog/expiring-links-and-qr-codes).
