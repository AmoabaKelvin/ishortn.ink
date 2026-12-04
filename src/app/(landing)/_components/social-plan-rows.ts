import { PLAN_CAPS } from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");
const price = (plan: keyof typeof PLAN_PRICES_USD) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;
const dateRange = (days: number | undefined) =>
  days === undefined ? "All ranges" : `Last ${days} days`;
const optionalCount = (value: number | undefined, none: string) =>
  value === 0 ? none : count(value);

const { free, pro, ultra } = PLAN_CAPS;

/** Free / Pro / Ultra rows for the plan table on the social link shortener pages. */
export const socialPlanRows: { label: string; values: [string, string, string] }[] = [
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
    label: "Bio pages",
    values: [count(free.bioPageLimit), count(pro.bioPageLimit), count(ultra.bioPageLimit)],
  },
  {
    label: "Link blocks per bio page",
    values: [
      count(free.bioLinkBlocksPerPageLimit),
      count(pro.bioLinkBlocksPerPageLimit),
      count(ultra.bioLinkBlocksPerPageLimit),
    ],
  },
  {
    label: "Custom domains",
    values: [
      optionalCount(free.domainLimit, "None"),
      optionalCount(pro.domainLimit, "None"),
      optionalCount(ultra.domainLimit, "None"),
    ],
  },
  // Custom social previews are Pro and up (updateLink in link.service.ts).
  { label: "Custom preview card in DMs and chats", values: ["No", "Yes", "Yes"] },
];
