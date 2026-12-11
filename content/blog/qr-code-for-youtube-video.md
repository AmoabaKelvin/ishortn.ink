---
title: "How to Make a QR Code for a YouTube Video, Channel or Playlist"
seoTitle: "QR Code for a YouTube Video, Channel or Playlist"
description: "YouTube only makes QR codes for channels. How to make one for a video, a playlist or a timestamp, and keep it working when you re-upload the video."
date: "2027-01-11"
author: "Kelvin Amoaba"
tags: ["qr code", "youtube", "creators", "dynamic qr code", "guide"]
published: true
---

To make a QR code for a YouTube video, copy the video's link from **Share**, paste it into a QR code generator and download the code. YouTube's own app only makes QR codes for channels, not for single videos or playlists, so for those you need Chrome or a generator. It takes about a minute.

Before you print it, check two things. The video has to be public or unlisted, because a private video won't open for anyone who scans. And if you ever delete the video and upload a better cut, the new upload gets a new link, so a code printed with the old link stops working. This guide covers the setup, the link to copy for each case, and how to keep a printed code working after a re-upload.

We make iShortn, a link shortener with QR codes. The quick way below needs no account with us. YouTube's and Google's steps come from their own help pages, read on 5 December 2026.

## The short version

1. Open the video, tap **Share** and copy the link. For a playlist, share the playlist itself, not a video inside it.
2. Paste the link into a QR code generator and download PNG for screens or SVG for print.
3. Scan the code with a phone that isn't signed in to your YouTube account, to check it opens for a stranger.
4. If the video might be replaced, or you want to know how many people scanned, make the code dynamic so you can point it at the new video later.

## What YouTube makes itself, and what it doesn't

YouTube makes a QR code for a **channel**, in the Android and iPhone app. From YouTube's [sharing help page](https://support.google.com/youtube/answer/57741):

1. Go to the channel page.
2. Tap **More**, then **Share**.
3. Tap **QR Code**. You can save the code to your phone.

That's the only QR code YouTube's help pages describe. There's nothing for a single video, a Short or a playlist, and nothing on a computer. Some guides that rank for this search say channel codes are still being tested. They aren't: the steps above are in YouTube's help.

For anything else, use one of these:

- **Chrome on a computer.** Open the video, then choose **More** > **Cast, save, and share** > **Create QR code**, as described on Chrome's [help page](https://support.google.com/chrome/answer/10051760). You can download the code from there. It's a plain black-and-white code with the address of the page you're on.
- **A QR code generator.** Paste the link, add a logo or colours if you like, and download. Our free [QR code generator](/qr-code-generator) works without an account and makes static codes that never expire.

## Step 1: Copy the right link

The link you copy decides what people see. Here's what to copy for each case.

**A video.** On a computer, click **Share** under the video and **Copy**. On a phone, tap **Share**, then **Copy link**. The address bar link works too.

**A video starting at a set time.** Useful for a recipe at the step that matters, a sermon at the reading, or a product demo at the feature. On a computer, click **Share**, tick **Start at** and enter the time before you copy. On a phone, turn on the minute and second bar in the share sheet. The link ends with something like `?t=95`, the start time in seconds.

**A playlist.** This is where most playlist codes go wrong. If you copy the link while a video in the playlist is playing, you often get that one video. YouTube's [playlist help page](https://support.google.com/youtube/answer/57793) says to share the playlist itself: open the channel's **Playlists** tab, tap **More** next to the playlist and choose **Share**. The link should look like `youtube.com/playlist?list=...`, with the word "playlist" in it.

