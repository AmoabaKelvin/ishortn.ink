"use client";

import { withPostHog, withPostHogNow } from "./posthog";

/**
 * PostHog event names for tracking user activities
 */
export const POSTHOG_EVENTS = {
  // Link events
  LINK_CREATED: "link_created",
  LINK_CREATED_WITH_PASSWORD: "link_created_with_password",
  LINK_DELETED: "link_deleted",
  LINK_QUICK_SHORTENED: "link_quick_shortened",
  // Creating the link on arrival after sign-up failed (`source: intent_auto`, `code`); no URL
  INTENT_AUTO_CREATE_FAILED: "intent_auto_create_failed",
  LINK_PASSWORD_CHANGED: "link_password_changed",
  LINK_MOVED_TO_FOLDER: "link_moved_to_folder",
  LINKS_EXPORTED: "links_exported",
  // A create form's request failed; `source` (editor, quick, qr, intent), `step` (safety, or null when
  // the client can't tell), `code`, `outcome` (safety rejections). Never the URL or host.
  LINK_CREATE_FAILED: "link_create_failed",

  // Analytics events
  ANALYTICS_VIEWED: "analytics_viewed",
  ANALYTICS_OVERVIEW_VIEWED: "analytics_overview_viewed",
  // Shared read-only link stats (/stats/<token>)
  STATS_SHARE_ENABLED: "stats_share_enabled",
  STATS_SHARE_DISABLED: "stats_share_disabled",
  STATS_SHARE_RESET: "stats_share_reset",
  STATS_SHARE_COPIED: "stats_share_copied",

  // Verified clicks feature
  VERIFIED_CLICKS_ENABLED: "verified_clicks_enabled",
  VERIFIED_CLICKS_DISABLED: "verified_clicks_disabled",

  // API events
  API_KEY_CREATED: "api_key_created",
  API_KEY_REVOKED: "api_key_revoked",

  // Domain events
  CUSTOM_DOMAIN_ADDED: "custom_domain_added",
  CUSTOM_DOMAIN_DELETED: "custom_domain_deleted",

  // QR Code events
  QR_CODE_CREATED: "qr_code_created",
  // `format`: png, svg, pdf or zip; PDF downloads also send `frame` (the "Scan me" frame was on).
  QR_CODE_DOWNLOADED: "qr_code_downloaded",

  // Bio page import (create-bio-page-dialog.tsx); `source` names the service (linktree)
  BIO_IMPORT_STARTED: "bio_import_started",
  BIO_IMPORT_COMPLETED: "bio_import_completed",
  BIO_IMPORT_FAILED: "bio_import_failed",
  // A bio page was created; `source` (multi_link_draft, linktree, manual) and `link_count` (blocks
  // added). Counts only, never labels or URLs.
  BIO_PAGE_CREATED: "bio_page_created",

  // Folder events
  FOLDER_CREATED: "folder_created",

  // Subscription events
  SUBSCRIPTION_UPGRADED: "subscription_upgraded",
  SUBSCRIPTION_DOWNGRADED: "subscription_downgraded",
  // The hosted checkout URL arrived and the page is leaving for it; `checkout_redirect_ms` is the
  // time since the checkout request started, with `plan`, `interval`, `source` and `retried`.
  CHECKOUT_REDIRECTED: "checkout_redirected",
  // A checkout that didn't leave the page; `reason`: request_error (with the tRPC `error_code`),
  // no_url, or stalled (the URL arrived but the page was still here after 8 s), plus `plan`,
  // `interval`, `source` and `retried`. The server records failed requests as `checkout_failed`.
  CHECKOUT_REDIRECT_FAILED: "checkout_redirect_failed",
  // "What got in the way?" card after an unpaid checkout (checkout-follow-up-card.tsx). `shown`:
  // the checkout's `plan`, `interval`, `source` and `seconds_since_checkout`; `answered`: `reason`.
  CHECKOUT_FOLLOWUP_SHOWN: "checkout_followup_shown",
  CHECKOUT_FOLLOWUP_ANSWERED: "checkout_followup_answered",
  CHECKOUT_FOLLOWUP_DISMISSED: "checkout_followup_dismissed",
  // Pause offered in the cancel flow (downgrade-feedback-modal.tsx)
  CANCEL_OFFER_SHOWN: "cancel_offer_shown",
  SUBSCRIPTION_PAUSED: "subscription_paused",

  // Upgrade prompt events
  PLAN_LIMIT_REACHED: "plan_limit_reached",
  UPGRADE_PROMPT_SHOWN: "upgrade_prompt_shown",
  UPGRADE_PROMPT_CLICKED: "upgrade_prompt_clicked",
  // Free analytics upgrade card hidden for 7 days; `source`, `card_state`
  UPGRADE_CARD_DISMISSED: "upgrade_card_dismissed",
  PAYMENT_UPDATE_CLICKED: "payment_update_clicked",

  // Pricing pages. `pricing_viewed`: `surface` (app or public), `source`, `highlight` and the
  // `interval` the page opened on; `pricing_interval_changed`: `to`, `source`, `highlight`.
  PRICING_VIEWED: "pricing_viewed",
  PRICING_INTERVAL_CHANGED: "pricing_interval_changed",

  // "How did you find iShortn?" prompt; `source`: first_link, dashboard or checkout
  ACQUISITION_PROMPT_SHOWN: "acquisition_prompt_shown",
  ACQUISITION_PROMPT_SUBMITTED: "acquisition_prompt_submitted",
  ACQUISITION_PROMPT_DISMISSED: "acquisition_prompt_dismissed",

  // Monthly-to-annual billing offer (annual-switch-card.tsx)
  ANNUAL_SWITCH_CARD_SHOWN: "annual_switch_card_shown",
  ANNUAL_SWITCH_CARD_CLICKED: "annual_switch_card_clicked",
  ANNUAL_SWITCH_CARD_DISMISSED: "annual_switch_card_dismissed",

  // Browser extension prompts; `source` names the surface (link_ready)
  EXTENSION_PROMPT_SHOWN: "extension_prompt_shown",
  EXTENSION_PROMPT_CLICKED: "extension_prompt_clicked",
  EXTENSION_PROMPT_DISMISSED: "extension_prompt_dismissed",

  // Free tools on the marketing site; `tool` names the tool, no user input in properties
  FREE_TOOL_USED: "free_tool_used",
  FREE_TOOL_SIGNUP_CLICKED: "free_tool_signup_clicked",
  // "Email us about setup" on /teams/setup; `position` (hero, how-it-works, bottom), no address
  TEAM_SETUP_CONTACT_CLICKED: "team_setup_contact_clicked",

  // Clerk replaced the sign-up/sign-in placeholder (auth-form-ready.tsx)
  AUTH_FORM_READY: "auth_form_ready",
} as const;

