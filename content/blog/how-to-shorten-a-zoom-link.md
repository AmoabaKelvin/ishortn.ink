---
title: "How to Shorten a Zoom Link (and Keep One Link for Every Meeting)"
seoTitle: "How to Shorten a Zoom Link and Keep It Permanent"
description: "Zoom has no shorten button. Make a short, readable link for any meeting or registration page, keep one address when the meeting ID changes, and count clicks."
date: "2026-12-25"
tags: ["zoom", "short links", "churches", "nonprofits", "guide"]
published: true
---

To shorten a Zoom link, copy the full invite link from Zoom, paste it into a link shortener and give the short link a name people can read, such as `ishortn.ink/sunday-zoom`. Keep the whole Zoom address when you copy it, including the part after `?pwd=`, so people can join without typing the passcode. Zoom itself doesn't have a shorten button.

The harder part comes later. Zoom meeting IDs expire, recurring meetings run out of occurrences, and the one setting Zoom offers for a "permanent" link is going away. If your link sits in a church bulletin, a school newsletter or your email signature, you want an address that stays the same while the Zoom meeting behind it changes.

We make iShortn, a link shortener with click counts, QR codes and custom domains, so we'll show it in the steps. Any shortener that lets you edit the destination works the same way. Zoom's rules below come from three Zoom Support pages, [Scheduling a recurring meeting](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064248), [Frequently asked questions about meeting and webinar IDs](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0065196) and [Customizing your personal meeting ID and personal link](https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0068443), all read on 13 December 2026.

## Step 1: Copy the right Zoom link

Open the meeting in Zoom and copy the invite link.

- **Desktop app:** go to **Meetings**, pick the meeting and click **Copy invitation**, or copy the link under the meeting's details.
- **Web portal:** sign in at zoom.us, open **Meetings**, click the meeting topic and copy the **Invite Link**.

A typical link looks like `https://us06web.zoom.us/j/81234567890?pwd=AbCdEf123...`. The number after `/j/` is the meeting ID. The long `pwd=` part is your passcode, encrypted. Zoom adds it by default through a setting called **Embed passcode in invite link for one-click join**, so people who click the link skip the passcode box. Copy the link to the very end. A link cut off halfway through the `pwd=` part is the most common reason a shortened Zoom link asks for a passcode or fails.

**For a webinar or a meeting with registration,** copy the registration link instead (it contains `/meeting/register/` or `/webinar/register/`). Shorten that one. People register, and Zoom emails each of them their own join link.

## Step 2: Make the short link

In iShortn:

1. Create a free account and click **New Link**.
2. Paste the Zoom link as the destination.
3. Type a custom alias, the part after the slash. Pick something you can say out loud: `ishortn.ink/youth-zoom`, `ishortn.ink/bible-study`, `ishortn.ink/pta-meeting`. On the free plan, aliases need at least 6 characters.
4. Save, then open the short link yourself to check it lands in the right meeting.

If you want to check where any short link goes before clicking it, add `!` to the end, as in `ishortn.ink/bible-study!`. iShortn shows the destination instead of redirecting. That's worth telling people in a newsletter, because members are rightly wary of links they can't see.

## Step 3: Keep the same short link when the Zoom link changes

Zoom links change more often than most people expect:

- **One-off meetings expire.** Zoom says the ID of a one-time scheduled meeting "will expire 30 days after the scheduled date" unless you start it again within those 30 days.
- **Recurring meetings expire too.** A recurring meeting's ID expires if you haven't started an occurrence for 365 days. Zoom also caps recurring meetings at 60 occurrences. A weekly meeting hits that in just over a year.
- **Your personal meeting ID can be replaced.** Zoom's help page says your PMI "will expire if you haven't used it for 365 days", and Zoom then gives you a new one.
- **The "permanent link" setting is on its way out.** Zoom's own way to make a permanent link is a recurring meeting set to **No Fixed Time**. On its recurring meetings page, Zoom says No Fixed Time "is not recommended where possible since it is going to be removed in the future."

When any of these happens, the old Zoom link stops working, and every copy of it in bulletins, flyers, calendar posts and old emails goes dead with it.

With a short link you only change one thing. In the iShortn dashboard, open the link's menu, choose **Edit link**, paste the new Zoom link as the destination and save. Everyone who clicks `ishortn.ink/bible-study` from then on lands in the new meeting. Nothing you've printed or sent needs to change. Editing the destination works on every plan, including Free.

A routine that works for a weekly group: schedule the next block of sessions in Zoom, then update the short link the same day. Put a reminder in your calendar a month before the 60th occurrence.

Don't change the alias itself once you've shared it. The alias is the address, so a new alias means a new link, and the old one stops working.

## What about Zoom's personal link (zoom.us/my/yourname)?

Zoom has its own short address, the personal link. It works well if you have it, but most small groups don't:

