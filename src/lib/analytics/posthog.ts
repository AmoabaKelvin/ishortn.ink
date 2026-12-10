"use client";

import { clientLogger } from "@/lib/logger/client";

import { createDeferredClient } from "./deferred-client";
import {
  createPageviewBeacon,
  encodeBeaconBody,
  isLikelyBot,
  resolveIdentity,
  uuidv7,
} from "./pageview-beacon";
import { afterLoad, startOnFirst } from "./posthog-start";
import { createIdentityTracker, createPageviewTracker } from "./posthog-tracking";

import type { PostHog } from "posthog-js/dist/module.slim";

// Inlined at build time. Read here rather than through @/env.mjs, which would put zod and
// t3-env in the client bundle of every page that loads analytics.
const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST = process.env.NEXT_PUBLIC_POSTHOG_HOST;

const IDLE_TIMEOUT_MS = 2000;
// Longest a page can hold PostHog back, in case what it waits for never finishes.
const MAX_HOLD_MS = 10_000;
const INTERACTION_EVENTS = ["pointerdown", "keydown"] as const;
// Deferred start (marketing pages): any of these, or this long after `load` and then idle.
const DEFERRED_INTERACTION_EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
const DEFERRED_START_AFTER_LOAD_MS = 6000;

const deferred = createDeferredClient<PostHog>(100);
let loadStarted = false;
let importStarted = false;
let cancelStart: (() => void) | null = null;
let holds = 0;
let resumeAfterHolds: (() => void) | null = null;
const beacon = createPageviewBeacon(deferred.run, {
  token: POSTHOG_KEY ?? "",
  identity: () =>
    likelyBot()
      ? null
      : resolveIdentity(
          readStorage(`ph_${POSTHOG_KEY}_posthog`),
          readStorage(`__ph_opt_in_out_${POSTHOG_KEY}`),
          Date.now(),
          () => uuidv7(),
        ),
  context: () => ({
    $referrer: document.referrer || "$direct",
    $referring_domain: referringDomain(document.referrer),
    $raw_user_agent: navigator.userAgent,
    $screen_height: window.screen.height,
    $screen_width: window.screen.width,
    $viewport_height: window.innerHeight,
    $viewport_width: window.innerWidth,
    $lib: "web-pageview-beacon",
  }),
  send: (events) => {
    fetch(`${(POSTHOG_HOST ?? "").replace(/\/$/, "")}/e/?compression=base64`, {
      method: "POST",
      body: encodeBeaconBody(events),
      headers: { "Content-Type": "text/plain" },
      keepalive: true,
    }).catch(() => {});
  },
  newId: () => uuidv7(),
});
const capturePageview = createPageviewTracker(beacon.run, () => document.cookie);
const syncIdentity = createIdentityTracker(deferred.run);

/** posthog-js keeps its state in localStorage, mirrored to a cookie of the same name. */
function readStorage(key: string) {
  try {
    const stored = window.localStorage.getItem(key);
    if (stored !== null) return stored;
  } catch {
    // Storage blocked: fall back to the cookie.
  }
  const prefix = `${key}=`;
  const pair = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!pair) return null;
  try {
    return decodeURIComponent(pair.slice(prefix.length));
  } catch {
    return null;
  }
}

interface ClientHintsNavigator {
  userAgentData?: { brands?: { brand: string }[] };
}

function likelyBot() {
  // SAFETY: userAgentData is Chromium-only and missing from lib.dom; every field is optional.
  const hints = navigator as Navigator & ClientHintsNavigator;
  const brands = hints.userAgentData?.brands?.map(({ brand }) => brand) ?? [];
  return isLikelyBot(navigator.userAgent, brands, navigator.webdriver);
}

function referringDomain(referrer: string) {
  try {
    return referrer ? new URL(referrer).host : "$direct";
  } catch {
    return "$direct";
  }
}

function sendPendingPageviews() {
  if (document.visibilityState === "hidden") beacon.flush();
}

function whenIdle(callback: () => void) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(callback, { timeout: IDLE_TIMEOUT_MS });
  } else {
    setTimeout(callback, IDLE_TIMEOUT_MS);
  }
}

/** Runs `call` with PostHog now if it has loaded, otherwise once it does. */
export function withPostHog(call: (posthog: PostHog) => void) {
  if (POSTHOG_KEY) deferred.run(call);
}

/**
 * Keeps posthog-js from loading until the returned release is called (or 10 s pass). Idle
 * callbacks also fire while the page waits on the network, so without a hold PostHog's
 * download and start-up compete with the requests and rendering the page is waiting for.
 */
export function holdPostHog() {
  holds += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    clearTimeout(timer);
    holds -= 1;
    if (holds === 0 && resumeAfterHolds) {
      whenIdle(resumeAfterHolds);
      resumeAfterHolds = null;
    }
  };
  const timer = setTimeout(release, MAX_HOLD_MS);
  return release;
}

