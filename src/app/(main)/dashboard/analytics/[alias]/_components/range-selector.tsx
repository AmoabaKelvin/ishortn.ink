"use client";

import {
  IconCalendar,
  IconCalendarDot,
  IconCalendarEvent,
  IconCalendarMonth,
  IconCalendarRepeat,
  IconCalendarStats,
  IconCalendarWeek,
  IconClock,
  IconInfinity,
  IconLock,
  IconX,
} from "@tabler/icons-react";
import { format, parseISO, subMonths } from "date-fns";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ComparePlansLink, UpgradeCta } from "@/components/upgrade-cta";
import { useTrackUpgradeShown } from "@/lib/analytics/upgrade-prompt";
import { FREE_ANALYTICS_RANGES } from "@/lib/core/analytics";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import { useRecordPlanLimitView } from "@/lib/hooks/use-record-plan-limit-view";
import { cn } from "@/lib/utils";

import { useLimitPromptOffer } from "../../../_components/upgrade-offer";
import { lockedRangeCopy } from "../../_components/limited-analytics-copy";

import type { CustomRange } from "@/lib/core/analytics";
import type { DateRange } from "react-day-picker";

const rangeOptions = [
  { value: "24h", label: "Last 24 hours", icon: IconClock },
  { value: "7d", label: "Last 7 days", icon: IconCalendarWeek },
  { value: "30d", label: "Last 30 days", icon: IconCalendarMonth },
  { value: "90d", label: "Last 90 days", icon: IconCalendarEvent },
  { value: "this_month", label: "This month", icon: IconCalendar },
  { value: "last_month", label: "Last month", icon: IconCalendarRepeat },
  { value: "this_year", label: "This year", icon: IconCalendarDot },
  { value: "all", label: "All time", icon: IconInfinity },
  { value: "custom", label: "Custom range", icon: IconCalendarStats },
];

const toDay = (date: Date) => format(date, "yyyy-MM-dd");

// The year is shown only when the range leaves the current year.
const formatCustomRange = ({ from, to }: CustomRange) => {
  const year = String(new Date().getFullYear());
  const pattern = from.startsWith(year) && to.startsWith(year) ? "MMM d" : "MMM d, yyyy";
  const start = format(parseISO(from), pattern);
  return from === to ? start : `${start} – ${format(parseISO(to), pattern)}`;
};

type RangeSelectorProps = {
  isProPlan: boolean;
  value: string;
  /** The days of the current custom range, when `value` is "custom". */
  custom?: CustomRange | null;
  onRangeChange: (range: string, custom?: CustomRange) => void;
  /** Clicks on this link older than the Free window, named in the locked-range notice. */
  hiddenClicks?: number | null;
};

const LOCKED_RANGE_SOURCE = "analytics_range";

const lockedRangeTracking = (hiddenClicks: number | null | undefined, priceShown: string) => ({
  price_shown: priceShown,
  ...(hiddenClicks && hiddenClicks > 0 && { hidden_clicks: hiddenClicks }),
});

/**
 * What a Free account loses by staying on the 7-day window, shown under the selector when it
 * picks a locked range. Floats over the content below so opening it moves nothing.
 */
export function LockedRangeNotice({
  hiddenClicks,
  onDismiss,
}: {
  hiddenClicks?: number | null;
  onDismiss: () => void;
}) {
  const offer = useLimitPromptOffer("pro");
  const ctaProps = {
    requiredPlan: "pro" as const,
    source: LOCKED_RANGE_SOURCE,
    promo: offer.promo,
    trackingProperties: lockedRangeTracking(hiddenClicks, offer.priceShown),
  };
  return (
    <div className="absolute left-0 top-full z-10 mt-2 w-72 rounded-xl border border-neutral-200 bg-white p-4 shadow-lg ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:duration-200 motion-safe:animate-in motion-safe:fade-in-0 dark:border-border dark:bg-card dark:shadow-black/20 sm:left-auto sm:right-0">
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className="absolute right-2 top-2 rounded-md p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-muted-foreground dark:hover:bg-accent dark:hover:text-foreground"
      >
        <IconX size={14} stroke={1.5} />
      </button>
      <p className="pr-5 text-[13px] text-neutral-700 dark:text-neutral-300">
        {lockedRangeCopy(hiddenClicks, offer.price)}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Button asChild className="h-8 bg-blue-600 px-3 text-[13px] text-white hover:bg-blue-700">
          {/* The impression is tracked by RangeSelector, once per page rather than per pick. */}
          <UpgradeCta {...ctaProps} cta={offer.cta} shown={false}>
            Upgrade to Pro
          </UpgradeCta>
        </Button>
        {offer.cta === "checkout" && (
          <ComparePlansLink
            {...ctaProps}
            className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            Compare plans
          </ComparePlansLink>
        )}
      </div>
    </div>
  );
}