type PostHogEventName = (typeof POSTHOG_EVENTS)[keyof typeof POSTHOG_EVENTS];

type EventProperties = Record<string, string | number | boolean | null | undefined>;

/**
 * Track an event in PostHog. Events sent before PostHog has loaded are queued and sent, with
 * the time they happened, once it has.
 */
export function trackEvent(eventName: PostHogEventName, properties?: EventProperties) {
  // eslint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard
  if (typeof window !== "undefined") {
    const timestamp = new Date();
    withPostHog((posthog) => posthog.capture(eventName, properties, { timestamp }));
  }
}

/**
 * Track an event that is followed by a full page navigation, which discards events still
 * waiting for PostHog to load. Loads PostHog straight away and sends the event at once, skipping
 * the batch queue, on a request that outlives the page (posthog-js 1.236 uses a keepalive fetch
 * and ignores `transport`; later versions honour the sendBeacon request). Resolves once it is
 * sent or after `timeoutMs`; await it before navigating.
 */
export function flushTrackEvent(
  eventName: PostHogEventName,
  properties: EventProperties | undefined,
  { timeoutMs }: { timeoutMs: number },
) {
  // eslint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard
  if (typeof window === "undefined") return Promise.resolve();
  const timestamp = new Date();
  return withPostHogNow(
    (posthog) =>
      posthog.capture(eventName, properties, {
        timestamp,
        send_instantly: true,
        transport: "sendBeacon",
      }),
    timeoutMs,
  );
}