**A channel.** Use the handle link, such as `youtube.com/@yourchannel`. It's shorter and easier to read than the old channel address. YouTube's [handles help page](https://support.google.com/youtube/answer/11585688) says it can change or remove a handle, which is rare, but a reason to test codes now and then.

**A Short.** Share it the same way as a video. The link opens the Short.

## Step 2: Check who can watch it

From YouTube's [privacy settings page](https://support.google.com/youtube/answer/157177):

| Setting | Opens from a QR code? | Shows in search and on your channel? |
|---|---|---|
| Public | Yes | Yes |
| Unlisted | Yes. Anyone with the link can watch, without a Google account | No |
| Private | No. Only people you invite, signed in to their Google account | No |

**Unlisted** is the useful one for print. A training video for staff, a class recap for parents or a thank-you video for event guests can sit behind a QR code without showing up on your channel. Remember that anyone with the link can forward it.

If you scan your code and see "Video unavailable" or "This video is private", the setting is the problem, not the code.

## Step 3: Make the code

**For a video that will never change.** Paste the link into the [free QR code generator](/qr-code-generator) and download. This is a static code: the YouTube link is stored in the pattern itself. It never expires and doesn't depend on us, but you can't change where it points and you can't count scans.

**For anything you might replace, or want to count.** Use a dynamic code. It stores a short link, and the short link points at the video. To make one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste the YouTube link.
3. Add your logo or channel colours if you like, pick PNG or SVG under **Download as**, and click **Generate & Download**.
4. Later, to point it at a different video, open the code, choose **Edit QR code** and paste the new link into **Destination URL**. Printed copies open the new video straight away.

If you only need the short link, without a QR code, paste the video into the free [YouTube link shortener](/youtube-link-shortener).

Print the code at least 2 to 3 cm wide for anything read at arm's length, and bigger on a poster. Our guide on [how to check if a QR code works](/blog/how-to-check-if-a-qr-code-works) covers size and testing.

## Why re-uploads break printed codes

YouTube doesn't let you swap the video file behind a link. If you trim the intro, fix a mistake or re-export in better quality, you upload a new video. YouTube's [delete help page](https://support.google.com/youtube/answer/55770) is clear about the result: a deleted video is gone for good, and "any new video upload will get a new URL."

So a static code printed with the old link now opens "Video unavailable", on every flyer, menu, box insert and slide you printed.

With a dynamic code, you change the destination to the new upload and every printed code follows. The same goes for:

- a **"latest episode"** or **"this week's sermon"** code on a noticeboard, pointed at a new video every week,
- a **seasonal video**, such as a January sale or a new-term welcome, swapped each year on the same printed sign,
- moving from a **video to a playlist** once you've made more than one.

There's a limit here. iShortn Pro checks QR code destinations every day and emails you when one stops working, but it can't tell when a YouTube video is deleted. YouTube still returns a normal page that says the video is unavailable, so the check sees a working page. A missing channel handle does return "not found" and gets flagged. For single videos, scan your own codes after you change anything on YouTube.

## Count the scans

YouTube Studio shows views and traffic sources, but a scan from a printed code looks like any other visit from a phone. It can't tell you whether the flyer, the poster or the packaging sent them.

A dynamic code counts each scan before sending the viewer on to YouTube, with the time, a rough location and the device type. Give each placement its own code and you can compare them: the code on the product box against the one on the shop counter, or the church bulletin against the screen slide. We don't know who scanned, and viewers don't sign in to anything. For more on reading the numbers, see [how to track QR code scans](/blog/how-to-track-qr-code-scans).

## Where YouTube QR codes work well

- **Recipes, tutorials and how-to videos** on packaging, instruction sheets and shop shelves. See [QR codes for instruction manuals](/blog/qr-code-for-instruction-manuals) and [QR codes on product packaging](/blog/qr-code-on-product-packaging).
- **Sermons and services.** A code on the bulletin or the screen for the livestream or this week's message. Our guide to [QR codes for churches](/blog/qr-codes-for-churches) covers bulletins, giving and safety.
- **Classes.** A code on the worksheet that opens the explainer video, timed to the part students need. See [QR codes for teachers](/blog/qr-codes-for-teachers).
- **Creators at events and markets.** A code on the stall banner or merch tag that opens your channel or newest video.
- **Business cards and flyers.** A short demo or showreel instead of a paragraph of text. See our guides to [business card QR codes](/blog/qr-code-on-business-cards) and [flyer QR codes](/blog/qr-code-for-flyers).

If you want one code to open your channel, your shop and your socials, point it at a link-in-bio page instead of a single video. Our [QR code for multiple links](/qr-code-generator/multiple-links) does that.

## What it costs

- **Free, no account.** Static codes from the [QR code generator](/qr-code-generator). They never expire.
- **Free account.** 5 dynamic codes you can point at a new video at any time, with scan counts for the last 7 days. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of scan history, and codes on your own domain, such as `watch.yourchannel.com/recipe`.

See [pricing](/pricing) for the full comparison.

## Questions

### Can you get a QR code for a YouTube video in the YouTube app?

No. YouTube's app makes QR codes for channels only, under **More** > **Share** > **QR Code** on the channel page. For a video, copy its link and use Chrome's **Create QR code** or a QR code generator.

### How do I make a QR code for a YouTube playlist?

Share the playlist itself from the channel's **Playlists** tab, not a video inside it. Check the link contains `playlist?list=`, then paste it into a QR code generator.

### Can a YouTube QR code start at a certain time?

Yes. Click **Share**, tick **Start at** and enter the time before copying the link. The QR code made from that link starts the video at that point.

### Do YouTube QR codes expire?

A static code never expires. It works as long as the video stays public or unlisted at the same link. Dynamic codes depend on the service that runs them; iShortn's don't expire on any plan.

### Can I change the video behind a QR code after printing?

Only with a dynamic code. Open the code, change its destination to the new video's link, and every printed copy opens the new video.

### Why does my YouTube QR code say "Video unavailable"?

The video is private, was deleted, or was re-uploaded with a new link. Set it to public or unlisted, or point a dynamic code at the new upload.

## Make a code you can update

If the video will never change, a free static code is all you need. If it's a weekly sermon, a seasonal promo or a tutorial you'll improve, make the code dynamic now and skip the reprint later.

**[Create a free account for editable QR codes →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