export const RangeSelector = ({
  isProPlan,
  value,
  custom = null,
  onRangeChange,
  hiddenClicks = null,
}: RangeSelectorProps) => {
  // Locked ranges stay selectable (and focusable) so picking one can explain
  // the limit instead of silently doing nothing.
  const [lockedPicked, setLockedPicked] = useState(false);
  const [opened, setOpened] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  // The first day clicked; the range is applied once the second one is.
  const [draftFrom, setDraftFrom] = useState<Date | null>(null);
  const selectTriggerRef = useRef<HTMLButtonElement>(null);
  // Read when the select closes, which can be before the re-render that opens the calendar.
  const customPickedRef = useRef(false);
  const twoMonths = useMediaQuery("(min-width: 640px)");
  useRecordPlanLimitView("analytics_range_view", !isProPlan && opened);
  const offer = useLimitPromptOffer("pro");
  const lockedCopy = lockedRangeCopy(hiddenClicks, offer.price);
  useTrackUpgradeShown(LOCKED_RANGE_SOURCE, !isProPlan && lockedPicked, {
    ...lockedRangeTracking(hiddenClicks, offer.priceShown),
    ...(offer.promo && { promo: offer.promo.code }),
  });

  const activeCustom = value === "custom" ? custom : null;

  const openCalendar = (open: boolean) => {
    setDraftFrom(null);
    setCalendarOpen(open);
  };

  const handleChange = (range: string) => {
    if (!isProPlan && !FREE_ANALYTICS_RANGES.includes(range)) {
      setLockedPicked(true);
      return;
    }
    setLockedPicked(false);
    if (range === "custom") {
      customPickedRef.current = true;
      openCalendar(true);
      return;
    }
    onRangeChange(range);
  };

  const handleDaySelect = (_range: DateRange | undefined, day: Date) => {
    if (!draftFrom) {
      setDraftFrom(day);
      return;
    }
    const [from, to] = day < draftFrom ? [day, draftFrom] : [draftFrom, day];
    openCalendar(false);
    onRangeChange("custom", { from: toDay(from), to: toDay(to) });
  };

  const selectedDays: DateRange | undefined = draftFrom
    ? { from: draftFrom, to: undefined }
    : activeCustom
      ? { from: parseISO(activeCustom.from), to: parseISO(activeCustom.to) }
      : undefined;

  return (
    <div className="relative flex items-center gap-2">
      <Select
        value={value}
        onValueChange={handleChange}
        onOpenChange={(open) => open && setOpened(true)}
      >
        <SelectTrigger
          ref={selectTriggerRef}
          aria-label="Date range"
          className={cn(
            "h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px]",
            activeCustom ? "w-auto min-w-[180px] gap-2" : "w-[180px]",
          )}
        >
          <SelectValue placeholder="Select range">
            {activeCustom ? (
              <span className="tabular-nums">
                <IconCalendarStats
                  size={14}
                  stroke={1.5}
                  className="mr-1.5 inline-block text-neutral-400 dark:text-muted-foreground"
                />
                {formatCustomRange(activeCustom)}
              </span>
            ) : undefined}
          </SelectValue>
        </SelectTrigger>
        <SelectContent
          // Picking "Custom range" hands focus to the calendar instead of the trigger.
          onCloseAutoFocus={(event) => {
            if (!customPickedRef.current) return;
            customPickedRef.current = false;
            event.preventDefault();
          }}
        >
          {rangeOptions.map((option) => {
            const Icon = option.icon;
            const isLocked = !isProPlan && !FREE_ANALYTICS_RANGES.includes(option.value);
            return (
              <SelectItem
                key={option.value}
                value={option.value}
                aria-label={isLocked ? `${option.label}, Locked, Pro` : undefined}
                className={cn(isLocked && "text-neutral-400 dark:text-muted-foreground")}
              >
                <Icon
                  size={14}
                  stroke={1.5}
                  className="mr-1.5 inline-block text-neutral-400 dark:text-muted-foreground"
                />
                {option.label}
                {isLocked && (
                  <IconLock
                    size={14}
                    stroke={1.5}
                    aria-hidden="true"
                    className="ml-1.5 inline-block text-neutral-400 dark:text-muted-foreground"
                  />
                )}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>

      {/* Custom range calendar: its trigger stays beside the select while a custom range is active */}
      {(activeCustom || calendarOpen) && (
        <Popover open={calendarOpen} onOpenChange={openCalendar}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Change custom dates"
              className="h-9 w-9 shrink-0 rounded-lg border-neutral-200 bg-white text-neutral-500 hover:bg-neutral-50 dark:border-border dark:bg-card dark:text-neutral-400 dark:hover:bg-accent/50"
            >
              <IconCalendar size={16} stroke={1.5} />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-auto p-0"
            onCloseAutoFocus={(event) => {
              // With no custom range applied the trigger unmounts, so return focus to the select.
              if (activeCustom) return;
              event.preventDefault();
              selectTriggerRef.current?.focus();
            }}
          >
            <p className="border-b border-neutral-100 px-3 py-2.5 text-[12px] text-neutral-500 dark:border-border/50 dark:text-neutral-400">
              {draftFrom
                ? `From ${format(draftFrom, "MMM d, yyyy")}. Pick the last day.`
                : "Pick the first day of the range."}
            </p>
            <Calendar
              mode="range"
              selected={selectedDays}
              onSelect={handleDaySelect}
              numberOfMonths={twoMonths ? 2 : 1}
              // Two months open on last month and this one, since later days can't be picked.
              defaultMonth={selectedDays?.from ?? subMonths(new Date(), twoMonths ? 1 : 0)}
              disabled={{ after: new Date() }}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      )}

      {/* <output> is a status live region, announcing the notice when it appears */}
      {!isProPlan && (
        <output className="sr-only">
          {lockedPicked ? `That range is locked. ${lockedCopy}` : ""}
        </output>
      )}

      {!isProPlan && lockedPicked && (
        <LockedRangeNotice
          hiddenClicks={hiddenClicks}
          onDismiss={() => {
            setLockedPicked(false);
            selectTriggerRef.current?.focus();
          }}
        />
      )}
    </div>
  );
};
