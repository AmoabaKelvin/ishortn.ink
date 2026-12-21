// category is the product type the comparison is framed as, used in the page title and description.
// pricesCheckedOn is the ISO date the competitor's plans and prices were last verified on their
// live pricing page; it is shown on the comparison page, so bump it whenever the data is re-checked.
// guide is an optional blog post slug linked from the comparison page once the post is live.
// Optional, filled per competitor: seoTitle replaces the generated comparison title in the page
// <title> and Open Graph title (keep it under 60 characters, with the brand once); metaDescription
// replaces the generated meta description; pricingTitle replaces the "How the pricing compares"
// heading; pricingPlans ({ name, price, includes }[]) lists the competitor's plans under pricing;
// migrationSteps renders an ordered "How to move" list; faqs renders an FAQ section with FAQPage
// JSON-LD; relatedGuides renders a "Related reading" list (blog links appear once the post is live);
// linksStayYours renders the "Your links stay yours" section from src/lib/copy/link-ownership.ts.
export const competitors = {
  bitly: {
    name: "Bitly",
    slug: "bitly",
    category: "URL shortener",
    seoTitle: "Bitly vs iShortn: Free Plan, Pricing and Migration (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "The most popular URL shortener",
    description:
      "Bitly Free allows 5 links and 2 QR codes a month, with no click data and an ad page before each link opens. Here's how iShortn compares, and how to move your Bitly links.",
    metaDescription:
      "Bitly Free: 5 links a month, no click stats, an ad page. iShortn Free: 30 links with stats and no ads. Checked Nov 2026, plus how to move your links.",
    freeLinks: "5/month",
    freeAnalytics: "None on Free; 30 days of history on Core",
    customDomains: "Branded links from Growth ($29/mo); Core lists a complimentary domain",
    qrCodes: "2/month on free",
    apiAccess: "1,000 requests/month on free",
    teamFeatures: "Enterprise only",
    passwordProtection: "Not listed on Bitly's pricing page",
    pricing:
      "Free, Core $10/mo (billed annually only), Growth $29/mo billed annually or $35 monthly, Premium $199/mo billed annually or $300 monthly",
    whySwitch: [
      "Bitly Free allows 5 links a month, and QR codes count toward them. iShortn Free gives you 30",
      "Bitly Free shows an ad page before each link opens. iShortn has no ad page on any plan",
      "Bitly Free has no click data. iShortn Free shows location, device and referrer for the last 7 days",
      "Bitly Core is $10/month billed annually, and branded links on your own domain need Growth at $29/month billed annually. iShortn Pro is $8/month with 3 custom domains",
      "You can change a link's destination on every iShortn plan. Bitly Free can't change a destination, and Core allows 5 changes a month",
      "iShortn Free includes 5 dynamic QR codes: edit the destination anytime, they never expire, and there are no ads",
      "Send a client a read-only stats page for any iShortn link or QR code, on every plan. They don't need an account",
      "Monthly iShortn plans can pause billing for 1 to 3 months instead of cancelling, and your links keep redirecting",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on bit.ly stay with Bitly, because Bitly owns that domain. Links on your own domain, such as go.yourbrand.com, keep their exact addresses.",
      "In Bitly, open Links, click Export and download the CSV from the email Bitly sends. Bitly lists export on Growth and higher.",
      "Add the same domain in iShortn under Domains, then replace Bitly's DNS records with the ones iShortn shows.",
      "Upload Bitly's CSV unchanged with Upload CSV. Custom back-halves become aliases, and Bitly's random codes can keep working too.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel Bitly.",
    ],
    faqs: [
      {
        question: "Is Bitly still free?",
        answer:
          "Yes. Bitly Free allows 5 links a month, and QR codes count toward them (2 a month). It shows no click or scan data, can't change a link's destination, and opens free links on a page with an ad. Paid plans start with Core at $10 a month, billed annually only.",
      },
      {
        question: "Is iShortn a good alternative to Bitly?",
        answer:
          "For small businesses, creators and freelancers, usually yes. iShortn Free gives you 30 links a month with location, device and referrer stats and no ad page, while Bitly Free allows 5 links with no click data. iShortn Pro is $8 a month with 3 custom domains; Bitly's branded links start on Growth at $29 a month billed annually. Bitly is the better fit if you need SSO, an uptime SLA or API access on a free plan.",
      },
      {
        question: "Can I move my Bitly links to iShortn without breaking them?",
        answer:
          "Links on your own domain keep their exact addresses: export them from Bitly, point the domain to iShortn and upload Bitly's CSV unchanged. Printed QR codes that open your domain keep working. Links on bit.ly can't move, because Bitly owns that domain, so the import creates a new short link for each one.",
      },
      {
        question: "Which Bitly plan do I need to export my links?",
        answer:
          "Bitly lists data export on Growth, Premium and Enterprise. Bitly's plan comparison ticks branded links only from Growth, so links made on Free or Core are on bit.ly and couldn't keep their addresses anyway.",
      },
      {
        question: "Does iShortn have an API like Bitly?",
        answer:
          "Yes. iShortn has a REST API for creating links and reading analytics on Pro and Ultra. iShortn Free has no API access, while Bitly Free includes 1,000 API requests a month.",
      },
      {
        question: "Does iShortn show ads before links open?",
        answer:
          "No, on any plan. Bitly Free shows a page with an ad before each link opens, and Bitly's paid plans remove it.",
      },
      {
        question: "Do Bitly links pass Facebook and Google click IDs to my page?",
        answer:
          "Partly. Bitly's help center lists parameter passing as an Enterprise feature that costs extra. When we added test parameters to two public bit.ly links in December 2026, fbclid, gclid and ttclid reached the destination, but msclkid, UTM tags and other parameters added to the short link were dropped. iShortn forwards every parameter on a short link to its destination on all plans, including Free.",
      },
    ],
    relatedGuides: [
      { href: "/teams/setup", label: "Want us to move your Bitly links for you? Team setup" },
      { href: "/docs/migrate-from-bitly", label: "Move your links from Bitly, step by step" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
      { href: "/blog/bitly-free-plan-limits", label: "Bitly free plan limits in 2026" },
      { href: "/blog/is-bitly-worth-it", label: "Bitly pricing: what each plan costs" },
      {
        href: "/blog/cancel-bitly-subscription",
        label: "How to cancel a Bitly subscription without breaking links",
      },
      { href: "/blog/bitly-alternatives", label: "The best Bitly alternatives, free and paid" },
      { href: "/blog/bitly-vs-tinyurl", label: "Bitly vs TinyURL vs iShortn" },
      { href: "/blog/best-free-url-shorteners", label: "The best free URL shorteners compared" },
      {
        href: "/blog/url-shortener-vs-link-management-platform",
        label: "URL shortener vs link management platform",
      },
      {
        href: "/blog/url-shortener-for-ads",
        label: "Using a URL shortener in Facebook, Google and TikTok ads",
      },
      { href: "/compare/tinyurl", label: "iShortn vs TinyURL" },
      { href: "/compare/short-io", label: "iShortn vs Short.io" },
      { href: "/compare/dub", label: "iShortn vs Dub" },
      { href: "/compare/cuttly", label: "Cuttly vs iShortn" },
      { href: "/compare/hovercode", label: "Hovercode vs iShortn" },
      { href: "/compare/t-ly", label: "T.LY vs iShortn" },
    ],
    migrationGuide: {
      href: "/docs/migrate-from-bitly",
      label:
        "Moving from Bitly? Import your Bitly export and keep the addresses on your own domain.",
    },
    guide: {
      slug: "bitly-alternatives",
      label: "Weighing other options? Read our guide to the best Bitly alternatives.",
    },
  },
  tinyurl: {
    name: "TinyURL",
    slug: "tinyurl",
    category: "URL shortener",
    seoTitle: "TinyURL vs iShortn: Free Click Tracking and Pricing (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "The original URL shortener",
    description:
      "TinyURL Free gives you 30 links a month but no click data. iShortn Free also gives you 30, and shows where every click came from. Here's how the two compare, and how to move your links.",
    metaDescription:
      "TinyURL Free gives 30 links a month with no click stats. iShortn Free gives 30 with country, device and referrer data. Prices checked November 2026.",
    freeLinks: "30/month with a free account",
    freeAnalytics: "None",
    customDomains: "Paid only",
    qrCodes: "Yes (static)",
    apiAccess: "Yes (free account)",
    teamFeatures: "Not listed on TinyURL's pricing page",
    passwordProtection: "Not listed on TinyURL's pricing page",
    pricing:
      "Free, Pro $9/mo billed annually ($11 monthly) for 125 links a month, Bulk 50K $69/mo billed annually ($83 monthly)",
    whySwitch: [
      "TinyURL Free has no click stats. iShortn Free records the country, city, device, browser and referrer of up to 1,000 clicks and scans a month",
      "TinyURL Free can't connect a domain you own; its pricing table lists bringing your own domain from Pro",
      "TinyURL Pro starts at $9/month (billed annually) for 125 links a month — iShortn Pro is $8/month for 1,000 links",
      "iShortn includes AI-powered link safety scanning on all plans",
      "TinyURL is the better fit if you only need a quick link without an account. iShortn needs a free account to create links",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own domain, such as go.yourbrand.com, can keep their exact addresses. Links on tinyurl.com stay with TinyURL, because TinyURL owns that domain.",
      "Get a list of your TinyURL links and their destinations as a CSV file.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then replace TinyURL's DNS records with the ones iShortn shows.",
      "Upload the file with Upload CSV in the dashboard. On Pro, rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel TinyURL.",
    ],
    faqs: [
      {
        question: "Does TinyURL show click stats on the free plan?",
        answer:
          "No. TinyURL's pricing table marks tracked clicks, the analytics dashboard and analytics history as not included on Free. iShortn Free records the country, city, device, browser and referrer for up to 1,000 clicks and scans a month and keeps 7 days of history.",
      },
      {
        question: "How much does TinyURL cost?",
        answer:
          "TinyURL Pro lists at $9 a month billed annually ($108 a year) or $11 billed monthly, for 125 links a month. Bulk 50K lists at $69 a month billed annually or $83 monthly. iShortn Pro is $8 a month, or $80 a year, for 1,000 links a month. TinyURL prices from tinyurl.com/app/pricing, checked 21 December 2026.",
      },
      {
        question: "Is iShortn a good alternative to TinyURL?",
        answer:
          "If you want to see who clicks your links, yes. Both free plans give you 30 links a month, but only iShortn's shows click data, and you can change a link's destination on every iShortn plan. TinyURL is quicker for a one-off link, because it doesn't need an account.",
      },
      {
        question: "Can I use my own domain on TinyURL's free plan?",
        answer:
          "No. TinyURL lists bringing your own domain on paid plans only. On iShortn, custom domains start on Pro at $8 a month, with up to 3 domains.",
      },
    ],
    relatedGuides: [
      { href: "/blog/tinyurl-alternatives", label: "TinyURL alternatives with free click stats" },
      { href: "/blog/bitly-vs-tinyurl", label: "Bitly vs TinyURL vs iShortn" },
      { href: "/blog/how-to-track-link-clicks", label: "How to track link clicks" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
      { href: "/compare/bitly", label: "Bitly vs iShortn" },
      { href: "/compare/cuttly", label: "Cuttly vs iShortn" },
    ],
    guide: {
      slug: "tinyurl-alternatives",
      label: "Weighing other options? Read our guide to TinyURL alternatives.",
    },
  },
  rebrandly: {
    name: "Rebrandly",
    slug: "rebrandly",
    category: "URL shortener",
    seoTitle: "Rebrandly vs iShortn: Free Plan and Custom Domains (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "Branded link management platform",
    description:
      "Rebrandly focuses on branded links, with a free tier that includes one custom domain, but iShortn delivers more links and analytics at a lower price.",
    metaDescription:
      "Rebrandly Free gives 10 links a month and detailed stats on 100 clicks. iShortn Free gives 30 links and stats on 1,000; Pro adds 3 custom domains for $8/mo.",
    freeLinks: "10/month",
    freeAnalytics: "Total click counts; detailed stats on 100 clicks/month, 30 days of history",
    customDomains: "1 on Free (your own or a free .bio domain); 2 on Essentials",
    qrCodes: "10/month on Free, with a watermark",
    apiAccess: "Yes (100 calls/min on free)",
    teamFeatures: "From Professional ($32/mo billed annually): 2 workspaces and teammates",
    passwordProtection: "From Professional: 50 password-protected links a month",
    pricing:
      "Free, Essentials $11/mo billed annually ($16 monthly), Professional $32/mo ($39 monthly), Growth $149/mo ($179 monthly)",
    whySwitch: [
      "Rebrandly Free gives 10 links a month and detailed stats on 100 clicks. iShortn Free gives 30 links a month and stats on up to 1,000 clicks and scans",
      "Rebrandly Free includes 1 custom domain and 10 links a month. iShortn Pro includes 3 custom domains, 1,000 links a month and 10,000 tracked clicks for $8/month",
      "Rebrandly QR codes have watermarks on free — iShortn QR codes are clean on all plans",
      "iShortn Pro adds geo and device targeting for $8/month, and AI-powered phishing detection checks links on every plan",
      "Rebrandly is the better fit if you want a custom domain on a free plan: Rebrandly Free includes one, and iShortn's start on Pro",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own domain, such as go.yourbrand.com, can keep their exact addresses. Links on rebrand.ly stay with Rebrandly, because Rebrandly owns that domain.",
      "Get a list of your Rebrandly links and their destinations as a CSV file.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then replace Rebrandly's DNS records with the ones iShortn shows.",
      "Upload the file with Upload CSV in the dashboard. On Pro, rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel Rebrandly.",
    ],
    faqs: [
      {
        question: "Is iShortn a good alternative to Rebrandly?",
        answer:
          "If you need more than 10 links a month or more than 100 clicks of detailed stats, yes. iShortn Free gives you 30 links a month with stats on up to 1,000 clicks and scans, and Pro adds 1,000 links a month and 3 custom domains for $8 a month. Rebrandly is the better fit if you want a custom domain without paying, because Rebrandly Free includes one.",
      },
      {
        question: "What does Rebrandly's free plan include?",
        answer:
          "Rebrandly Free includes 10 links and 10 QR codes a month, one custom domain (your own or a .bio domain) plus the rebrand.ly domain, and unlimited clicks with detailed stats on 100 of them a month. Free QR codes carry a Rebrandly watermark. From rebrandly.com/pricing, checked 21 December 2026.",
      },
      {
        question: "How does Rebrandly compare with Short.io?",
        answer:
          "On the free plans, Short.io gives 1,000 links in total, 5 custom domains and 50,000 tracked clicks a month. Rebrandly gives 10 links a month, one custom domain and detailed stats on 100 clicks a month. iShortn Free sits between them: 30 links every month and stats on 1,000 clicks, with custom domains from Pro at $8 a month. Our Short.io comparison is at ishortn.ink/compare/short-io.",
      },
      {
        question: "Can I move my Rebrandly links to iShortn without breaking them?",
        answer:
          "Links on your own domain can keep their exact addresses: upload a CSV of them to iShortn and point the domain's DNS to iShortn. Custom domains are on Pro and Ultra. Links on rebrand.ly can't move, because Rebrandly owns that domain, so the import gives each one a new short link.",
      },
    ],
    relatedGuides: [
      { href: "/blog/rebrandly-alternatives", label: "Rebrandly alternatives compared" },
      { href: "/compare/short-io", label: "Short.io vs iShortn" },
      { href: "/docs/custom-domains", label: "Connect your own domain" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
      { href: "/compare/bl-ink", label: "BL.INK vs iShortn" },
    ],
    guide: {
      slug: "rebrandly-alternatives",
      label: "Weighing other options? Read our guide to Rebrandly alternatives.",
    },
  },
  "short-io": {
    name: "Short.io",
    slug: "short-io",
    category: "URL shortener",
    seoTitle: "Short.io vs iShortn: Pricing and Free Plan Compared (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "White-label link shortener",
    description:
      "Short.io is a solid link shortener focused on custom domains, but iShortn offers a more complete feature set at a better price.",
    metaDescription:
      "Short.io Free gives 1,000 links in total; iShortn Free gives 30 every month. Compare prices, custom domains and click analytics, checked November 2026.",
    freeLinks: "1,000 in total (not per month)",
    freeAnalytics: "50,000 tracked clicks/month",
    customDomains: "5 on free plan",
    qrCodes: "Yes",
    apiAccess: "Yes (1,000 API links)",
    teamFeatures: "From Team ($48/mo); Free, Hobby and Pro have 1 user",
    passwordProtection: "From Pro ($18/mo)",
    pricing:
      "Free, Hobby $5/mo, Pro $18/mo, Team $48/mo, Enterprise $148/mo (about 17% less billed annually)",
    whySwitch: [
      "Short.io Free gives 1,000 links in total, and they don't reset. iShortn Free gives 30 new links every month",
      "Short.io Pro is $18/month and Team is $48/month — iShortn Pro is just $8/month",
      "iShortn Pro ($8/month) includes password protection, and AI-powered phishing detection checks links on every plan",
      "Short.io is the better fit if you need custom domains for free: Short.io Free includes 5, while iShortn's start on Pro",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own domain, such as go.yourbrand.com, can keep their exact addresses. Links on Short.io's shared domains stay with Short.io, because Short.io owns those domains.",
      "Get a list of your Short.io links and their destinations as a CSV file.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then replace Short.io's DNS records with the ones iShortn shows.",
      "Upload the file with Upload CSV in the dashboard. On Pro, rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel Short.io.",
    ],
    faqs: [
      {
        question: "Is iShortn a good alternative to Short.io?",
        answer:
          "If you need fresh links every month and a cheaper paid plan, yes. iShortn Free gives you 30 new links a month with location, device and referrer stats, and Pro is $8 a month for 1,000 links a month and 3 custom domains. Short.io Pro is $18 a month. Short.io is the better fit if you want custom domains without paying: Short.io Free includes 5, and iShortn's custom domains start on Pro.",
      },
      {
        question: "How much does Short.io cost?",
        answer:
          "Short.io lists Free, Hobby at $5 a month, Pro at $18, Team at $48 and Enterprise at $148. Billed annually they cost $50, $180, $480 and $1,480 a year. Prices from short.io/pricing, checked 21 December 2026.",
      },
      {
        question: "Is the Short.io free plan 1,000 links a month?",
        answer:
          "No. Short.io's pricing table lists 1,000 branded links in total on Free, with 50,000 tracked clicks a month and 5 custom domains. iShortn Free resets every month: 30 links and 1,000 tracked clicks and scans, with 7 days of analytics.",
      },
      {
        question: "Can I move my Short.io links to iShortn without breaking them?",
        answer:
          "Links on your own domain can keep their exact addresses: upload a CSV of them to iShortn and point the domain's DNS to iShortn. Custom domains are on Pro and Ultra. Links on Short.io's shared domains can't move, because Short.io owns those domains, so the import gives each one a new short link.",
      },
    ],
    relatedGuides: [
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
      { href: "/docs/custom-domains", label: "Connect your own domain" },
      { href: "/blog/short-io-alternatives", label: "Short.io alternatives compared" },
      { href: "/compare/rebrandly", label: "Rebrandly vs iShortn" },
      { href: "/compare/t-ly", label: "T.LY vs iShortn" },
    ],
    guide: {
      slug: "short-io-alternatives",
      label: "Weighing other options? Read our guide to Short.io alternatives.",
    },
  },
  "t-ly": {
    name: "T.LY",
    slug: "t-ly",
    category: "URL shortener",
    seoTitle: "T.LY vs iShortn: Free Plan, Pricing and Analytics (2026)",
    pricesCheckedOn: "2026-11-27",
    tagline: "URL shortener with paid plans from $55 a year",
    description:
      "T.LY has no free account plan. You can make guest links without an account, but managing links needs a paid plan from $55 a year, and T.LY says account links need an active subscription to stay active. iShortn has a free plan, and its links keep working if you stop paying. Here's how the two compare on price, analytics history, teams and custom domains.",
    metaDescription:
      "T.LY has no free account plan; paid plans start at $55/yr. iShortn Free gives 30 links a month with stats, and Pro is $8/mo with 3 domains. Checked Nov 2026.",
    freeLinks: "No free account plan. Guest links without an account can't be edited later",
    freeAnalytics:
      "No free account plan. Paid plans keep each visit record for 3 days (Hobby) up to 20 days (Business); totals are kept",
    customDomains:
      "1 on Hobby ($55/yr), 2 on Personal ($10/mo), 10 on Basic ($20/mo), up to 100 on Business ($100/mo)",
    qrCodes: "500 a month on Hobby, up to 20,000 a month on Business",
    apiAccess: "Every paid plan",
    teamFeatures: "From Pro ($50/mo): 5 members; 10 on Business ($100/mo)",
    passwordProtection: "Listed on T.LY's comparison pages; plan not stated",
    pricing:
      "Hobby $55/yr, Personal $10/mo ($110/yr), Basic $20/mo ($220/yr), Pro $50/mo ($550/yr), Business $100/mo. 5-day trial, no free plan",
    whySwitch: [
      "iShortn has a free plan: 30 links a month, 5 dynamic QR codes and click stats, with no trial clock. T.LY offers a 5-day trial, then a paid plan from $55 a year to keep using an account",
      "iShortn links and QR codes keep redirecting if a paid plan ends. T.LY's help center says links tied to an account need a valid subscription to stay active, and that links and dashboards may be frozen until billing is reactivated",
      "iShortn keeps detailed click data (country, city, device, referrer) for 30 days on Free and 365 days on Pro. T.LY keeps individual visit records for 3 to 20 days, depending on the plan, and keeps only the totals after that",
      "iShortn Pro is $8 a month ($80 a year) for 1,000 links a month and 3 custom domains. T.LY Personal is $10 a month ($110 a year) for 1,000 links and 2 custom domains",
      "Team workspaces with no member limit come with iShortn Ultra at $15 a month. On T.LY, team members start on Pro at $50 a month (5 members) and Business at $100 a month (10 members)",
      "Send a client a read-only stats link for any iShortn link or QR code, on every plan. They don't need an account",
      "T.LY is the better fit if you need high volume or its integrations. Its paid plans track 25,000 to 500,000 clicks a month (iShortn Pro tracks 10,000), every plan includes the API, Business adds webhooks, and it has browser extensions, mobile apps and ChatGPT and Canva apps. Hobby at $55 a year is also cheaper than iShortn Pro if 500 links a month and 1 custom domain are enough",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own custom domain can keep their exact addresses. Links on t.ly stay with T.LY, because T.LY owns that domain.",
      "Make a list of each link's back-half and destination. T.LY includes API access on every paid plan, so you can pull your links with it, or copy them from the dashboard into a spreadsheet.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then upload the file with Upload CSV. Rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Replace T.LY's DNS record for that domain with the one iShortn shows.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel T.LY.",
    ],
    faqs: [
      {
        question: "Is iShortn a good alternative to T.LY?",
        answer:
          "If you want a free plan, or links that keep working when you stop paying, yes. iShortn Free gives you 30 links a month with click stats and 5 dynamic QR codes. Pro is $8 a month with 3 custom domains and a year of detailed click data. T.LY has no free account plan, and its paid plans start at $55 a year. T.LY is the better fit if you track hundreds of thousands of clicks a month or need webhooks.",
      },
      {
        question: "Does T.LY have a free plan?",
        answer:
          "Not for accounts. T.LY's website and browser extension make free guest links without an account, and T.LY says those links don't expire. You need an account to edit or delete a link later, and T.LY says an account needs a paid subscription once the 5-day trial ends. iShortn Free has no time limit: 30 links a month you can edit, with stats.",
      },
      {
        question: "How much does T.LY cost?",
        answer:
          "T.LY lists Hobby at $55 a year (billed yearly only), Personal at $10 a month, Basic at $20, Pro at $50 and Business at $100. Billed yearly, Personal is $110, Basic $220 and Pro $550. Every plan starts with a 5-day trial. Prices from t.ly/pricing, checked 27 November 2026.",
      },
      {
        question: "What happens to my T.LY links if I stop paying?",
        answer:
          "T.LY's help center says a link tied to a T.LY account needs a valid subscription to stay active. When a trial ends or a subscription lapses, links and dashboards may be frozen until billing is reactivated. On iShortn, links and QR codes keep redirecting after a paid plan ends. They only stop if you set an expiry date or click limit yourself.",
      },
      {
        question: "How does T.LY compare with Bitly?",
        answer:
          "For $10 a month you get more links on T.LY. T.LY Personal is $10 a month for 1,000 links and 2 custom domains. Bitly Core is $10 a month billed annually for 100 links, and Bitly's branded links start on Growth at $29 a month billed annually. Bitly has a free plan (5 links a month, with an ad page before each link opens) and T.LY doesn't. T.LY says its redirects don't show ads. iShortn sits between the two: a free plan with 30 links a month and no ads, and Pro at $8 a month.",
      },
    ],
    relatedGuides: [
      { href: "/blog/best-free-url-shorteners", label: "The best free URL shorteners compared" },
      { href: "/blog/bitly-alternatives", label: "Bitly alternatives: free and cheaper options" },
      { href: "/compare/bitly", label: "Bitly vs iShortn" },
      { href: "/compare/short-io", label: "Short.io vs iShortn" },
      { href: "/docs/analytics", label: "Analytics: what's recorded and how long it's kept" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
    ],
  },
  dub: {
    name: "Dub.co",
    slug: "dub",
    category: "URL shortener",
    seoTitle: "Dub.co vs iShortn: Pricing and Free Plan Compared (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "Open-source link management",
    description:
      "Dub.co is an open-source link management platform popular with developers. See how iShortn compares on features and pricing.",
    metaDescription:
      "Dub Free allows 25 new links a month and Pro starts at $30/month. iShortn Free allows 30, and Pro is $8/month with 3 custom domains. Checked Nov 2026.",
    freeLinks: "25 new links/month",
    freeAnalytics: "Yes (30-day history, 1K events/mo)",
    customDomains: "3 on Free, more on paid plans",
    qrCodes: "Yes",
    apiAccess: "Yes",
    teamFeatures: "From Pro ($30/mo): 3 users; 10 on Business",
    passwordProtection: "From Pro ($30/mo)",
    pricing:
      "Free; Pro $30/mo ($27/mo billed yearly) for 1,000 new links a month; Business $90/mo ($81/mo billed yearly)",
    whySwitch: [
      "Dub Free allows 25 new links a month; iShortn Free allows 30 and includes 5 dynamic QR codes",
      "Dub's paid plans start at $30/month; iShortn Pro is $8/month with 3 custom domains",
      "iShortn Pro keeps a full year of detailed analytics for $8/month",
      "iShortn includes password protection and geo-targeting on the Pro plan",
      "Dub is the better fit if you run an affiliate or partner program (Dub Partners), or want 30 days of analytics and 3 custom domains on a free plan",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own domain, such as go.yourbrand.com, can keep their exact addresses. Links on Dub's shared domains stay with Dub, because Dub owns those domains.",
      "Get a list of your Dub links and their destinations as a CSV file.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then replace Dub's DNS records with the ones iShortn shows.",
      "Upload the file with Upload CSV in the dashboard. On Pro, rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel Dub.",
    ],
    faqs: [
      {
        question: "Is iShortn a cheaper alternative to Dub?",
        answer:
          "Yes, for short links with click analytics. iShortn Pro is $8 a month with 1,000 links a month and 3 custom domains. Dub's paid plans start at Pro, $30 a month or $27 billed yearly. Dub is the better fit if you run an affiliate or partner program, which iShortn doesn't offer.",
      },
      {
        question: "What does Dub's free plan include?",
        answer:
          "Dub Free includes 25 new links a month, 1,000 events, 30 days of analytics and 3 custom domains for 1 user. iShortn Free includes 30 links a month, 1,000 tracked clicks and scans, 7 days of analytics and 5 dynamic QR codes; custom domains start on Pro. Dub figures from dub.co/pricing/links, checked 21 December 2026.",
      },
      {
        question: "What are the best Dub.co alternatives?",
        answer:
          "It depends on what you use Dub for. For branded short links and click analytics at a lower price, look at iShortn, Short.io and Rebrandly. Our guide compares them on free plans and prices: ishortn.ink/blog/dub-alternatives.",
      },
      {
        question: "Are Dub and iShortn both open source?",
        answer:
          "Yes. iShortn's code is MIT-licensed and you can self-host it on Cloudflare Workers with a MySQL database, using the self-hosting guide at ishortn.ink/docs/self-hosting. Dub's code is public too.",
      },
    ],
    relatedGuides: [
      { href: "/blog/dub-alternatives", label: "Dub.co alternatives: free and cheaper options" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
      { href: "/docs/self-hosting", label: "Self-hosting iShortn" },
      { href: "/compare/short-io", label: "Short.io vs iShortn" },
    ],
    guide: {
      slug: "dub-alternatives",
      label: "Looking at more options? Read our guide to Dub.co alternatives.",
    },
  },
  cuttly: {
    name: "Cuttly",
    slug: "cuttly",
    category: "URL shortener",
    seoTitle: "Cuttly vs iShortn: Free Plan, Pricing and Analytics (2026)",
    pricesCheckedOn: "2026-12-21",
    tagline: "Link shortener with a branded domain on the free plan",
    description:
      "Cuttly gives free users 30 links a month, 30 days of click history and one branded domain, but free links can't be edited. See how iShortn compares on price, editing, QR codes and teams.",
    metaDescription:
      "Cuttly Free gives 30 links a month but no link editing; iShortn Free gives 30 you can edit, with stats. Pro is $8/mo vs Cuttly Starter $12. Checked Nov 2026.",
    freeLinks: "30/month",
    freeAnalytics: "Last 30 days (total clicks only, no unique clicks)",
    customDomains: "1 on Free and Starter (automatic HTTPS from Single, $25/mo)",
    qrCodes: "One style on Free (PNG, JPG, WEBP); SVG and styling on paid plans",
    apiAccess: "Yes (Free: 3 calls a minute, up to 30 links a month)",
    teamFeatures: "From Team ($99/mo): 3 teams of 5 members",
    passwordProtection: "From Single ($25/mo)",
    pricing:
      "Free, Starter $12/mo, Single $25/mo, Team $99/mo, Team Enterprise $149/mo (one month free when billed yearly)",
    whySwitch: [
      "You can change where an iShortn link points on every plan, including Free; Cuttly Free can't edit a link's destination, and Starter and Single only allow a new URL on the same domain",
      "iShortn Pro is $8 a month ($80 a year) with 3 custom domains, password protection and scheduled links; Cuttly's password links start on Single at $25 a month",
      "iShortn Free includes 5 dynamic QR codes with colour and style options that never expire; Cuttly Free QR codes come in one style",
      "iShortn counts unique visitors as well as total clicks on every plan; Cuttly Free and Starter count total clicks only",
      "Cuttly is the better fit if you want a branded domain or 30 days of click history without paying: Cuttly Free includes 1 domain and 30 days of history, while iShortn's custom domains start on Pro and Free keeps 7 days in the dashboard",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own branded domain can keep their exact addresses. Links on cutt.ly stay with Cuttly, because Cuttly owns that domain.",
      "Export your links and destinations as a CSV file. Cuttly's CSV export is on Single and higher; on Free or Starter, copy them from the dashboard into a spreadsheet.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then replace Cuttly's DNS records with the ones iShortn shows.",
      "Upload the file with Upload CSV in the dashboard. On Pro, rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, you can cancel Cuttly.",
    ],
    faqs: [
      {
        question: "Is iShortn a good alternative to Cuttly?",
        answer:
          "If you want to edit your links and pay less for a paid plan, yes. Both free plans give 30 links a month with click stats. iShortn lets you change where a link points on Free and Pro is $8 a month with 3 custom domains; Cuttly Free can't edit destinations and Starter is $12 a month. Cuttly is the better fit if you need a branded domain without paying.",
      },
      {
        question: "How much does Cuttly cost?",
        answer:
          "Cuttly lists Free, Starter at $12 a month, Single at $25, Team at $99 and Team Enterprise at $149. Billed yearly they cost $132, $275, $1,089 and $1,639, which works out to one month free. Prices from cutt.ly/pricing, checked 21 December 2026.",
      },
      {
        question: "Can you edit a Cuttly link on the free plan?",
        answer:
          "No. Cuttly's plan table lists editing the destination URL as not included on Free. Starter and Single can change it to another URL on the same domain, and Team plans can change it to any URL. iShortn lets you change where a link points on every plan.",
      },
      {
        question: "Does Cuttly show ads or expire links?",
        answer:
          "No to both. Cuttly's help center says it doesn't show ads before the redirect and that its short links don't expire. iShortn doesn't show ads either, and links stay live unless you set an expiry date or click limit yourself.",
      },
    ],
    relatedGuides: [
      { href: "/blog/best-free-url-shorteners", label: "The best free URL shorteners compared" },
      { href: "/compare/bitly", label: "Bitly vs iShortn" },
      { href: "/compare/tinyurl", label: "TinyURL vs iShortn" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
    ],
  },
  "bl-ink": {
    name: "BL.INK",
    slug: "bl-ink",
    category: "URL shortener",
    seoTitle: "BL.INK vs iShortn: Pricing and Plans Compared (2026)",
    pricesCheckedOn: "2026-12-03",
    tagline: "Enterprise link management, now part of Loftware",
    description:
      "Loftware acquired BL.INK in April 2025. BL.INK's website, pricing page and trial sign-up now redirect to Loftware's Connected Packaging product, so there's no public price list or self-serve sign-up. BL.INK's help center still describes plans from $48 a month, last updated in January 2025. iShortn has a free plan and Pro at $8 a month that you can start today. Here's what we could verify, and how to move BL.INK links.",
    metaDescription:
      "BL.INK's pricing page now redirects to Loftware; its help center lists plans from $48/mo (Jan 2025). iShortn: free plan, Pro $8/mo, 3 domains. Checked Dec 2026.",
    freeLinks: "No free plan. The 21-day trial sign-up now redirects to Loftware",
    freeAnalytics: "No free plan. Click data is kept for the life of each link (help center)",
    customDomains:
      "No public pricing page. Help center (Jan 2025): 1 on Expert+ ($48/mo) and SMB ($99/mo), 5 on Team ($299/mo), 10+ on Business ($599/mo)",
    qrCodes: "No public plan limits",
    apiAccess: "Every plan (help center, Jan 2025)",
    teamFeatures:
      "Help center (Jan 2025): 1 user on Expert+, 5 on SMB ($99/mo), 10 on Team ($299/mo), 25 on Business ($599/mo)",
    passwordProtection: "Not listed in BL.INK's plan overview",
    pricing:
      "No public pricing page (bl.ink/pricing redirects to Loftware). Help center, last updated Jan 2025: Expert+ $48/mo, SMB $99/mo, Team $299/mo, Business $599/mo, Enterprise custom",
    whySwitch: [
      "You can sign up for iShortn and start on the free plan or pay by card today. BL.INK's pricing page and trial sign-up now redirect to Loftware's Connected Packaging product page, which has no self-serve plans",
      "iShortn Pro is $8 a month ($80 a year) with 3 custom domains. The lowest plan in BL.INK's help center, Expert+, is $48 a month with 1 custom domain",
      "Team workspaces with no member limit come with iShortn Ultra at $15 a month. BL.INK's help center lists 5 users on SMB at $99 a month and 10 on Team at $299 a month",
      "Send a client a read-only stats link for any iShortn link or QR code, on every plan. They don't need an account. BL.INK's help center says its stats need a login, and a read-only user sees every link on the domain",
      "iShortn Free includes 5 dynamic QR codes and 30 links a month with click stats, and they keep redirecting if a paid plan ends",
      "BL.INK is the better fit if your company buys connected packaging or GS1 barcodes from Loftware, or needs click data kept for the life of every link. iShortn keeps detailed click data for 365 days on Pro and keeps it on Ultra, and daily totals on every plan",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Check where your links live. Links on your own branded domain can keep their exact addresses. Links on BL.INK's shared domains stay with BL.INK.",
      "Sign in at app.bl.ink, which still works for existing accounts, and open Links, then Export. Choose Export All Links in Import Format to download a CSV. Exporting every user's links needs an account or domain admin.",
      "Rename the columns iShortn reads: url for the destination, alias for the back-half and domain for your branded domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then upload the file with Upload CSV. Rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Replace BL.INK's DNS records for that domain with the ones iShortn shows.",
      "Open a few old links in a private window and scan a printed QR code. When they all redirect, close the BL.INK account. BL.INK's help center says deleting an account removes all links and data, so keep your export.",
    ],
    faqs: [
      {
        question: "What happened to BL.INK?",
        answer:
          "Loftware, which makes product labeling software, acquired BL.INK in April 2025. Since then, bl.ink, its pricing page and its trial sign-up redirect to Loftware's Connected Packaging product page. Existing customers can still sign in at app.bl.ink. Checked 3 December 2026.",
      },
      {
        question: "How much does BL.INK cost?",
        answer:
          "BL.INK no longer publishes a pricing page; bl.ink/pricing redirects to Loftware. Its help center, last updated in January 2025, lists Expert+ at $48 a month (1 domain, 1 user), SMB at $99 (5 users), Team at $299 (5 domains, 10 users), Business at $599 (25 users) and custom Enterprise pricing. Contact Loftware for current prices. iShortn Pro is $8 a month and Ultra is $15.",
      },
      {
        question: "Is iShortn a good alternative to BL.INK?",
        answer:
          "For small businesses, freelancers and agencies that want to sign up and pay by card, yes. iShortn has a free plan, Pro at $8 a month with 3 custom domains, and Ultra at $15 a month with team workspaces and no member limit. BL.INK is the better fit for large brands buying connected packaging and GS1 barcodes through Loftware.",
      },
      {
        question: "Can I move my BL.INK links to iShortn without breaking them?",
        answer:
          "Links on your own branded domain can keep their exact addresses. Export them from BL.INK in import format, add the domain in iShortn on Pro, upload the CSV and point the domain's DNS to iShortn. Printed QR codes that open your domain keep working. Links on BL.INK's own short domains can't move, so the import creates a new short link for each one.",
      },
    ],
    relatedGuides: [
      { href: "/compare/rebrandly", label: "Rebrandly vs iShortn" },
      { href: "/compare/bitly", label: "Bitly vs iShortn" },
      { href: "/blog/bitly-alternatives", label: "Bitly alternatives: free and cheaper options" },
      { href: "/docs/teams", label: "Team workspaces: roles and permissions" },
      { href: "/docs/bulk-import", label: "CSV bulk import: file format and limits" },
    ],
  },
  linktree: {
    name: "Linktree",
    slug: "linktree",
    category: "link in bio",
    seoTitle: "Linktree vs iShortn: Custom Domain, Analytics and Price",
    pricesCheckedOn: "2026-12-21",
    tagline: "The default link-in-bio — but you pay to see what's working",
    description:
      "Linktree is the most recognized link-in-bio tool, with a generous free page and a huge template library. The catch: the analytics that show which links convert sit behind paid plans. See how iShortn compares.",
    metaDescription:
      "Linktree has no custom domains on any plan, and per-link stats start on Starter. iShortn bio pages track every link on Free, and Pro adds your own domain.",
    freeLinks: "Unlimited links on the bio page",
    freeAnalytics:
      "Last 28 days; per-link insights, with each link's locations, devices and traffic sources, from Starter",
    customDomains: "Not available on any plan",
    qrCodes: "Yes, all plans",
    apiAccess: "No self-serve public API (developer access by application)",
    teamFeatures: "Separate team plans with roles and permissions",
    passwordProtection: "Password and code lock on Pro and Premium",
    pricing:
      "Free, Starter $9/mo ($7/mo billed annually), Pro $17/mo ($14/mo billed annually), Premium $35/mo ($30/mo billed annually)",
    whySwitch: [
      "Moving takes one step: paste your linktr.ee address when you create an iShortn bio page, and your title, photo, social icons and links come across in order",
      "Every link on an iShortn bio page is a tracked short link with click, geo, device and referrer data, on every plan including Free",
      "iShortn shows clicks for each bio link on the free plan; Linktree's individual link insights start on Starter ($9/mo, or $7/mo billed annually)",
      "iShortn Pro ($8/mo) keeps a year of detailed click data and daily click totals for good; on Linktree a year of history needs Pro ($17/mo, or $14/mo billed annually) and all-time history needs Premium",
      "iShortn is link-in-bio plus a full URL shortener, QR codes, and analytics in one tool — not a bio page with analytics sold separately",
      "Linktree doesn't support custom domains on any plan — iShortn Pro ($8/mo) serves your bio page and short links on your own domain",
      "iShortn Pro ($8/mo) includes password-protected links; Linktree's password and code lock needs its Pro plan ($17/mo, or $14/mo billed annually)",
      "iShortn Pro includes a REST API for links and analytics; Linktree's API is open only through a developer program you register for",
    ],
    migrationSteps: [
      "Create a free iShortn account, open Bio Pages and click New page.",
      "Paste your Linktree address, such as linktr.ee/yourname, into Import from Linktree and click Import. Your title, bio, profile photo, social icons and links come across in the same order.",
      "Check the list, pick a handle and click Create page. A free page takes the first 3 links and Pro takes all of them. Headers, embeds, shop items and locked links are skipped, so add those by hand if you need them.",
      "Publish the page and replace the linktr.ee address in your Instagram, TikTok and YouTube bios.",
      "Keep your Linktree live for a while and edit it down to one link to your new page, because old posts and printed QR codes still point at it.",
    ],
    faqs: [
      {
        question: "Can I use my own domain with Linktree?",
        answer:
          "No. Linktree's help center says it doesn't support custom domains: every page uses linktr.ee/yourname, and it doesn't provide domain forwarding. iShortn Pro ($8 a month) puts your bio page and your short links on your own domain, with up to 3 domains.",
      },
      {
        question: "Can I import my Linktree into iShortn?",
        answer:
          "Yes. When you create a bio page, paste your public Linktree address (linktr.ee/yourname) and iShortn copies your title, bio, profile photo, social icons and links in one step. Every imported link becomes a tracked short link. A free page takes the first 3 links and Pro takes all of them. Headers, embeds, shop items and locked links aren't copied, and your Linktree page isn't changed.",
      },
      {
        question: "Does Linktree's free plan show clicks on each link?",
        answer:
          "Linktree Free shows 28 days of page analytics. Individual link insights, with each link's locations, devices and traffic sources, start on Starter. On iShortn every bio link is a tracked short link, so the free plan shows clicks per link with country, device and referrer, for the last 7 days.",
      },
      {
        question: "What does iShortn's free bio page include?",
        answer:
          "One bio page with up to 3 link blocks, each one a tracked short link, on the free plan. Pro gives you 3 bio pages on your own domain without iShortn branding, and Ultra makes bio pages unlimited.",
      },
      {
        question: "When is Linktree the better choice?",
        answer:
          "If you want many links on one page for free, a large template library, or to sell digital products and bookings from your bio page, Linktree does more there. iShortn is the better fit when you want your own domain, per-link stats on the free plan, and short links and QR codes in the same tool.",
      },
    ],
    relatedGuides: [
      { href: "/blog/linktree-custom-domain", label: "Linktree and custom domains: what works" },
      { href: "/blog/linktree-alternatives", label: "Linktree alternatives compared" },
      { href: "/docs/bio-pages", label: "How iShortn bio pages work" },
      { href: "/compare/beacons", label: "Beacons vs iShortn" },
    ],
    guide: {
      slug: "linktree-custom-domain",
      label:
        "Want your bio page on your own domain? Read our guide to Linktree and custom domains.",
    },
  },
  beacons: {
    name: "Beacons",
    slug: "beacons",
    category: "link in bio",
    pricesCheckedOn: "2026-12-21",
    tagline: "A creator-commerce platform first, a link-in-bio second",
    description:
      "Beacons bundles a link-in-bio with stores, email, and AI tools for creators who sell. That breadth is powerful, but it comes with transaction fees and a busier product if you just want a fast, tracked bio page. See how iShortn compares.",
    freeLinks: "Unlimited links on the bio page",
    freeAnalytics: "Real-time, but built around the storefront",
    customDomains: "From Creator ($10/mo), which lists a free custom domain",
    qrCodes: "Yes",
    apiAccess: "Not listed on Beacons' pricing page",
    teamFeatures: "Separate pricing for managers",
    passwordProtection: "Not listed on Beacons' pricing page",
    pricing:
      "Free (9% seller fee), Creator $10/mo ($8.33/mo billed annually, 9% seller fee), Creator Plus $30/mo, Creator Max $100/mo",
    whySwitch: [
      "Beacons charges up to a 9% transaction fee to monetize — iShortn is a flat subscription (Free $0, Pro $8/mo, Ultra $15/mo) with no per-sale cut",
      "Every iShortn bio link is a tracked short link with click, geo, device, and referrer data on all plans — see where your audience comes from, not just store conversions",
      "If you just want a fast, tracked bio page plus short links and QR codes, iShortn does it in one focused tool instead of a sprawling commerce suite",
      "iShortn Pro ($8/mo) includes 3 custom domains; Beacons' custom domain starts on its Creator plan ($10/mo)",
      "iShortn Pro includes a REST API for links and analytics; Beacons' pricing page lists no public API",
    ],
  },
  carrd: {
    name: "Carrd",
    slug: "carrd",
    category: "link in bio",
    pricesCheckedOn: "2026-12-21",
    tagline: "A great one-page site builder — not a link-in-bio analytics tool",
    description:
      "Carrd is a beloved, low-cost way to build simple one-page sites, and at $9 to $49/year it's hard to beat on price. But it's a site builder, not a link tool: there are no short links, and analytics and QR codes need a paid plan. See how iShortn compares.",
    freeLinks: "Up to 3 one-page sites (carrd.co subdomain + badge)",
    freeAnalytics:
      "None on Free; Google Analytics or Carrd's own analytics from Pro Standard ($19/yr)",
    customDomains: "From $19/yr (Pro Standard)",
    qrCodes: "From Pro Lite ($9/yr)",
    apiAccess: "Not listed on Carrd's plans",
    teamFeatures: "Site sharing on Pro plans",
    passwordProtection: "Pro Plus ($49/yr) only",
    pricing: "Free, Pro Lite $9/yr, Pro Standard $19/yr, Pro Plus $49/yr",
    whySwitch: [
      "iShortn gives every bio link click, geo, device and referrer analytics on every plan; Carrd has no analytics on Free, and its analytics start at Pro Standard ($19/yr)",
      "iShortn is a bio page plus a real URL shortener and QR codes in one tool; Carrd is a site builder with no short links or per-link tracking, and QR codes start on a paid plan",
      "iShortn's free plan includes a bio page, 30 tracked short links/month, and 5 dynamic QR codes",
      "iShortn Pro ($8/mo) adds password-protected links and removes branding; Carrd only unlocks password protection on its $49/yr Pro Plus plan",
      "iShortn Pro includes a REST API for links and analytics; Carrd's plans list no API",
    ],
  },
  hovercode: {
    name: "Hovercode",
    slug: "hovercode",
    category: "QR code generator",
    seoTitle: "Hovercode Pricing 2026: Free vs Pro, Compared to iShortn",
    pricesCheckedOn: "2026-12-21",
    tagline: "QR code generator with dynamic codes on the free plan",
    description:
      "Hovercode Free gives you 3 dynamic QR codes with total and unique scan counts. iShortn Free gives you 5, with the country, city, device and referrer behind each scan. Here's how the two compare on price, analytics, custom domains and what happens to printed codes if you stop paying.",
    metaDescription:
      "Hovercode pricing: Free has 3 dynamic QR codes, Pro is $12/mo for 100 in total, Business $39/mo. What each plan includes and how iShortn's $8 Pro compares.",
    freeLinks: "3 in total (they don't expire), plus 3 short links in total",
    freeAnalytics:
      "Free: total and unique scans, 3 months of history. Device and location per scan from Pro ($12/mo)",
    customDomains: "1 on Pro ($12/mo), 10 on Business ($39/mo)",
    qrCodes:
      "Logo, PDF, form builder and GS1 Digital Link codes on Free; bulk generator from Business ($39/mo)",
    apiAccess: "From Business ($39/mo)",
    teamFeatures: "From Business ($39/mo): up to 10 members; SSO on Scale ($249/mo)",
    passwordProtection: "Not listed on Hovercode's pricing page",
    pricing:
      'Free, then Pro $12/mo, Business $39/mo, Business Plus $99/mo and Scale $249/mo. Paying yearly gives 12 months for the price of 10. Limits marked "in total" don\'t reset each month.',
    pricingTitle: "Hovercode pricing, plan by plan",
    pricingPlans: [
      {
        name: "Free",
        price: "$0",
        includes:
          "3 dynamic QR codes in total that don't expire, 3 short links, 1 multi-link page, your logo on codes, total and unique scan counts with 3 months of history.",
      },
      {
        name: "Pro",
        price: "$12/mo or $120/yr",
        includes:
          "100 dynamic QR codes and 100 short links in total, 5 multi-link pages, 1 custom domain, 12 months of analytics with the time, device and estimated location of each scan.",
      },
      {
        name: "Business",
        price: "$39/mo or $390/yr",
        includes:
          "600 dynamic QR codes and 600 short links a month, 10 custom domains, up to 10 team members, API, bulk QR generator, CSV exports.",
      },
      {
        name: "Business Plus",
        price: "$99/mo or $990/yr",
        includes:
          "2,000 dynamic QR codes and 2,000 short links a month, 50 custom domains, up to 25 team members, up to 10 workspaces, webhooks.",
      },
      {
        name: "Scale",
        price: "$249/mo or $2,490/yr",
        includes:
          "5,000 dynamic QR codes a month, SSO, audit log, pay by invoice, unlimited team members.",
      },
    ],
    whySwitch: [
      "iShortn Free includes 5 dynamic QR codes to Hovercode's 3, and none of them expire",
      "iShortn Free shows the country, city, device, browser and referrer of each scan for up to 1,000 scans and clicks a month; Hovercode Free shows total and unique scan counts, and per-scan device and location start on its paid plans",
      "iShortn Pro is $8 a month ($80 a year) with unlimited dynamic QR codes and 3 custom domains; Hovercode Pro is $12 a month for 100 dynamic QR codes in total and 1 custom domain",
      "If a paid plan ends, every iShortn QR code keeps redirecting, including codes on your own domain. On Hovercode, codes beyond your first 3 become inactive when you cancel, and codes on your custom domain stop working, until you subscribe again",
      "Team workspaces with no member limit come with iShortn Ultra at $15 a month; Hovercode's team features start on Business at $39 a month for up to 10 members",
      "Hovercode is the better fit if you need QR codes for PDFs, forms or GS1 Digital Link product packaging, a bulk QR generator, or 3 months of scan history without paying. iShortn's dashboard keeps 7 days of history on Free",
    ],
    linksStayYours: true,
    migrationSteps: [
      "Leave printed codes where they are if they use Hovercode's own domains. They encode a Hovercode redirect link, so they keep pointing wherever you set them on Hovercode. Your first 3 stay active even on Hovercode's free plan.",
      "For codes on your own custom domain, list each code's back-half and destination. Hovercode's CSV export is on Business and higher; on Free or Pro, copy them from the dashboard into a spreadsheet.",
      "Name the columns iShortn reads: url for the destination, alias for the back-half and domain for your own domain. Other columns are ignored.",
      "On Pro, add the same domain in iShortn under Domains, then upload the file with Upload CSV. Rows on your custom domain use a one-time 5,000-link import allowance instead of the monthly limit.",
      "Replace Hovercode's DNS record for that domain with the one iShortn shows.",
      "Scan a few printed codes with your phone camera. When they all reach the right page, you can cancel Hovercode.",
    ],
    faqs: [
      {
        question: "Is iShortn a good alternative to Hovercode?",
        answer:
          "If you want more free dynamic QR codes and to see where scans come from without paying, yes. iShortn Free includes 5 dynamic QR codes with country, city, device and referrer data; Hovercode Free includes 3 with total and unique scan counts. iShortn Pro is $8 a month with unlimited QR codes and 3 custom domains, against $12 for Hovercode Pro. Hovercode is the better fit for PDF, form and GS1 Digital Link codes or bulk QR generation.",
      },
      {
        question: "How much does Hovercode cost?",
        answer:
          "Hovercode has a free plan, then Pro at $12 a month, Business at $39, Business Plus at $99 and Scale at $249. Billed yearly they cost $120, $390, $990 and $2,490, which is 12 months for the price of 10. Prices from hovercode.com/pricing in US dollars, checked 21 December 2026.",
      },
      {
        question: "What do you get with Hovercode Pro?",
        answer:
          'Hovercode Pro is $12 a month or $120 a year. It includes 100 dynamic QR codes and 100 short links in total, which don\'t reset each month, plus 5 multi-link pages, 1 custom domain and 12 months of analytics with the device and estimated location of each scan. Paid plans also remove the "Powered by Hovercode" branding. iShortn Pro is $8 a month or $80 a year, with no cap on QR codes, 1,000 new links a month, 3 custom domains and a year of detailed analytics.',
      },
      {
        question: "Is Hovercode free?",
        answer:
          "Yes, Hovercode has a free plan with no time limit. It includes 3 dynamic QR codes in total, which never expire, with unlimited scans and total and unique scan counts for 3 months. Static codes are unlimited on every plan. iShortn Free includes 5 dynamic QR codes and records the country, city, device and referrer of each scan, for up to 1,000 scans and clicks a month.",
      },
      {
        question: "Do Hovercode QR codes expire?",
        answer:
          "Your first 3 Hovercode dynamic QR codes never expire, even on the free plan. Hovercode says codes beyond those 3 become inactive if you cancel a paid plan, and come back if you subscribe again. Codes on your custom domain stop working after you cancel. iShortn QR codes keep redirecting on every plan, including after a paid plan ends, unless you set an expiry date or scan limit yourself.",
      },
      {
        question: "Can I see where my QR code scans come from on Hovercode's free plan?",
        answer:
          "No. Hovercode's free plan has basic analytics: total scans and unique scans for each code. The device and estimated location of each scan are on its paid plans. iShortn Free records the country, city, device, browser and referrer of each scan, for up to 1,000 scans and clicks a month, and shows the last 7 days in the dashboard.",
      },
    ],
    relatedGuides: [
      { href: "/qr-code-generator", label: "Free QR code generator (PNG and SVG, no sign-up)" },
      { href: "/blog/how-to-track-qr-code-scans", label: "How to track QR code scans" },
      {
        href: "/blog/qr-code-stopped-working",
        label: "QR code stopped working or expired? How to fix it",
      },
      { href: "/blog/best-free-url-shorteners", label: "The best free URL shorteners compared" },
      { href: "/blog/bitly-alternatives", label: "Bitly alternatives: free and cheaper options" },
      { href: "/compare/bitly", label: "Bitly vs iShortn" },
      { href: "/compare/cuttly", label: "Cuttly vs iShortn" },
    ],
  },
} as const;

export type Competitor = (typeof competitors)[keyof typeof competitors];

export function getCompetitor(slug: string): Competitor | undefined {
  return Object.values(competitors).find((c) => c.slug === slug);
}

export const comparisonTitle = (competitor: Competitor) =>
  "seoTitle" in competitor
    ? competitor.seoTitle
    : `${competitor.name} vs iShortn: ${competitor.category} comparison`;
