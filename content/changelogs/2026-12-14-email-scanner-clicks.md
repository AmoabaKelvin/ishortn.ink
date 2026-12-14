---
date: 2026-12-14T12:00:00
version: 2.32.7
title: Email security scanners no longer count as clicks
shortDesc: Clicks from mail scanners and cloud data centres are left out of your analytics and your monthly tracked clicks
category: improved
---

## Clicks from people, not mail scanners

When you put a short link in an email, the recipient's mail security service (Microsoft Safe Links, Proofpoint, Mimecast and others) often opens it a few minutes after you send, from a cloud data centre and with a normal Chrome user agent. Until now those visits counted as clicks, which is why email links could show a burst of desktop clicks from places like Boydton or Moses Lake right after a send.

iShortn now checks the network each click comes from. Clicks from networks that host mail scanners and cloud crawlers, such as Microsoft, Google Cloud, Amazon Web Services, Proofpoint, Mimecast and Barracuda, are treated like other bot traffic. They don't appear in your link's clicks, charts, locations or devices, and they don't count toward your monthly tracked clicks. A visit from one of those networks that looks like a person opening the page in a real browser still counts.

The redirect itself hasn't changed: everyone who opens the link still lands on your page. Clicks recorded before today stay as they were.

For how to spot scanner clicks in older reports, see [bot clicks on email links](/blog/email-link-bot-clicks).
