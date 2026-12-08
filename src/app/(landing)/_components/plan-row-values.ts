import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

// Cell formatters shared by the Free / Pro / Ultra tables on the tool pages.
export const count = (value: number | undefined) =>
  value === undefined ? "Unlimited" : value.toLocaleString("en-US");
export const price = (plan: keyof typeof PLAN_PRICES_USD) =>
  plan === "free" ? "$0" : `$${formatUsd(PLAN_PRICES_USD[plan])} a month`;
export const dateRange = (days: number | undefined) =>
  days === undefined ? "All ranges" : `Last ${days} days`;
export const optionalCount = (value: number | undefined, none: string) =>
  value === 0 ? none : count(value);
