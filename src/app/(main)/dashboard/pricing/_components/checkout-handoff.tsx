"use client";

import { IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, flushTrackEvent } from "@/lib/analytics/events";
import { cn } from "@/lib/utils";

/** How long the handoff waits for the hosted checkout URL before offering to open it again. */
export const CHECKOUT_SLOW_MS = 8_000;

// The navigation keeps this page alive until the hosted checkout responds, which is usually longer
// than PostHog needs, so the event is sent alongside it instead of holding the redirect.
const TRACK_TIMEOUT_MS = 3_000;

type Handoff = {
  /** Plan and price being opened, e.g. "Pro · $8/month". */
  label: string;
  /** The hosted checkout URL once it has arrived. */
  url: string | null;
};

type RedirectProperties = { plan: string; interval?: string; source?: string | null };

const assignLocation = (url: string) => window.location.assign(url);

/**
 * The wait between pressing a checkout button and the hosted checkout loading. `begin` shows the
 * progress state at once and refuses a second start, so a repeat click sends no second request;
 * after CHECKOUT_SLOW_MS it turns `slow`, where the screen offers to open the checkout again.
 * `initialLabel` starts it from the first render, for pages that open the checkout on arrival.
 */
export function useCheckoutHandoff({
  initialLabel = null,
  navigate = assignLocation,
}: { initialLabel?: string | null; navigate?: (url: string) => void } = {}) {
  const [handoff, setHandoff] = useState<Handoff | null>(
    initialLabel ? { label: initialLabel, url: null } : null,
  );
  const [slow, setSlow] = useState(false);
  const startedAt = useRef<number | null>(null);
  const retried = useRef(false);
  const redirecting = useRef(false);
  const active = handoff !== null;

  useEffect(() => {
    if (!active || slow) return;
    const timer = setTimeout(() => setSlow(true), CHECKOUT_SLOW_MS);
    return () => clearTimeout(timer);
  }, [active, slow]);

  const reset = () => {
    startedAt.current = null;
    retried.current = false;
    redirecting.current = false;
    setHandoff(null);
    setSlow(false);
  };

  // Back from the hosted checkout can restore this page from the bfcache mid-handoff.
  useEffect(() => {
    const resetOnRestore = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener("pageshow", resetOnRestore);
    return () => window.removeEventListener("pageshow", resetOnRestore);
  }, []);

  /** Starts the handoff; false when one is already running, so the caller sends no request. */
  const begin = (label: string) => {
    if (startedAt.current !== null) return false;
    startedAt.current = performance.now();
    setHandoff({ label, url: null });
    setSlow(false);
    return true;
  };

  /** Records the wait (when `begin` timed it) and leaves for `url`; later calls are ignored. */
  const redirect = (url: string, properties: RedirectProperties) => {
    if (redirecting.current) return;
    redirecting.current = true;
    if (startedAt.current !== null) {
      void flushTrackEvent(
        POSTHOG_EVENTS.CHECKOUT_REDIRECTED,
        {
          ...properties,
          checkout_redirect_ms: Math.round(performance.now() - startedAt.current),
          retried: retried.current,
        },
        { timeoutMs: TRACK_TIMEOUT_MS },
      );
    }
    setHandoff((current) => current && { ...current, url });
    navigate(url);
  };

  /** Restarts the wait before the caller sends the request again; the first one may still land. */
  const retry = () => {
    retried.current = true;
    setSlow(false);
  };

  return { handoff, slow, begin, redirect, reset, retry };
}

type CheckoutHandoffPanelProps = {
  handoff: Handoff;
  slow: boolean;
  /** Sends the checkout request again; used while the URL hasn't arrived. */
  onRetry: () => void;
  className?: string;
};

/** What the page shows in place of its plan buttons while the hosted checkout opens. */
export function CheckoutHandoffPanel({
  handoff,
  slow,
  onRetry,
  className,
}: CheckoutHandoffPanelProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-6 py-16 text-center dark:border-border dark:bg-card",
        className,
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neutral-100 dark:bg-muted">
        <IconLoader2
          size={24}
          stroke={1.5}
          aria-hidden="true"
          className="animate-spin text-neutral-400 dark:text-muted-foreground"
        />
      </div>
      <output aria-live="polite" className="mt-6 block">
        <p className="text-[14px] font-medium text-neutral-900 dark:text-foreground">
          {slow ? "Still opening…" : "Opening secure checkout"}
        </p>
        <p className="mt-1 max-w-xs text-[13px] tabular-nums text-neutral-500 dark:text-neutral-400">
          {handoff.label}
        </p>
        {slow && (
          <p className="mt-1 max-w-xs text-[12px] text-neutral-400 dark:text-muted-foreground">
            The checkout is taking longer than usual to load.
          </p>
        )}
      </output>
      {slow &&
        (handoff.url ? (
          <Button asChild className="mt-6 h-9 bg-blue-600 text-[13px] hover:bg-blue-700">
            <a href={handoff.url}>Open checkout</a>
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onRetry}
            className="mt-6 h-9 bg-blue-600 text-[13px] hover:bg-blue-700"
          >
            Open checkout
          </Button>
        ))}
    </div>
  );
}
