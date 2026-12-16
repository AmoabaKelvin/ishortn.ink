---
title: "QR Code Size for Print: Minimum Size, Distance Chart and File Resolution"
seoTitle: "QR Code Size for Print: Minimum Size and Chart"
description: "Print a QR code at least 2 cm (0.8 in) wide, and 1 cm wider for every 10 cm of scanning distance. A size chart, why long URLs need bigger codes, and what file to send the printer."
date: "2026-12-17"
author: "Kelvin Amoaba"
tags: ["qr code", "print", "small business", "qr code size", "guide"]
published: true
---

A printed QR code should be at least 2 x 2 cm (0.8 x 0.8 inches), and 1 cm wider for every 10 cm between the code and the person scanning it. So a code on a table card needs about 2.5 cm, a code on a poster read from a metre away needs about 10 cm, and a code in a shop window read from 3 metres needs about 30 cm. The rule is from the Nielsen Norman Group's [QR code usability guidelines](https://www.nngroup.com/articles/qr-code-guidelines/), and it holds for codes that encode a short web address.

Two things make that minimum too small. One is a long URL inside the code. The other is a low-resolution file. This guide covers both, with a size chart you can print from.

We make iShortn, a link shortener with dynamic QR codes, so the last section shows how a short link keeps a printed code small. The size rules apply to any QR generator.

## QR code size chart

Based on the NN/g ratio of 1 cm of code for every 10 cm of distance, with their 2 cm floor:

