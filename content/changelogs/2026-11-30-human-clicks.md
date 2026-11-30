---
date: 2026-11-30T18:00:00
version: 2.31.0
title: Human clicks in link analytics
shortDesc: Link analytics, the overview, the API and the Monday email now lead with clicks from browsers and apps, so you can see the people who clicked at a glance
category: improved
---

## Human clicks

Your analytics now open with **Human clicks**, the clicks that came from browsers and apps. That's the people who tapped your link or scanned your QR code. **All clicks** sits next to it, so you see both numbers at once.

It shows up in three places.

- **Link analytics.** Open any link from the dashboard. The first card is Human clicks, compared with the previous period, then All clicks and unique visits, plus verified visits if you use them. Hover the info icon on the card to see what it counts.
- **Analytics overview.** The same two cards, for all the links in your workspace.
- **The Monday email.** The weekly summary leads with last week's human clicks and the change from the week before. All clicks is on the line below.

iShortn still records requests from scripts, HTTP clients such as `curl`, and headless browsers. They count in All clicks but not in Human clicks. In-app browsers, such as Instagram's, count as human clicks.

How clicks count toward your plan hasn't changed. Free-plan click quotas and click limits count every click the same way they did before.

### In the API

`GET /api/v1/analytics/{alias}` now returns `humanClicks` and `humanClicksPerDate`. `totalClicks` and the other fields are unchanged. Days older than raw-data retention are stored as daily totals without this split, so their clicks count toward both. The [link analytics API docs](/docs/api/link-analytics) list every field, and [Analytics](/docs/analytics) explains how clicks are counted.
