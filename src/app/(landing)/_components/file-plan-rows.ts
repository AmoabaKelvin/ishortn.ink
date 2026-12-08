import { PLAN_CAPS } from "@/lib/billing/plans";

import { count, dateRange, optionalCount, price } from "./plan-row-values";

const { free, pro, ultra } = PLAN_CAPS;

/** Free / Pro / Ultra rows for the plan table on the Google file link shortener pages. */
export const filePlanRows: { label: string; values: [string, string, string] }[] = [
  { label: "Price", values: [price("free"), price("pro"), price("ultra")] },
  {
    label: "New short links per month",
    values: [count(free.linksLimit), count(pro.linksLimit), count(ultra.linksLimit)],
  },
  {
    label: "Tracked clicks per month",
    values: [count(free.eventsLimit), count(pro.eventsLimit), count(ultra.eventsLimit)],
  },
  {
    label: "Date range in the dashboard",
    values: [
      dateRange(free.analyticsRangeLimitDays),
      dateRange(pro.analyticsRangeLimitDays),
      dateRange(ultra.analyticsRangeLimitDays),
    ],
  },
  {
    label: "QR codes",
    values: [count(free.qrCodeLimit), count(pro.qrCodeLimit), count(ultra.qrCodeLimit)],
  },
  // Passwords and broken-destination alerts are Pro and Ultra (content/docs/short-links.mdx).
  { label: "Password on a link", values: ["No", "Yes", "Yes"] },
  { label: "Email when a link's destination stops loading", values: ["No", "Yes", "Yes"] },
  {
    label: "Custom domains",
    values: [
      optionalCount(free.domainLimit, "None"),
      optionalCount(pro.domainLimit, "None"),
      optionalCount(ultra.domainLimit, "None"),
    ],
  },
];
