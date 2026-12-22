---
title: "How to Add a QR Code to PowerPoint or Google Slides, and Keep It Working After the Talk"
seoTitle: "How to Add a QR Code to PowerPoint or Slides"
description: "PowerPoint and Google Slides can't make QR codes. Make one free, insert it as an image, size it for the back row, and keep it working after the talk."
date: "2027-01-27"
author: "Kelvin Amoaba"
tags: ["qr code", "powerpoint", "google slides", "presentations", "guide"]
published: true
---

PowerPoint and Google Slides don't make QR codes. To add one, copy the link you want people to open, paste it into a QR code generator, download the image and insert it like any picture: **Insert** > **Pictures** in PowerPoint, **Insert** > **Image** > **Upload from computer** in Google Slides. It takes about two minutes.

Two things decide whether anyone scans it. One is the size of the code on the projected screen. The other is what happens to the link after the talk. Slides get emailed as PDFs, uploaded, reused next term and shown again at the next conference. A code that opened the right page on the day can open a closed form or a deleted file six months later. This guide covers the quick way, how big the code has to be, and how to keep it working.

We make iShortn, a link shortener with QR codes. The quick way below needs no account with us. Microsoft's and Google's steps come from their own help pages, read on 6 December 2026.

## The short version

1. Decide what the code opens: your slides, a sign-up form, a feedback survey, a poll or a resource page.
2. Check that the page opens for someone who isn't signed in to your account.
3. Make the code. Download PNG for Google Slides, PNG or SVG for PowerPoint.
4. Insert it and make it big. Someone in the back row needs it to be roughly a tenth of their distance from the screen.
5. If the slides will be shared or reused, use a dynamic code, so you can change where it points after the talk.

## Does PowerPoint have a QR code generator?

No. There's no button in PowerPoint that turns a link into a QR code, and Microsoft's support pages don't describe one. Three things come close:

