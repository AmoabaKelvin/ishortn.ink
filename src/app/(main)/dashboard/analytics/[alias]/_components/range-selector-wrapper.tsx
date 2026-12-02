"use client";

import { useRangeTransition } from "../../_components/range-transition";
import { RangeSelector } from "./range-selector";

type RangeSelectorWrapperProps = {
  isProPlan: boolean;
  hiddenClicks?: number | null;
};

export function RangeSelectorWrapper({ isProPlan, hiddenClicks }: RangeSelectorWrapperProps) {
  const { range, custom, setRange } = useRangeTransition();

  return (
    <RangeSelector
      value={range}
      custom={custom}
      isProPlan={isProPlan}
      hiddenClicks={hiddenClicks}
      onRangeChange={setRange}
    />
  );
}
