---
title: "QR Code for a Google Drive File or PDF: Make One You Can Update Without Reprinting"
seoTitle: "QR Code for a Google Drive File or PDF"
description: "Make a QR code for a PDF or any Google Drive file, fix the access setting that breaks most of them, and swap the file later without reprinting."
date: "2027-01-06"
author: "Kelvin Amoaba"
tags: ["qr code", "google drive", "pdf", "dynamic qr code", "guide"]
published: true
---

To make a QR code for a Google Drive file, set the file's sharing to **Anyone with the link**, copy the link and paste it into a QR code generator. It works the same for a PDF, a price list, a brochure, a worksheet, a video or a whole folder. Skip the sharing step and everyone who scans the code sees a "request access" page instead of your file.

The harder question is what happens when the file changes: a new price list in January, a corrected brochure, next term's handout. This guide covers the setup, two ways to update the file behind a printed code, and the problems that make Drive QR codes fail.

We make iShortn, a link shortener with QR codes. We don't host files. Your PDF stays in Google Drive, Dropbox, OneDrive or on your own site, and the code points at it. Google's steps come from its own help pages, read on 5 December 2026.

## The short version

1. In Google Drive, share the file with **Anyone with the link** as a **Viewer**, then copy the link.
2. Paste the link into a QR code generator and download the code.
3. Scan it with a phone that isn't signed in to your Google account, before you print.
4. To change the file later, either upload a new version to the same Drive file, which keeps the link and the code, or use a dynamic QR code you can point at a different file.

## Step 1: Share the file so anyone can open it

QR codes are scanned by people who aren't in your Google account: customers, parents, guests. The file has to be open to them.

From Google's [sharing help page](https://support.google.com/drive/answer/2494822):

1. In Google Drive, select the file and click **Share**.
2. Under **General access**, change **Restricted** to **Anyone with the link**.
3. Keep the role as **Viewer**, so people can read the file but not change it.
4. Click **Copy link**, then **Done**.

"Anyone with the link" includes anyone the link gets forwarded to. They can all open the file without signing in. Don't put anything in a QR code you wouldn't put on the poster itself.

On a work or school Google account, your administrator may block sharing outside the organisation. If **Anyone with the link** isn't offered, that's why. Ask them, or put the file on your website instead.

**For a folder.** Share the folder the same way and use the folder's link. People see the list of files and tap the one they want. It's handy for a set of handouts or event photos, and clumsy for a single document.

## Step 2: Make the QR code

**For a file that will never change.** Paste the Drive link into our free [QR code generator](/qr-code-generator) and download PNG for screens or SVG for print. No account needed. It's a static code: the link is stored in the pattern, it never expires, and nothing sits between the scan and your file.

**For a file you'll update, or if you want scan counts.** Use a dynamic code. It stores a short link, and the short link points at your file. You can change where it points after printing, and every scan is counted. More on that below. If you only need a short link to type or read out, the [Google Drive link shortener](/google-drive-link-shortener) makes one from the same share link.

Either way, print the code at least 2 to 3 cm wide for something read at arm's length, and bigger for a poster across a room. Our guide on [how to check if a QR code works](/blog/how-to-check-if-a-qr-code-works) covers size and testing.

## Step 3: Update the file without reprinting the code

There are two ways to do this, and which one you need depends on what kind of file it is.

### Option A: Upload a new version of the same Drive file

For uploaded files such as PDFs, Word files and images, Drive can replace the contents and keep the file. From Google's [file versions help page](https://support.google.com/drive/answer/2409045):

1. In drive.google.com, click the file.
2. Click **More**, the three dots at the top right, then **File information** > **Manage versions**.
3. Click **Upload new version** and choose the new PDF.

It's still the same file, so the same link and the same QR code open the new version. Google keeps old versions for 30 days or until there are 100 newer ones, unless you mark one **Keep forever**.

Three things catch people out:

- **This only works for uploaded files.** Google Docs, Sheets and Slides have their own version history and are always live anyway: edit the Doc and the code shows the edited Doc.
- **Uploading a new file from scratch creates a new link.** If you drag in `price-list-2027.pdf` as a separate file, the code still opens `price-list-2026.pdf`. Use **Manage versions**, not a fresh upload.
- **Dropbox and OneDrive behave differently.** Whether replacing a file keeps its shared link depends on how you replace it, and their own help pages don't promise it. Test before you rely on it.

### Option B: Point a dynamic code at the new file

A dynamic code doesn't care where the file lives. When you have a new PDF, a new Drive file, a Dropbox link or a page on your website, change the code's destination and every printed copy opens the new file.

This is the safer choice when:

- different people upload files and someone will forget **Manage versions**,
- the file might move from Drive to your website, or from one account to another,
- you want to know how many people scanned the code, or
- you might delete the old file.

To make one in iShortn:

1. [Create a free account](/auth/sign-up), open **QR Codes** and click **New QR Code**.
2. Choose the **Link** type and paste the Drive link.
3. Add a logo or colours if you like, pick PNG or SVG under **Download as**, and click **Generate & Download**.
4. When the file changes, open the code, choose **Edit QR code** and paste the new link into **Destination URL**. Every printed copy opens the new file from then on.