- **Present Live is gone.** PowerPoint for the web used to start a talk with a screen showing a QR code that opened the slides on the audience's phones. Microsoft's [Present Live page](https://support.microsoft.com/en-us/powerpoint/present-live-engage-your-audience-with-live-presentations) now says the feature "has been deprecated and will no longer be accessible on PowerPoint for the web." Older guides still suggest it.
- **Microsoft Forms makes its own code.** If the code is for a form, open the form's share options, select the QR code button and click **Download**. Microsoft's [Forms help](https://support.microsoft.com/en-us/forms/share-a-form) says this downloads the code "as a .png file", which you then insert into the slide. If people get a sign-in screen when they scan it, see [Microsoft Forms QR codes](/blog/microsoft-forms-qr-code).
- **Add-ins.** QR4Office is a free add-in on Microsoft's add-in store that makes a code inside PowerPoint. It's published by an individual developer, not by Microsoft. If your organisation blocks add-ins, use a generator in your browser instead.

Word does have a hidden QR code field, but PowerPoint doesn't.

Google Slides has no QR option either. Chrome on a computer can make a code for any page you have open: click **More**, the three dots, then **Cast, save, and share** > **Create QR code**, and download it. That's from Google's [Chrome help](https://support.google.com/chrome/answer/9979877). The code is plain black and white, and it's static.

## Step 1: Get a link that works for the audience

Most codes on slides fail because the page asks people to sign in. You're signed in on your laptop, so it opens for you. A parent, a client or a conference delegate gets a request-access page.

**Sharing the slides themselves from Google Slides.** Click **Share**, set **General access** to **Anyone with the link** and copy the link. Google's [sharing help](https://support.google.com/drive/answer/2494822) says that means "Anyone on the internet who has the link can open the file without signing in to a Google Account." Or use **File** > **Share** > **Publish to web**, which gives a link that opens a view-only copy or a full-screen version of the deck and picks up your later edits.

**Sharing slides from PowerPoint.** Upload the file to OneDrive or SharePoint, choose **Share**, set the link to anyone with the link if people outside your organisation need it, and copy it. Many work accounts block outside sharing. If yours does, export a PDF and share it from somewhere public.

**A form.** For Google Forms, use the responder link, not the editor link from your address bar. Our guide to [a QR code for a Google Form](/blog/qr-code-for-google-form) covers the settings that cause sign-in pages. For Microsoft Forms, the form needs to accept responses from anyone, or outside people get an error.

Test the link in a private browser window before you make the code. If it opens there, it will open for the audience.

## Step 2: Make the QR code

**Quickest way, no account.** Paste the link into our free [QR code generator](/qr-code-generator) and download it. You can add a logo and colours. This makes a static code. The link is stored in the pattern itself, so the code never expires and can never be changed.

**From Chrome or Microsoft Forms.** As above. Both make static codes.

A static code is right for a one-off: a sign-up form for Thursday's workshop, a link you'll never need to change. If the slides will outlive the talk, read the section on keeping the code working before you choose.

## Step 3: Insert the code into the slide

**PowerPoint.** Click **Insert** > **Pictures** > **This Device**, choose the file and click **Insert**. Microsoft 365 on Windows, Mac and Android accepts SVG files, which stay sharp at any size, according to [Microsoft's SVG help](https://support.microsoft.com/en-us/office/edit-svg-images-in-microsoft-365-69f29d39-194a-4072-8c35-dbe5e7ea528c). The same page says you can't insert an SVG on iOS, so use PNG on an iPad. Older PowerPoint versions should also use PNG.

**Google Slides.** Click **Insert** > **Image** > **Upload from computer** and choose the file, as in Google's [image help](https://support.google.com/docs/answer/97447). Use PNG. Google's developer documentation lists PNG, JPEG and GIF as the formats Slides accepts, so an SVG won't upload.

Hold **Shift** while you resize, so the code stays square. A stretched code often won't scan.

## Step 4: Make it big enough for the back row

A common rule of thumb from QR code makers is a 10 to 1 ratio. QR Planet's [size guide](https://qrplanet.com/help/article/what-is-the-minimum-size-of-a-qr-code) puts it as "the ratio between scanning distance and the QR Code size is 10:1." It's a rule of thumb, not a standard, but it's close to what you'll find when you test.

What matters is the size of the code on the screen, not on your laptop:

| Furthest seat from the screen | Code width on the projected screen | On a 3-metre-wide screen |
|---|---|---|
| 3 m, a meeting room | 30 cm | A tenth of the slide width |
| 6 m, a classroom | 60 cm | A fifth of the slide width |
| 10 m, a church hall or small conference room | 1 m | A third of the slide width |
| 15 m or more | 1.5 m or more | Half the slide, or show the link instead |

In a large room, give the code its own slide or half a slide. Then stand at the back and scan it with your phone before anyone arrives. Projectors wash out contrast, so a code that scans on your laptop can fail on a dim screen.

A few more habits help:

- **Dark code, light background.** Keep a white square behind the code, even on a dark slide. Light-on-dark codes fail on some phones.
- **Type the short link under the code.** People on the livestream, at the back or with an old phone can type it. Say it out loud too.
- **Leave it up.** Put the code on the slide where you ask people to act, and again on the last slide, which usually stays up during questions.
- **Tell them what they'll get.** "Scan for the slides" or "Scan to sign up for the next session" gets more scans than a bare code.

## Mentimeter, Slido and Kahoot codes

If the code is for a live poll or quiz, the tool makes it, and each one behaves differently:

| Tool | Where the code comes from | How long it lasts |
|---|---|---|
| Mentimeter | Share menu > QR code access > Download | Mentimeter's [help](https://help.mentimeter.com/en/articles/422271-share-the-qr-code) says its QR codes "do not expire". The 8-digit voting code renews after 48 idle hours, so put the QR code or link on the slide, not the number. |
| Slido | Slido for PowerPoint shows the code on each Slido slide | Free and one-time plans keep an event active for 7 days and annual plans up to a year, according to [Slido's team](https://community.slido.com/community-q-a-7/how-long-do-slidos-remain-live-8431). |
| Kahoot | Appears on Kahoot's own lobby screen when you start the game | A live game PIN is new for each session and lasts up to 8 hours. Kahoot's help says you "cannot generate or retrieve the live PIN in advance", so you can't put it on a slide beforehand. |

You don't need a separate code for these. Use the one the tool gives you. A dynamic code is for everything else on your slides.

## After the talk: why slide codes stop working

A code on a slide has a long second life. The deck goes out as a PDF, gets uploaded to the event site, sits in the recording, and comes back next term with a few slides changed. Every copy holds the same code.

Then the link behind it changes:

- **The form closes.** Event registration ends, or you make a new feedback form for the next session.
- **The file moves.** You tidy your Drive, move the deck to a new folder or replace it with an updated version.
- **The offer ends.** The early-bird price, the free download, the waiting list.

A static code can't follow any of that. A dynamic code holds a short link, and the short link points at your page. When the page changes, you change where the short link points. The code in every PDF, recording and reused deck opens the new page.

To make one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste your link.
3. Pick PNG or SVG under **Download as** and click **Generate & Download**.
4. After the talk, open the code, choose **Edit QR code**, paste the new page into **Destination URL** and save.

You can also make the link stop working on a date, or after a number of scans, on every plan. Pro adds a go-live time, so you can share slides in advance with a feedback code that only opens once the session starts.

## Which talk worked? Count the scans

A dynamic code counts every scan, with the time, the country and the kind of phone. That answers questions the slide software can't:

- **Which session got people to act.** Give each talk or each workshop its own code pointing at the same page, then compare the scans.
- **Whether people scanned in the room or later.** Scans during the talk show up at the time of the slide. Scans from the PDF arrive over the following days.
- **Whether the code is too small.** If the room was full and nobody scanned, test the size next time.

iShortn doesn't know who scanned, only how many, when and from roughly where. Our [QR code tracker](/qr-code-tracker) page explains what the counts show.

## What it costs

- **Free, no account.** Static codes from our [generator](/qr-code-generator), Chrome or Microsoft Forms. They never expire and never change.
- **Free account.** 5 dynamic QR codes you can repoint after the talk, with 7 days of scan history. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, so every talk and workshop can have its own, a year of scan history, a go-live time, and codes on your own domain, such as `go.yourschool.org`. A short link on your own domain is also easier to read out loud.

See [pricing](/pricing) for the full comparison.

## Questions

### Can PowerPoint create a QR code?

No. PowerPoint has no QR code option, and Present Live, which showed a QR code at the start of web presentations, has been retired. Make the code in a generator or with an add-in, then insert it as a picture.

### How do I put a QR code on a Google Slide?

Make the code as a PNG, then click **Insert** > **Image** > **Upload from computer**. Google Slides doesn't accept SVG files. Make sure the link opens for anyone with the link before you present.

### How big should a QR code be on a slide?

About a tenth of the distance to the furthest seat, measured on the projected screen. For a back row 10 metres away, that's a code about 1 metre wide. Test it from the back of the room.

### Why won't the QR code on my slide scan?

It's too small, it's stretched, there's too little contrast on the projector, or it's a light code on a dark background. If it scans but shows a sign-in page, the problem is the link's sharing settings, not the code.

### Can I change a QR code after the presentation?

Only if it's a dynamic code. A static code stores the link in the pattern, so a new link needs a new code and a new copy of the slides. A dynamic code can be repointed in seconds, and every copy of the deck follows.

### Do Mentimeter and Kahoot QR codes expire?

Mentimeter says its QR codes don't expire, though the 8-digit number renews after 48 idle hours. A Kahoot live game PIN and QR code last for that session only, up to 8 hours.

## Put a code on your next deck

If the code is for one session and one link, a free static code is fine. If the deck will be shared, uploaded or used again, make the code dynamic, so a closed form or a moved file is a 10-second fix instead of a dead link in every copy.

**[Create a free account for codes you can change →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