- Zoom says only licensed users on **Business, Education or Enterprise** accounts can customise a personal link. Zoom's Pro plan and the free plan can't.
- It opens your Personal Meeting Room only, so it can't point at a webinar, a registration page or a separate meeting for each group.

If your church or school is already on Zoom Business or Education, set the personal link for your main room and use short links for everything else. If you're on Zoom Pro or free, a short link is the way to get a readable address.

## A public link is a public meeting

Shortening a link doesn't change who can get in. If the `pwd=` part is in the link, anyone with the short link joins without a passcode, just as they would with the long one. A short, easy name spreads further, so think about where you post it.

- **Posting it on a website, Facebook page or public flyer?** Turn on Zoom's waiting room for that meeting, so a host admits people.
- **Want the link to stop working after an event?** Set the short link to expire on a date or after a number of clicks. iShortn link expiry works on every plan. It stops the short link, not the Zoom meeting, so end or delete the meeting too if that matters.
- **Running a members-only group?** Share the link by email or a group chat rather than on a public page, and use a different short link for the public open evening.

## See how many people clicked

Zoom shows you who attended, but not how people found the meeting. A short link can tell you that. iShortn counts each click and shows the date, country, device and referring site, so you can see whether the email newsletter or the Facebook post brought more people.

Give each place its own short link if you want to compare them: `ishortn.ink/carols-email` in the newsletter and `ishortn.ink/carols-fb` on Facebook, both pointing at the same Zoom meeting. Clicks aren't attendees, since some people click twice and some never join, but the split tells you which channel works. iShortn shows counts, not names. For more on reading click data, see [how to track link clicks](/blog/how-to-track-link-clicks).

## Put it on paper and slides

A short link is easy to print and easy to read out. Two habits help:

- **Say it and show it.** At the end of a service or a lesson, put the short link on the last slide and read it aloud. People watching a livestream on a TV can type `ishortn.ink/bible-study` into their phone more easily than they can scan a small code.
- **Add a QR code for printed handouts.** Every iShortn link can get a QR code. Because the code holds the short link, it follows your edits, so a bulletin template with the code on it keeps working when the Zoom meeting changes. Our guide to [QR codes for churches](/blog/qr-codes-for-churches) covers placement and printing, and so does the one on [QR codes for flyers](/blog/qr-code-for-flyers).

Print the short link in text next to any code, for people who'd rather type it.

## Use your own domain

`ishortn.ink/bible-study` is short, but `join.stmarks.org/bible-study` tells people who sent it before they click. On iShortn Pro you can connect up to 3 of your own domains or subdomains and make links on them. You add the DNS records the dashboard shows, and iShortn handles the SSL certificate. Our guide to [custom short links for your brand](/blog/custom-short-links-for-your-brand) walks through it. The [churches and nonprofits page](/solutions/churches-and-nonprofits) shows how groups put short links, QR codes and a bio page together.

## What it costs

- **Free.** 30 new short links a month, 1,000 tracked clicks a month, 7 days of click history, custom aliases of 6 characters or more, editing and expiry on every link, and 5 QR codes.
- **Pro, $8 a month or $80 a year.** 1,000 links and 10,000 tracked clicks a month, custom domains, shorter aliases and a year of history. See [pricing](/pricing) for the full list.

A group with a few weekly meetings fits in the free plan. You need Pro for your own domain.

## Frequently asked questions

### Can you shorten a Zoom link?

Yes. Zoom doesn't have a shorten button, but any link shortener works. Paste the full invite link, including the `?pwd=` part, and the short link sends people to the same meeting.

### Does a shortened Zoom link still include the passcode?

Yes, if you copied the whole link. The short link forwards people to the full Zoom address, `pwd=` part and all, so Zoom lets them in without the passcode box. If people are asked for a passcode, the link was probably cut off when you copied it.

### How do I make a permanent Zoom link?

Zoom's own options are your personal meeting ID or a recurring meeting set to No Fixed Time, but both can expire after 365 days without use, and Zoom says No Fixed Time will be removed in the future. A short link you can edit stays the same address whatever happens on the Zoom side. When the meeting changes, update the short link's destination.

### Can I shorten a Zoom registration link?

Yes. Copy the registration link from the meeting or webinar page and shorten it the same way. Zoom sends each person who registers their own join link afterwards.

### Can I change where my short Zoom link goes after I've shared it?

Yes. Edit the destination in the dashboard and the new meeting opens for everyone who clicks from then on. Keep the alias the same, or the old short link stops working.

### Can I see who clicked my Zoom link?

You can see how many people clicked and when, plus their country and device, but not their names. For names, look at who joined in Zoom itself.

## Make your link

[Create a free iShortn account](https://ishortn.ink/auth/sign-up?utm_source=blog&utm_medium=content&utm_campaign=how-to-shorten-a-zoom-link) and turn your Zoom invite into a short link you can keep for every meeting.
