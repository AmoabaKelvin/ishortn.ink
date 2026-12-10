// Sends page views that are still waiting for posthog-js when the visitor leaves, for posthog.ts,
// kept apart from it so it can be tested without loading posthog-js. posthog-js is then started
// with the identity the beacon used (bootstrap), so nothing is counted twice and the visitor keeps
// one id.

import type { PageviewClient, Run } from "./posthog-tracking";

// undefined values are left out of the JSON.
type Properties = Record<string, string | boolean | number | undefined>;

interface QueuedPageview {
  event: string;
  properties: Properties;
  timestamp: Date;
  /** Sent by the beacon, or handed to posthog-js. Either way it is never sent again. */
  settled: boolean;
}

export interface BeaconIdentity {
  distinctId: string;
  deviceId?: string;
  sessionId: string;
  /** Made up for the beacon, so posthog-js has to be bootstrapped with it. */
  newPerson: boolean;
  newSession: boolean;
}

/** The part of posthog-js's `bootstrap` config the beacon sets. */
interface PostHogBootstrap {
  distinctID?: string;
  sessionID?: string;
}

export interface BeaconEvent {
  uuid: string;
  event: string;
  timestamp: string;
  properties: Properties;
}

// The click ids posthog-js reads from the URL, besides the utm_ parameters.
const CLICK_ID_PARAMS = new Set([
  "gclid",
  "gbraid",
  "wbraid",
  "fbclid",
  "msclkid",
  "twclid",
  "li_fat_id",
  "ttclid",
  "rdt_cid",
]);

/** The campaign parameters posthog-js would add to an event sent from `href`. */
export function campaignProperties(href: string) {
  let params: [string, string][];
  try {
    params = [...new URL(href).searchParams];
  } catch {
    return {};
  }
  return Object.fromEntries(
    params.filter(([key]) => key.startsWith("utm_") || CLICK_ID_PARAMS.has(key)),
  );
}

// posthog-js drops events from these user agents (DEFAULT_BLOCKED_UA_STRS in @posthog/core),
// so the beacon must too, or crawlers and Lighthouse runs would count as page views. Copied
// rather than imported: @posthog/core is only a dependency of posthog-js. The test fails when
// posthog-js's list changes.
export const BLOCKED_USER_AGENTS = [
  "amazonbot",
  "amazonproductbot",
  "app.hypefactors.com",
  "applebot",
  "archive.org_bot",
  "awariobot",
  "backlinksextendedbot",
  "baiduspider",
  "bingbot",
  "bingpreview",
  "chrome-lighthouse",
  "dataforseobot",
  "deepscan",
  "duckduckbot",
  "facebookexternal",
  "facebookcatalog",
  "http://yandex.com/bots",
  "hubspot",
  "ia_archiver",
  "leikibot",
  "linkedinbot",
  "meta-externalagent",
  "mj12bot",
  "msnbot",
  "nessus",
  "petalbot",
  "pinterestbot",
  "prerender",
  "rogerbot",
  "screaming frog",
  "sebot-wa",
  "sitebulb",
  "slackbot",
  "slurp",
  "trendictionbot",
  "turnitin",
  "twitterbot",
  "vercel-screenshot",
  "vercelbot",
  "yahoo! slurp",
  "yandexbot",
  "zoombot",
  "bot.htm",
  "bot.php",
  "(bot;",
  "bot/",
  "crawler",
  "ahrefsbot",
  "ahrefssiteaudit",
  "semrushbot",
  "siteauditbot",
  "splitsignalbot",
  "gptbot",
  "oai-searchbot",
  "chatgpt-user",
  "perplexitybot",
  "better uptime bot",
  "sentryuptimebot",
  "uptimerobot",
  "headlesschrome",
  "lightpanda",
  "cypress",
  "google-hoteladsverifier",
  "adsbot-google",
  "apis-google",
  "duplexweb-google",
  "feedfetcher-google",
  "google favicon",
  "google web preview",
  "google-read-aloud",
  "googlebot",
  "googleother",
  "google-cloudvertexbot",
  "googleweblight",
  "mediapartners-google",
  "storebot-google",
  "google-inspectiontool",
  "bytespider",
];

/**
 * posthog-js's bot check (isLikelyBot): a blocked string in the user agent or a client hints
 * brand, or a browser driven by automation.
 */
export function isLikelyBot(userAgent: string, brands: string[], webdriver: boolean) {
  const blocked = (value: string) => {
    const lower = value.toLowerCase();
    return BLOCKED_USER_AGENTS.some((part) => lower.includes(part));
  };
  return blocked(userAgent) || brands.some(blocked) || webdriver;
}

const SESSION_IDLE_MS = 30 * 60 * 1000;

interface StoredIdentity {
  distinctId: string | null;
  deviceId: string | null;
  sessionId: string | null;
  sessionLastActive: number;
}

