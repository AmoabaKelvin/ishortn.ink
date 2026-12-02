import { PLAN_CAPS } from "@/lib/billing/plans";

const window = `last ${PLAN_CAPS.free.analyticsRangeLimitDays} days`;

/**
 * The Free analytics upgrade sentence, split around the inline "Upgrade to Pro" link. With clicks
 * older than the Free window it names how many; otherwise it keeps the generic line.
 */
export const limitedAnalyticsCopy = (hiddenClicks: number) => {
  if (hiddenClicks <= 0) {
    return { lead: `Viewing limited analytics (${window}).`, tail: "for full data." };
  }
  // A fixed locale so the server render and hydration format the count the same way.
  const count = hiddenClicks.toLocaleString("en-US");
  return hiddenClicks === 1
    ? { lead: `${count} older click is hidden on Free (${window} shown).`, tail: "to see it." }
    : {
        lead: `${count} older clicks are hidden on Free (${window} shown).`,
        tail: "to see all of them.",
      };
};

/**
 * The notice shown when a Free account picks a locked analytics range. The hidden-click sentence
 * is left out when the count is unknown or 0.
 */
export const lockedRangeCopy = (hiddenClicks: number | null | undefined, price: string) => {
  const parts = [`Free shows the ${window}.`];
  if (hiddenClicks && hiddenClicks > 0) {
    const count = hiddenClicks.toLocaleString("en-US");
    parts.push(
      hiddenClicks === 1
        ? `${count} older click on this link is hidden.`
        : `${count} older clicks on this link are hidden.`,
    );
  }
  parts.push(`Pro keeps a year of detailed analytics for ${price}.`);
  return parts.join(" ");
};
