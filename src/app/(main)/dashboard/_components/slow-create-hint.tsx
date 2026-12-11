"use client";

import { useSlowPending } from "@/lib/hooks/use-slow-pending";
import { cn } from "@/lib/utils";

const SLOW_AFTER_MS = 3000;

type SlowCreateHintProps = {
  pending: boolean;
  subject: "link" | "QR code";
  className?: string;
};

/**
 * Explains a long create: new free accounts get the full destination safety check (page fetch
 * plus model check) before the write, which can take 15-20s.
 */
export function SlowCreateHint({ pending, subject, className }: SlowCreateHintProps) {
  const slow = useSlowPending(pending, SLOW_AFTER_MS);

  // The live region stays mounted (empty, so zero height) so screen readers announce the text.
  return (
    <output
      aria-live="polite"
      className={cn(
        "block text-[12px] text-neutral-400 dark:text-muted-foreground",
        slow && "motion-safe:animate-in motion-safe:fade-in-0",
        slow && className,
      )}
    >
      {slow
        ? `Checking the destination before creating your ${subject}. On a new account this can take up to 20 seconds.`
        : null}
    </output>
  );
}
