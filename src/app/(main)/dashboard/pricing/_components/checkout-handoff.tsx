"use client";

import { IconAlertTriangle, IconLoader2 } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { POSTHOG_EVENTS, flushTrackEvent, trackEvent } from "@/lib/analytics/events";
import { cn } from "@/lib/utils";

/** How long the handoff waits for the hosted checkout URL before offering to open it again. */
export const CHECKOUT_SLOW_MS = 8_000;

// The redirect waits for the event to be handed to PostHog, at most this long. That is immediate
// once posthog-js has loaded (it goes out on a beacon that outlives the page); the wait only
// matters when the checkout opens before it has, e.g. right on arrival.
const TRACK_TIMEOUT_MS = 500;

type Handoff = {
  /** Plan and price being opened, e.g. "Pro · $8/month". */
  label: string;
  /** The hosted checkout URL once it has arrived. */
  url: string | null;
  /** Why the checkout didn't open, once the request has failed. */
  error: string | null;
};

type RedirectProperties = { plan: string; interval?: string; source?: string | null };

type FailureProperties = RedirectProperties & {
  /** `request_error` (with the tRPC `error_code`) or `no_url`. */
  reason: "request_error" | "no_url";
  error_code?: string;
};

const assignLocation = (url: string) => window.location.assign(url);

/**
 * The wait between pressing a checkout button and the hosted checkout loading. `begin` shows the
 * progress state at once and refuses a second start, so a repeat click sends no second request;
 * after CHECKOUT_SLOW_MS it turns `slow`, where the screen offers to open the checkout again.
 * `fail` keeps it on screen with the error and a retry instead of dropping back to the buttons.
 * Every checkout that doesn't leave the page is recorded as `checkout_redirect_failed`.
 * `initialLabel` starts it from the first render, for pages that open the checkout on arrival.
 */
export function useCheckoutHandoff({
  initialLabel = null,
  navigate = assignLocation,
}: { initialLabel?: string | null; navigate?: (url: string) => void } = {}) {
  const [handoff, setHandoff] = useState<Handoff | null>(
    initialLabel ? { label: initialLabel, url: null, error: null } : null,
  );
  const [slow, setSlow] = useState(false);
  const startedAt = useRef<number | null>(null);
  const retried = useRef(false);
  const redirecting = useRef(false);
  const redirectProperties = useRef<RedirectProperties | null>(null);
  const stallTracked = useRef(false);
  const waiting = handoff !== null && handoff.error === null;
  const stalled = slow && handoff?.url != null;

  useEffect(() => {
    if (!waiting || slow) return;
    const timer = setTimeout(() => setSlow(true), CHECKOUT_SLOW_MS);
    return () => clearTimeout(timer);
  }, [waiting, slow]);

  // The URL arrived but the page is still here: the navigation to the hosted page didn't happen.
  useEffect(() => {
    if (!stalled || stallTracked.current || !redirectProperties.current) return;
    stallTracked.current = true;
    trackEvent(POSTHOG_EVENTS.CHECKOUT_REDIRECT_FAILED, {
      ...redirectProperties.current,
      reason: "stalled",
      retried: retried.current,
    });
  }, [stalled]);

  const reset = () => {
    startedAt.current = null;
    retried.current = false;
    redirecting.current = false;
    redirectProperties.current = null;
    stallTracked.current = false;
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
    setHandoff({ label, url: null, error: null });
    setSlow(false);
    return true;
  };

  /** Records the wait (when `begin` timed it) and leaves for `url`; later calls are ignored. */
  const redirect = (url: string, properties: RedirectProperties) => {
    if (redirecting.current) return;
    redirecting.current = true;
    redirectProperties.current = properties;
    setHandoff((current) => current && { ...current, url, error: null });
    if (startedAt.current === null) {
      navigate(url);
      return;
    }
    void flushTrackEvent(
      POSTHOG_EVENTS.CHECKOUT_REDIRECTED,
      {
        ...properties,
        checkout_redirect_ms: Math.round(performance.now() - startedAt.current),
        retried: retried.current,
      },
      { timeoutMs: TRACK_TIMEOUT_MS },
    ).then(() => navigate(url));
  };

  /** Shows `message` with a retry in place of the progress state; ignored once redirecting. */
  const fail = (message: string, properties: FailureProperties) => {
    if (redirecting.current) return;
    trackEvent(POSTHOG_EVENTS.CHECKOUT_REDIRECT_FAILED, {
      ...properties,
      retried: retried.current,
    });
    setHandoff((current) => current && { ...current, error: message });
    setSlow(false);
  };

  /** Restarts the wait before the caller sends the request again; the first one may still land. */
  const retry = () => {
    retried.current = true;
    setHandoff((current) => current && { ...current, error: null });
    setSlow(false);
  };

  return { handoff, slow, begin, redirect, fail, reset, retry };
}

type CheckoutHandoffPanelProps = {
  handoff: Handoff;
  slow: boolean;
  /** Sends the checkout request again; used while the URL hasn't arrived or after a failure. */
  onRetry: () => void;
  /** Leaves the failed checkout for the plan buttons. */
  onCancel: () => void;
  className?: string;
};

const panelClassName =
  "flex flex-col items-center justify-center rounded-xl border border-neutral-200 bg-white px-6 py-16 text-center dark:border-border dark:bg-card";

/** What the page shows in place of its plan buttons while the hosted checkout opens. */
export function CheckoutHandoffPanel({
  handoff,
  slow,
  onRetry,
  onCancel,
  className,
}: CheckoutHandoffPanelProps) {
  if (handoff.error !== null) {
    return (
      <div className={cn(panelClassName, className)}>
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/10">
          <IconAlertTriangle
            size={24}
            stroke={1.5}
            aria-hidden="true"
            className="text-red-600 dark:text-red-400"
          />
        </div>
        <div role="alert" className="mt-6">
          <p className="text-[14px] font-medium text-neutral-900 dark:text-foreground">
            Checkout didn&apos;t open
          </p>
          <p className="mt-1 max-w-xs text-[13px] text-neutral-500 dark:text-neutral-400">
            {handoff.error}
          </p>
          <p className="mt-1 max-w-xs text-[12px] tabular-nums text-neutral-400 dark:text-muted-foreground">
            {handoff.label}
          </p>
        </div>
        <div className="mt-6 flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row">
          <Button type="button" variant="ghost" onClick={onCancel} className="h-9 text-[13px]">
            Back to plans
          </Button>
          <Button
            type="button"
            onClick={onRetry}
            className="h-9 bg-blue-600 text-[13px] text-white hover:bg-blue-700"
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(panelClassName, className)}>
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