function importPostHog() {
  if (importStarted || !POSTHOG_KEY) return;
  importStarted = true;
  cancelStart?.();
  // The slim build has no extensions of its own. It gets the analytics ones (autocapture,
  // heatmaps, dead clicks, web vitals; each still switched on by PostHog's remote config) and the
  // toolbar, which shows heatmaps on the site. Leaving out replay, surveys, feature flags and
  // error tracking halves the download, and surveys.js is no longer fetched on every page.
  import("./posthog-slim")
    .then(({ posthog, AnalyticsExtensions, ToolbarExtensions }) => {
      posthog.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        person_profiles: "always",
        // Sent by capturePageview, on load and on each client-side navigation, with the URL each
        // was for. Page leaves would otherwise follow capture_pageview off.
        capture_pageview: false,
        capture_pageleave: true,
        // Set when a page view went out on the leave beacon before posthog-js loaded.
        bootstrap: beacon.bootstrap(),
        __extensionClasses: { ...AnalyticsExtensions, ...ToolbarExtensions },
      });
      deferred.ready(posthog);
    })
    .catch((error) =>
      clientLogger.warn(
        { err: error instanceof Error ? error : String(error) },
        "posthog-js failed to load",
      ),
    );
}

function startWhenFree() {
  if (importStarted) return;
  if (holds > 0) {
    resumeAfterHolds = startWhenFree;
    return;
  }
  importPostHog();
}

export interface LoadPostHogOptions {
  /**
   * Wait for the visitor's first interaction (tap, key, scroll) or 6 s after `load` and then idle,
   * instead of the first idle moment (at most 2 s). On a throttled phone posthog-js's start-up is
   * one ~500 ms task, which would otherwise land while the page is still hydrating. Page views
   * still queued when the visitor leaves go out on a keepalive request instead.
   */
  deferUntilInteraction?: boolean;
}

/**
 * Records the page view for this document, then loads and initialises posthog-js once the
 * browser is idle (at most 2 s) or the visitor first interacts, whichever comes first, and no
 * hold is active, so it doesn't compete with the page for the network and main thread. The first
 * call on a document decides the timing.
 */
export function loadPostHog({ deferUntilInteraction = false }: LoadPostHogOptions = {}) {
  if (!POSTHOG_KEY || loadStarted) return;
  loadStarted = true;
  capturePageview(window.location);
  if (importStarted) return;

  if (!deferUntilInteraction) {
    cancelStart = startOnFirst(window, INTERACTION_EVENTS, whenIdle, startWhenFree);
    return;
  }
  cancelStart = startOnFirst(
    window,
    DEFERRED_INTERACTION_EVENTS,
    (fire) =>
      afterLoad(window, document.readyState, () =>
        setTimeout(() => whenIdle(fire), DEFERRED_START_AFTER_LOAD_MS),
      ),
    startWhenFree,
  );
  // pagehide covers a closed tab or a full navigation; visibilitychange covers a mobile browser
  // being switched away from, after which pagehide may never fire.
  window.addEventListener("pagehide", beacon.flush);
  document.addEventListener("visibilitychange", sendPendingPageviews);
}

/**
 * Records a page view for the current URL after a client-side navigation. The first call on a
 * document loads PostHog instead, which records it; repeats for the same path are ignored.
 */
export function trackPageview(options?: LoadPostHogOptions) {
  if (!POSTHOG_KEY) return;
  if (loadStarted) capturePageview(window.location);
  else loadPostHog(options);
}

/**
 * Identifies the signed-in user (by id only), or resets PostHog's identity when signed out.
 * `internal` accounts are opted out of capturing instead (see isInternalEmail).
 */
export function identifyUser(userId: string | null, internal = false) {
  if (POSTHOG_KEY) syncIdentity(userId, internal);
}

// Long enough for posthog-js to load on a typical connection, short enough not to stall sign-out.
const SIGN_OUT_RESET_TIMEOUT_MS = 1000;

/**
 * Resets PostHog's identity for a sign-out the app starts. Clerk only reports the signed-out state
 * after it has navigated to the after-sign-out page, where PostHogIdentify isn't mounted, so the
 * reset has to happen first. Resolves once it has run (loading posthog-js now if needed) or after
 * a second.
 */
export function resetPostHogIdentity() {
  if (!POSTHOG_KEY) return Promise.resolve();
  syncIdentity(null);
  return withPostHogNow(() => {}, SIGN_OUT_RESET_TIMEOUT_MS);
}

/**
 * Loads posthog-js straight away, skipping the idle wait and any hold, and runs `call` with it.
 * Resolves once `call` has run or after `timeoutMs`, whichever is first. For events sent just
 * before a full page navigation, which would discard calls still queued for PostHog.
 */
export function withPostHogNow(call: (posthog: PostHog) => void, timeoutMs: number) {
  if (!POSTHOG_KEY) return Promise.resolve();
  loadPostHog();
  importPostHog();
  return deferred.runWithin(call, timeoutMs);
}
