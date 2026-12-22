---
title: "How to Make a QR Code for a Google Form and Reuse It Next Term"
seoTitle: "How to Make a QR Code for a Google Form"
description: "Publish the form, copy the responder link and turn it into a QR code. Why Google Form codes show a sign-in page, and how to reuse one code next term."
date: "2027-01-04"
author: "Kelvin Amoaba"
tags: ["qr code", "google forms", "sign-up sheet", "attendance", "guide"]
published: true
---

To make a QR code for a Google Form, publish the form, copy its responder link from **Published** > **Copy responder link**, and paste that link into a QR code generator. Google Forms doesn't make QR codes itself, but Chrome on a computer can, and so can any free generator. It takes about two minutes.

The part people get wrong is what happens next term. A new form, or a copy of the old one, has a new link, so a code printed on a poster, a classroom door or a reception desk still opens last term's form. This guide shows the quick way, the way that survives a new form, and the five reasons a Google Form QR code shows an error instead of the form.

We make iShortn, a link shortener with QR codes. The quick way below needs no account with us. Google's steps come from its own help pages, read on 5 December 2026.

## The short version

1. Publish the form. Since January 2026 every Google Form has to be published before anyone can fill it in.
2. Copy the responder link, not the editor link from your address bar.
3. Paste it into a QR code generator and download the code.
4. Scan it with a phone that isn't signed in to your Google account before you print.
5. If you'll use the same printed code for next term's or next event's form, make it a dynamic code so you can point it at the new form later.

## Step 1: Publish the form and copy the responder link

Google changed how forms are shared. New forms have needed publishing since December 2024, and Google upgraded all existing forms in January 2026. If you learned Forms before that, the **Send** button you remember is gone. Several guides that rank for this search still describe it.

The current steps, from Google's [publish and share help page](https://support.google.com/docs/answer/2839588):

1. Open the form and click **Publish** at the top right.
2. Click **Manage** to choose who can respond. Under **General access**, choose **Anyone with the link** if people outside your school or company will fill it in.
3. Click **Done**, then **Publish**. The button now says **Published**.
4. Click **Published**, then **Copy responder link**. You can tick **Shorten URL** first to get a shorter `forms.gle` link. Either one works in a QR code. For a readable link you can point at next term's form, see [how to shorten a Google Form link](/blog/how-to-shorten-a-google-form-link).

The responder link ends in `/viewform`, or starts with `forms.gle` if you shortened it. If the link you copied ends in `/edit`, that's your editor link. Anyone who scans a code made from it gets an access-request page.

## Step 2: Turn the link into a QR code

**Quickest way, no account.** Paste the responder link into our free [QR code generator](/qr-code-generator) and download PNG for screens or SVG for print. You can add a logo and colours. This makes a static code, with the form's link stored in the pattern itself. It never expires, and it never changes.

