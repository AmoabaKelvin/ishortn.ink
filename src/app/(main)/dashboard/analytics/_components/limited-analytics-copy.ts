import { PLAN_CAPS } from "@/lib/billing/plans";

const window = `last ${PLAN_CAPS.free.analyticsRangeLimitDays} days`;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A span of UTC days ("YYYY-MM-DD") as short as it reads clearly: "24 Nov", "1–24 Nov",
 * "28 Oct – 24 Nov", with years once it crosses one or isn't the current year. Formatted by hand
 * so the server render and hydration agree whatever the locale or time zone.
 */
export const formatDaySpan = ({ from, to }: { from: string; to: string }, now = new Date()) => {
  const parse = (day: string) => {
    const [year = "", month = "", date = ""] = day.split("-");
    return { year: Number(year), month: MONTHS[Number(month) - 1] ?? "", date: Number(date) };
  };
  const start = parse(from);
  const end = parse(to);
  const withYear = start.year !== end.year || end.year !== now.getUTCFullYear();
  const label = (day: typeof start) =>
    withYear ? `${day.date} ${day.month} ${day.year}` : `${day.date} ${day.month}`;
  if (from === to) return label(end);
  if (start.year === end.year && start.month === end.month) return `${start.date}–${label(end)}`;
  return `${label(start)} – ${label(end)}`;
};

/**
 * The Free analytics upgrade sentence, split around the inline "Upgrade to Pro" link. With clicks
 * older than the Free window it names how many, and when they're known the days they fall on;
 * otherwise it keeps the generic line.
 */
export const limitedAnalyticsCopy = (
  hiddenClicks: number,
  span?: { from: string; to: string } | null,
) => {
  if (hiddenClicks <= 0) {
    return { lead: `Viewing limited analytics (${window}).`, tail: "for full data." };
  }
  // A fixed locale so the server render and hydration format the count the same way.
  const count = hiddenClicks.toLocaleString("en-US");
  if (span) {
    const days = formatDaySpan(span);
    return hiddenClicks === 1
      ? { lead: `1 click from ${days} is hidden on Free (${window} shown).`, tail: "to see it." }
      : {
          lead: `${count} clicks from ${days} are hidden on Free (${window} shown).`,
          tail: "to see all of them.",
        };
  }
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

const HELD_SUBJECT = {
  link: { one: "click on this link", many: "clicks on this link" },
  account: { one: "click on your links", many: "clicks on your links" },
  bio: { one: "view of this page", many: "views of this page" },
};

/**
 * The Free-plan sentence about visits held past the monthly quota (stored, shown on upgrade),
 * split around the inline "Upgrade to Pro" link. `since` is when the first held visit happened.
 */
export const heldClicksCopy = (
  count: number,
  since: Date,
  scope: keyof typeof HELD_SUBJECT,
  now = new Date(),
) => {
  const day = since.toISOString().slice(0, 10);
  const date = formatDaySpan({ from: day, to: day }, now);
  const subject = HELD_SUBJECT[scope];
  return count === 1
    ? { lead: `1 more ${subject.one} since ${date} is hidden on Free.`, tail: "to see it." }
    : {
        lead: `${count.toLocaleString("en-US")} more ${subject.many} since ${date} are hidden on Free.`,
        tail: "to see them.",
      };
};