The free plan includes 5 dynamic codes that don't expire, with scan counts for the last 7 days. Scans show when, from roughly where and on what kind of device. We don't know who scanned.

## Why a Google Drive QR code isn't working

**"You need access" or "Request access".** The file is still **Restricted**. Change general access to **Anyone with the link**. This is the most common fault by far, and it usually appears after someone replaces the file with a new upload whose sharing was never set.

**A sign-in page.** On a work or school account, the file is shared only with people in your organisation. Outside visitors can't open it.

**A "not found" error.** The file was deleted or moved to the bin. With a dynamic code, point it at the new copy. With a static code, you'll need a new code. iShortn Pro checks link and QR code destinations once a day and emails you when one returns "not found", so a deleted file gets noticed before your customers report it. It can't spot a sharing change, because Google shows a sign-in page instead of an error.

**The PDF is slow or hard to read on a phone.** Drive shows PDFs in its own viewer, and large or image-heavy files load slowly on mobile data. Keep the file small and use a large font. For anything people read on their phone every day, a web page beats a PDF.

**It opens the wrong version.** Someone uploaded a new file instead of a new version. Either move the code to the new file or use **Manage versions** on the old one.

## Where Drive and PDF QR codes work well

- **Price lists and January sale flyers.** Print the code once on the counter card. Each new price list replaces the old one behind it.
- **Product manuals and safety sheets.** Manufacturers put codes on packaging that ships for years. See [QR codes for instruction manuals](/blog/qr-code-for-instruction-manuals) and [SDS QR codes](/blog/sds-qr-code).
- **Menus.** Covered in our [restaurant menu QR code guide](/blog/qr-code-for-restaurant-menu), including when a web page is better than a PDF.
- **Class handouts and reading lists.** A dynamic code on the classroom wall points at this week's handout. For forms rather than files, see [how to make a QR code for a Google Form](/blog/qr-code-for-google-form).
- **Event programmes and maps.** One code on the badge or table card, updated when the schedule changes on the day.

## Why not a "PDF QR code generator"?

Many QR code sites offer to host your PDF and give you a code for it. That's convenient, but check what happens when you stop paying before you print. Some services switch codes off at the end of a trial. QR Code Generator PRO's [help page](https://support.qr-code-generator.com/hc/en-us/articles/7665046137613) says dynamic codes are "deactivated and point to a service page" when the trial ends. Others limit free codes by scan count, like QR TIGER's free plan at 500 scans per code ([pricing](https://www.qrcode-tiger.com/payment), read 2 December 2026).

Keeping the PDF in your own Drive avoids that dependency. If you ever stop using the QR tool, the file is still yours. A static code to a Drive file costs nothing and keeps working for as long as the file is shared. For a full comparison of what dynamic codes cost and what happens when you cancel, see [how much a dynamic QR code costs](/blog/dynamic-qr-code-pricing).

A hosted-PDF service is one step simpler, though, and iShortn can't host the file for you.

## What it costs

- **Free, no account.** Static codes from our [QR code generator](/qr-code-generator). They never expire.
- **Free account.** 5 dynamic codes you can point at a new file at any time, with scan counts. No ads, no watermark and no expiry date. Codes keep working if you later stop using a paid plan.
- **Pro, $8 a month or $80 a year.** Unlimited dynamic codes, a year of scan history, daily alerts when a file goes missing, and codes on your own domain, such as `docs.yourshop.com/price-list`.

See [pricing](/pricing) for the full comparison.

## Questions

### How do I make a QR code for a PDF for free?

Upload the PDF to Google Drive, share it with **Anyone with the link**, copy the link and paste it into a free QR code generator. The code never expires as long as the file stays shared.

### Can I change the PDF behind a QR code?

Yes, in two ways. Upload a new version of the same Drive file with **Manage versions**, which keeps the link. Or use a dynamic QR code and change its destination to the new file.

### Why does my Google Drive QR code say I need access?

The file's general access is still **Restricted**. Open **Share** and change it to **Anyone with the link**.

### Can I make a QR code for a Google Drive folder?

Yes. Share the folder with **Anyone with the link** and use the folder's link. People see the list of files in it.

### Do Google Drive QR codes expire?

No. The code is just a link. It works for as long as the file exists and stays shared. Dynamic codes depend on the service that runs them; iShortn's don't expire on any plan.

### Can I see how many people scanned a Drive QR code?

Not with a static code, and Google Drive doesn't count views of a shared file. A dynamic code counts every scan, with the time, rough location and device type.

## Make a code that outlives the file

If the file will never change, a free static code is all you need. If it's a price list, a handout or a manual that will be updated, make the code dynamic now and save yourself a reprint later.

**[Create a free account for editable QR codes →](/auth/sign-up)**

5 dynamic QR codes on the free plan, with scan counts, no ads and no expiry date.