**Already in Chrome on a computer.** Open the live form (the responder link, not the editor), then click **More**, the three dots at the top right, then **Cast, save, and share**, **Create QR code**, and download it. That's from Google's [Chrome help](https://support.google.com/chrome/answer/10051760). The code is plain black and white, and it's static too.

A static code is the right choice for a one-off: a survey at Saturday's event, a sign-up sheet for one trip. Print it, use it, recycle the poster.

## Step 3: Use a dynamic code if the form will change

A dynamic QR code holds a short link, and the short link points at your form. When you make a new form, you change where the short link points. The printed code stays the same.

Google Forms gives you a new link in more situations than you might expect:

- **A new form for each term, class or event.** Each one has its own address.
- **Make a copy.** A copied form is a separate file with its own link, and Google's community experts note that copies start unpublished.
- **Switching tools.** If you move registrations from Google Forms to Microsoft Forms, Jotform or a booking page, the link changes completely. For codes made in Microsoft Forms, see [how to make a QR code for Microsoft Forms](/blog/microsoft-forms-qr-code).

With a dynamic code, the code on the classroom door, the gym's front desk, the church noticeboard or the back of your business card can be laminated once and reused all year.

To make one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste the responder link.
3. Add a logo or colours if you like, pick PNG or SVG under **Download as** and click **Generate & Download**.
4. Next term, open the code, choose **Edit QR code**, paste the new form's responder link into **Destination URL** and save. Every printed copy opens the new form from then on.

The free plan includes 5 dynamic QR codes that don't expire, with scan counts for the last 7 days.

## Scans vs responses: the number Google doesn't show you

Google Forms tells you how many people submitted. It can't tell you how many people opened the form and gave up. A dynamic code counts every scan, so you can compare the two:

| Scans | Responses | What it probably means |
|---|---|---|
| 120 | 95 | The form works. Most people who open it finish it. |
| 120 | 30 | People start and stop. The form is too long, asks for sign-in, or the first question puts people off. |
| 8 | 6 | The form is fine, but few people see or scan the code. Move it, enlarge it, or say what's in it for them. |

Scan counts also show when people scanned and on what kind of device, which helps you decide where to put the next poster. iShortn doesn't know who scanned, only how many, when and from roughly where.

If you put the same form on several posters, give each placement its own code: one for the front desk, one for the staff room, one for the newsletter. Each code points at the same form and counts its own scans, so you can see which spot works.

## Why a Google Form QR code isn't working

If the code scans but the phone shows an error, a sign-in page or "request access", it's almost always the form's settings, not the code. Check these in order.

### 1. The form isn't published

Since January 2026 an unpublished form can't be opened by responders at all. Google's help says "If the form is unpublished, responders with the link can't access it." Copies start unpublished too. Open the form and check that the top-right button says **Published**.

### 2. The code was made from the editor link

If the link inside the code ends in `/edit`, people get an access-request page. Make the code again from **Copy responder link**. With a dynamic code you only change the destination; the printed code stays.

### 3. Only people in your organisation can respond

Google's help says forms made with work or school accounts "are only accessible to people within the organization" unless the creator changes the settings ([source](https://support.google.com/docs/answer/14759616)). Parents, guests and customers then see a sign-in page. Change it under **Published**, **Manage**, **General access**. Your administrator may block this setting for outside responders, in which case ask them.

### 4. The form asks people to sign in

Two settings make every responder sign in to a Google account. File upload questions always need sign-in ([source](https://support.google.com/docs/answer/7322334)), and so does collecting **Verified** email addresses ([source](https://support.google.com/docs/answer/139706)). Students on school iPads and visitors without Google accounts get stuck. If you don't need either, switch to **Responder input** for emails and drop the upload question.

### 5. The form is closed

A closed form shows "The form is no longer accepting response", which is Google's exact wording, or your own closing message. Check **Accepting responses** under **Published**. Also check whether someone set a close date or a response limit, since Google added automatic closing in January 2026.

If the form opens on your phone but not on someone else's, test with a phone that isn't signed in to your Google account, or in a private browser tab. That's how a parent or customer sees it. Our guide on [how to check if a QR code works](/blog/how-to-check-if-a-qr-code-works) covers the printing side: size, contrast and quiet zone.

## Uses that work well

**Class and course sign-ups.** January is when classes, clubs and courses restart. One code on the flyer, the noticeboard and the door, pointing at this term's sign-up form.

**Attendance.** A code on the board opens a short attendance form. One caution: a photo of the code works from anywhere, so a student can sign in a friend from the corridor. Use Google's **Set close date or response limit** to close the form when the session ends, or point the dynamic code at a fresh form each week.

**Event registration and feedback.** Registration on the poster before the event, then point the same code at the feedback form afterwards. People who scan it at the door later get the right form for that moment.

**Customer feedback and enquiries.** A code on the counter, the receipt or the delivery note. For Google reviews specifically, use our free [Google review QR code generator](/google-review-qr-code) instead, which opens the review box directly.

For more classroom uses, see [QR codes for teachers](/blog/qr-codes-for-teachers). For flyer size and placement, see [how to put a QR code on a flyer](/blog/qr-code-for-flyers).

## What it costs

- **Free, no account.** Static Google Form QR codes from our [generator](/qr-code-generator) or from Chrome. They never expire.
- **Free account.** 5 dynamic QR codes you can repoint at a new form whenever you like, with 7 days of scan history. No ads, no watermark and no expiry date.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of scan history, and codes on your own domain, such as `join.yourclub.org`, which people trust more than an unfamiliar short link.

See [pricing](/pricing) for the full comparison.

## Questions

### Does Google Forms have a QR code generator?

No. Google Forms has no QR code option. Copy the responder link and paste it into a QR code generator, or use Chrome on a computer: open the form, then **More**, **Cast, save, and share**, **Create QR code**.

### Is a QR code for a Google Form free?

Yes. A static code costs nothing and never expires. A dynamic code, which you can point at a new form later, is free for up to 5 codes on iShortn.

### Why does my Google Form QR code ask people to sign in?

The form is limited to your organisation, it has a file upload question, or it collects verified email addresses. All three need a Google sign-in. Change the setting in the form, not the QR code.

### Can I change the form a QR code opens after printing it?

Only if it's a dynamic code. A static code stores the form's link in the pattern, so a new form needs a new code. A dynamic code can be repointed in a few seconds.

### Does the QR code change if I edit the form?

No. Editing questions keeps the same form and the same link, so any code keeps working. Only a new form or a copy gets a new link.

### Can a Google Form QR code stop working on a set date?

Yes. Google Forms can close itself on a date or after a number of responses: **Published**, **Accepting responses**, **Set close date or response limit**. A dynamic iShortn code can also stop on a date with **Disable after date**.

## Make a code you can reuse

If the form is for one event, a free static code is all you need. If the code is going on something that stays up all term, make it dynamic, so next term's form is a 10-second change instead of a reprint.

**[Create a free account for reusable QR codes →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
