---
date: 2026-11-29T10:00:00
version: 2.27.0
title: Free bulk, Wi-Fi and contact card QR code generators, and a link tracker page
shortDesc: Make up to 500 QR codes at once from a CSV or a list, print a Wi-Fi sign for guests, put your contact details on a business card, and start tracking clicks on any link
category: new
---

## Bulk QR code generator

The [bulk QR code generator](/qr-code-generator/bulk) turns a CSV file or a pasted list into a ZIP of QR codes. Paste one link or line of text per row, or upload a `.csv` file up to 2 MB. The content comes from a `url` column (or `content`, `link`, `text` or `data`), and files are named from a `name`, `title` or `alias` column, or by row number. Files that use semicolons instead of commas, as Excel saves them in some regions, work too.

Each batch holds up to 500 codes. Rows with an empty content cell or more than 900 characters are skipped and listed in the preview, so you can fix them before downloading. You can pick a colour and add a PNG or JPEG logo up to 2 MB.

The ZIP has a 1024px PNG and an SVG for every row, plus `index.csv` listing each file next to its content. The same `url`, `alias` and `title` columns work in the dashboard's CSV import.

## Wi-Fi QR code generator with a printable sign

The [Wi-Fi QR code generator](/qr-code-generator/wifi) makes a code that joins your network in one scan. Enter the network name and password, choose WPA/WPA2/WPA3, WEP or no password, and tick **Hidden network** if it isn't broadcast. Download the code as a PNG or SVG.

It also makes an A5 sign with the code, the network name and, if you choose, the password, under a heading you can change (up to 40 characters). The sign downloads as a PDF or a 300 dpi PNG. The PDF only prints Latin letters, so for other network names use the PNG.

## vCard QR code generator

The [vCard QR code generator](/qr-code-generator/vcard) puts a contact card in a QR code for business cards. Add your name, company, job title, up to two phone numbers, email, website, address and a note. When someone scans it, their phone offers to save the contact. Download the code as a PNG or SVG, or the contact itself as a `.vcf` file. When a card holds a lot of detail, the page suggests printing the code at least 2.5 cm wide or removing fields.

## Link tracker page

The [link tracker](/link-tracker) page explains what iShortn records for each click: time, country and city, device, referrer and unique visitors, with known bots left out. Paste a URL and **Track this link** opens the link editor with the URL filled in, or sign-up first if you don't have an account. Tracking needs a free account, which includes 30 links and 1,000 tracked clicks a month.

## No account needed for the QR tools

The three QR generators need no account. The codes and files are made in your browser, and what you enter, including Wi-Fi passwords and CSV files, isn't sent to our servers. The codes are static: the content is stored in the code itself, so they don't expire, but they can't be edited after printing and scans aren't counted.

For QR codes you can change after printing and scan counts by day, country and device, create them in the [dashboard](/dashboard/qrcodes/create).