| Where the code goes | Scanning distance | Minimum width |
|---|---|---|
| Business card, label, product tag | 15 to 20 cm | 2 cm (0.8 in) |
| Flyer, menu, table card, packaging | 25 to 30 cm (arm's length) | 2.5 to 3 cm (1 to 1.2 in) |
| A4 or Letter poster on a noticeboard | 50 cm | 5 cm (2 in) |
| Poster on a wall, trade show stand | 1 metre | 10 cm (4 in) |
| Window sign, roll-up banner | 2 metres | 20 cm (8 in) |
| Shop window or banner across a room | 3 metres | 30 cm (12 in) |
| Billboard, side of a vehicle | 5 metres or more | 50 cm (20 in) or larger |

NN/g notes that the "official minimum size for a QR code is 1 cm x 1 cm," but that this "can be too small for reliable scanning." Treat 2 cm as the real floor. They also say to go bigger where the light is poor, such as a bar, a restaurant at night or a car park.

These widths are for the code itself. The empty margin around the code, covered below, comes on top.

## Why the same size doesn't work for every code

A QR code is a grid of small squares called modules. The more characters you put in it, the more modules it needs, and at a fixed print size each module gets smaller. Small modules are what make a code hard to scan: they blur on cheap paper, smear on uncoated card, and need the phone to be closer.

We encoded some typical web addresses at two error correction levels. Level M is the default in most generators, ours included. Level H is what generators switch to when you add a logo.

| What the code opens | Characters | Grid at level M | Grid at level H |
|---|---|---|---|
| A homepage, `https://www.yourshop.com` | 24 | 25 x 25 | 29 x 29 |
| A short link, `https://ishortn.ink/aB3dE5fG7` | 29 | 29 x 29 | 33 x 33 |
| A Google review link with a Place ID | 79 | 37 x 37 | 49 x 49 |
| A Google Drive file link | 82 | 37 x 37 | 49 x 49 |
| A product page with five UTM tags | 123 | 49 x 49 | 61 x 61 |

At a 2 cm print size, the module sizes work out like this:

| Grid | Module size at 2 cm |
|---|---|
| 29 x 29 | 0.69 mm |
| 37 x 37 | 0.54 mm |
| 49 x 49 | 0.41 mm |
| 61 x 61 | 0.33 mm |

The product page with UTM tags and a logo has modules half the width of the short link's. To give it the same module size as a 29 x 29 code, you'd print it about twice as wide: 5 cm on a flyer instead of 2.5 cm.

**A simple adjustment.** If your code's grid is bigger than 29 x 29, multiply the width from the chart by the grid size divided by 29. A 49 x 49 code at arm's length needs about 2.5 cm x 49 / 29, which is 4.2 cm. You can count the grid on screen, or check the version if your generator shows it: version 1 is 21 x 21, and each version adds 4 modules a side, so version 3 is 29 x 29.

The easier fix, and the one we'd pick, is to put less in the code. A shortened link turns a 123-character address into about 30 characters, and the code prints small again. That's why print designers shorten links before they make a QR code.

## Leave a quiet zone around the code

[Denso Wave](https://www.qrcode.com/en/howto/code.html), the company that invented the QR code, says a code "requires a four-module wide margin at all sides". That margin is the quiet zone, and nothing can be printed in it: no text, no border, no photo, no coloured background.

For a 29 x 29 code printed 2.5 cm wide, each module is about 0.86 mm, so the quiet zone is about 3.5 mm on every side. Most generators include it in the downloaded file. The trouble starts when a designer crops the white edge so the code lines up with other elements. A cropped code can stop scanning.

## Get the file resolution right

A code that's big enough can still fail if the file is too small for the print size and gets blurry edges.

**For PNG or JPG files**, the print width is the pixel width divided by the printer's resolution. Most print shops work at 300 dpi:

| PNG width | Sharp up to (at 300 dpi) |
|---|---|
| 300 px | 2.5 cm (1 in) |
| 600 px | 5 cm (2 in) |
| 1024 px | 8.7 cm (3.4 in) |
| 2000 px | 16.9 cm (6.7 in) |

Our [free QR code generator](/qr-code-generator) downloads a 1024-pixel PNG, which covers business cards, flyers, menus and table cards.

**For anything bigger, use an SVG.** SVG is a vector format: the printer can scale it to any size and the edges stay sharp. Posters, banners, window vinyl and vehicle graphics should always start from a vector file. If your print shop asks for PDF or EPS, open the SVG in Illustrator, Inkscape, Affinity Designer or Canva and export it in the format they want.

Don't resize a PNG unevenly, and don't let a layout program stretch it to fit a box. A QR code has to stay square.

## Printing tips that affect scanning

- **Dark code on a light background.** NN/g advises against inverted codes (light on dark): most new phones can read them, "but not all scanning technology used in physical locations can do so."
- **Matte beats gloss for small codes.** Gloss laminate and foil reflect light into the camera. If you must laminate, make the code bigger.
- **Keep it flat.** A code wrapped around a bottle or a cup distorts. Put it on the flattest side, or make it small relative to the curve.
- **Watch the paper.** Textured, recycled and uncoated stock spreads ink, which closes up small modules. Go one size up from the chart.
- **Test the proof, not the screen.** Print one copy at the real size, put it where it will go, and scan it from the real distance with an older phone as well as a new one. Our guide on [how to check if a QR code works](/blog/how-to-check-if-a-qr-code-works) has a full checklist.

## Print a code you can still change

Once a code is printed, you can't change what it contains. If it holds a long product URL and that page moves, every printed copy points at a dead page.

A dynamic QR code contains a short link instead, and the short link redirects to your page. For print, that does two things:

1. **The code stays small.** A short link is 30 characters or fewer, so the code is a 29 x 29 grid or smaller at level M, whatever the destination is. Long Google review links, Drive files and tagged campaign URLs all print at the minimum size.
2. **You can change the destination after printing.** If the menu, the price list or the event page changes, edit where the short link points. The printed code keeps working.

With iShortn, every dynamic code also counts its scans, so you can see which flyer, poster or table card is being used. You can see the scans in the [QR code tracker](/qr-code-tracker), and our guide on [how to track QR code scans](/blog/how-to-track-qr-code-scans) covers combining scan counts with Google Analytics.

The free plan includes 5 dynamic QR codes and 1,000 tracked clicks and scans a month. Pro is $8 a month ($80 a year) with unlimited QR codes and 3 custom domains, so your codes can open an address like `qr.yourshop.com/menu` instead of ours. See [pricing](/pricing) for the full limits. If you only need a code that never changes, the [free generator](/qr-code-generator) makes static codes without an account.

For placement-specific advice, see our guides to [QR codes on flyers](/blog/qr-code-for-flyers), [business cards](/blog/qr-code-on-business-cards) and [product packaging](/blog/qr-code-on-product-packaging).

## Frequently asked questions

### What is the minimum size for a QR code?

2 x 2 cm (0.8 x 0.8 inches) for a code scanned up close. The Nielsen Norman Group puts the official minimum at 1 x 1 cm but says that can be too small to scan reliably. Codes that hold long URLs or a logo need to be bigger.

### How big should a QR code be on a poster?

About one tenth of the distance people will scan it from. For a poster read from 1 metre, print the code about 10 cm (4 inches) wide. From 2 metres, about 20 cm.

### What is the 10:1 rule for QR codes?

The scanning distance should be no more than about ten times the width of the code. It's the same as NN/g's guidance of 1 cm of code for every 10 cm of distance.

### What resolution should a QR code be for printing?

At 300 dpi, a PNG needs about 118 pixels per centimetre of print width (300 per inch). A 1024-pixel PNG prints sharply up to about 8.7 cm. For anything larger, use an SVG.

### Does a longer URL make a QR code harder to scan?

Yes, at the same print size. More characters need more modules, so each module is smaller. A 123-character URL makes a 49 x 49 grid where a short link makes 29 x 29. Shorten the link, or print the code bigger.

### How big is the quiet zone around a QR code?

Four modules wide on every side, according to Denso Wave. Nothing should be printed in that margin.

## Make a QR code for print

Paste your link into the [free QR code generator](/qr-code-generator) to get a print-ready PNG or SVG, or [create a free iShortn account](/auth/sign-up) to make dynamic codes you can edit and track after they're printed.
