import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { formatUsd } from "@/lib/billing/pricing";
import { PLAN_PRICES_USD } from "@/lib/constants/plan-pricing";

// The plan numbers quoted at the top of the homepage and in its meta description. Taken from the
// billing constants so the copy can't drift from what the plans enforce.
export type HomePlanFacts = {
  linksLimit: number;
  eventsLimit: number;
  qrCodeLimit: number;
  proPrice: number;
};

export const homePlanFacts: HomePlanFacts = {
  linksLimit: PLAN_CAPS.free.linksLimit ?? 0,
  eventsLimit: PLAN_CAPS.free.eventsLimit ?? 0,
  qrCodeLimit: FREE_QR_CODE_LIMIT,
  proPrice: PLAN_PRICES_USD.pro,
};

export const formatPlanFacts = (facts: HomePlanFacts) => ({
  links: facts.linksLimit.toLocaleString("en-US"),
  events: facts.eventsLimit.toLocaleString("en-US"),
  qrCodes: facts.qrCodeLimit.toLocaleString("en-US"),
  proPrice: `$${formatUsd(facts.proPrice)}`,
});

export const homeDescription = (facts: HomePlanFacts = homePlanFacts) => {
  const f = formatPlanFacts(facts);
  return `Free URL shortener: ${f.links} links and ${f.events} tracked clicks a month, ${f.qrCodes} dynamic QR codes that never expire, no card. Pro is ${f.proPrice}/month with your own domain.`;
};