/** Reads the identity posthog-js stored as JSON under ph_<token>_posthog, if any. */
function parseStoredIdentity(stored: string | null): StoredIdentity {
  const empty = { distinctId: null, deviceId: null, sessionId: null, sessionLastActive: 0 };
  let state;
  try {
    state = JSON.parse(stored ?? "null");
  } catch {
    // Unreadable: treat the visitor as new, as posthog-js would.
    return empty;
  }
  if (!state) return empty;
  // $sesid is [last activity ms, session id, session start ms].
  const session = Array.isArray(state.$sesid) ? state.$sesid : [];
  return {
    distinctId: state.distinct_id ? String(state.distinct_id) : null,
    deviceId: state.$device_id ? String(state.$device_id) : null,
    sessionId: session[1] ? String(session[1]) : null,
    sessionLastActive: Number(session[0]) || 0,
  };
}

/**
 * The identity posthog-js would use on this page, from what it stored (`stored` is the JSON under
 * ph_<token>_posthog), or null when the visitor opted out of capturing (`optOut` is the value under
 * __ph_opt_in_out_<token>). Missing parts are made up with `newId`: posthog-js keeps a session
 * for 30 minutes of inactivity, after which it starts a new one.
 */
export function resolveIdentity(
  stored: string | null,
  optOut: string | null,
  now: number,
  newId: () => string,
): BeaconIdentity | null {
  if (optOut === "0" || optOut === "false") return null;
  const identity = parseStoredIdentity(stored);
  const sessionId = now - identity.sessionLastActive < SESSION_IDLE_MS ? identity.sessionId : null;
  const distinctId = identity.distinctId ?? newId();
  return {
    distinctId,
    // posthog-js uses an anonymous person's id as its device id.
    deviceId: identity.distinctId ? (identity.deviceId ?? undefined) : distinctId,
    sessionId: sessionId ?? newId(),
    newPerson: !identity.distinctId,
    newSession: !sessionId,
  };
}

/** A UUIDv7, the id format posthog-js uses for people, sessions and events. */
export function uuidv7(now = Date.now()) {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let time = now;
  for (let i = 5; i >= 0; i--) {
    bytes[i] = time % 256;
    time = Math.floor(time / 256);
  }
  bytes[6] = (bytes[6]! & 0x0f) | 0x70;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * The body posthog-js's own unload beacon sends: base64 JSON as text/plain, which keeps the
 * request CORS-simple (no preflight). Goes with `?compression=base64` on the URL.
 */
export function encodeBeaconBody(events: BeaconEvent[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(events));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

interface BeaconOptions {
  token: string;
  identity: () => BeaconIdentity | null;
  /** Properties posthog-js adds to every event (referrer, user agent, screen), read at send. */
  context: () => Properties;
  send: (events: BeaconEvent[]) => void;
  newId: () => string;
}

/**
 * Wraps `run` (the queue for posthog-js) for createPageviewTracker. Page views still queued when
 * `flush` is called are sent at once with `send` and dropped from the queue; ones posthog-js has
 * taken are not sent again. `bootstrap` gives the ids posthog-js must start with once a beacon
 * has used ones it didn't store itself.
 */
export function createPageviewBeacon(run: Run<PageviewClient>, options: BeaconOptions) {
  let pending: QueuedPageview[] = [];
  let identity: BeaconIdentity | null | undefined;

  return {
    run(call: (client: PageviewClient) => void) {
      let entry: QueuedPageview | undefined;
      call({
        capture: (event, properties, { timestamp }) => {
          entry = { event, properties, timestamp, settled: false };
        },
      });
      if (!entry) return;
      const queued = entry;
      pending = [...pending.filter((item) => !item.settled), queued];
      run((client) => {
        if (queued.settled) return;
        queued.settled = true;
        call(client);
      });
    },

    flush() {
      const unsent = pending.filter((item) => !item.settled);
      if (unsent.length === 0) return;
      identity ??= options.identity();
      if (!identity) return;
      const { distinctId, deviceId, sessionId } = identity;
      pending = [];
      const context = options.context();
      const events = unsent.map((item): BeaconEvent => {
        item.settled = true;
        const properties = {
          ...context,
          ...campaignProperties(String(item.properties.$current_url ?? "")),
          ...item.properties,
          token: options.token,
          distinct_id: distinctId,
          $session_id: sessionId,
          $device_id: deviceId,
        };
        return {
          uuid: options.newId(),
          event: item.event,
          timestamp: item.timestamp.toISOString(),
          properties,
        };
      });
      options.send(events);
    },

    bootstrap() {
      if (!identity) return undefined;
      const bootstrap: PostHogBootstrap = {};
      if (identity.newPerson) bootstrap.distinctID = identity.distinctId;
      if (identity.newSession) bootstrap.sessionID = identity.sessionId;
      return bootstrap;
    },
  };
}
