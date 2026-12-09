import { describe, expect, test } from "bun:test";

import { DEFAULT_BLOCKED_UA_STRS } from "@posthog/core/utils";

import { createDeferredClient } from "./deferred-client";
import {
  BLOCKED_USER_AGENTS,
  campaignProperties,
  createPageviewBeacon,
  encodeBeaconBody,
  isLikelyBot,
  resolveIdentity,
  uuidv7,
} from "./pageview-beacon";
import { createPageviewTracker } from "./posthog-tracking";

import type { BeaconEvent, BeaconIdentity } from "./pageview-beacon";
import type { PageviewClient } from "./posthog-tracking";

const NOW = Date.parse("2026-12-09T10:00:00Z");

function page(pathname: string, search = "") {
  return { href: `https://ishortn.ink${pathname}${search}`, host: "ishortn.ink", pathname };
}

function setup(identity: BeaconIdentity | null = newVisitor()) {
  const deferred = createDeferredClient<PageviewClient>(100);
  const sent: BeaconEvent[][] = [];
  let ids = 0;
  const beacon = createPageviewBeacon(deferred.run, {
    token: "phc_test",
    identity: () => identity,
    context: () => ({ $referrer: "$direct" }),
    send: (events) => sent.push(events),
    newId: () => `event-${++ids}`,
  });
  const track = createPageviewTracker(beacon.run, () => "");
  const captured: string[] = [];
  const posthog: PageviewClient = {
    capture: (event, properties) => captured.push(`${event} ${properties.$pathname}`),
  };
  return { deferred, beacon, track, sent, captured, load: () => deferred.ready(posthog) };
}

function newVisitor(): BeaconIdentity {
  return {
    distinctId: "anon-new",
    deviceId: "anon-new",
    sessionId: "session-new",
    newPerson: true,
    newSession: true,
  };
}

describe("createPageviewBeacon", () => {
  test("sends a page view still waiting for posthog-js when the visitor leaves", () => {
    const { track, beacon, sent } = setup();
    track(page("/pricing", "?utm_source=reddit"));
    beacon.flush();

    expect(sent).toHaveLength(1);
    const [event] = sent[0]!;
    expect(event!.event).toBe("$pageview");
    expect(event!.uuid).toBe("event-1");
    expect(event!.properties).toMatchObject({
      token: "phc_test",
      distinct_id: "anon-new",
      $device_id: "anon-new",
      $session_id: "session-new",
      $current_url: "https://ishortn.ink/pricing?utm_source=reddit",
      $pathname: "/pricing",
      $referrer: "$direct",
      utm_source: "reddit",
    });
  });

  test("sends each page view once, across repeated leaves", () => {
    const { track, beacon, sent } = setup();
    track(page("/"));
    beacon.flush();
    beacon.flush();
    track(page("/pricing"));
    beacon.flush();

    expect(sent.map((events) => events.map((event) => event.properties.$pathname))).toEqual([
      ["/"],
      ["/pricing"],
    ]);
  });

  test("doesn't hand a page view the beacon sent to posthog-js", () => {
    const { track, beacon, sent, captured, load } = setup();
    track(page("/"));
    beacon.flush();
    track(page("/pricing"));
    load();

    expect(sent).toHaveLength(1);
    expect(captured).toEqual(["$pageview /pricing"]);
  });

  test("sends nothing once posthog-js has loaded", () => {
    const { track, beacon, sent, captured, load } = setup();
    track(page("/"));
    load();
    track(page("/pricing"));
    beacon.flush();

    expect(sent).toHaveLength(0);
    expect(captured).toEqual(["$pageview /", "$pageview /pricing"]);
  });

  test("keeps other queued calls for posthog-js", () => {
    const { deferred, track, beacon, captured, load } = setup();
    track(page("/pricing"));
    deferred.run((posthog) =>
      posthog.capture(
        "pricing_viewed",
        { $pathname: "/pricing" },
        {
          timestamp: new Date(),
        },
      ),
    );
    beacon.flush();
    load();

    expect(captured).toEqual(["pricing_viewed /pricing"]);
  });

  test("sends nothing for a visitor who opted out", () => {
    const { track, beacon, sent, captured, load } = setup(null);
    track(page("/"));
    beacon.flush();
    load();

    expect(sent).toHaveLength(0);
    expect(captured).toEqual(["$pageview /"]);
  });

  test("bootstraps posthog-js with the ids the beacon made up", () => {
    const { track, beacon } = setup();
    expect(beacon.bootstrap()).toBeUndefined();
    track(page("/"));
    beacon.flush();
    expect(beacon.bootstrap()).toEqual({ distinctID: "anon-new", sessionID: "session-new" });
  });

  test("doesn't bootstrap ids posthog-js already stored", () => {
    const { track, beacon } = setup({
      distinctId: "user_1",
      sessionId: "session-stored",
      newPerson: false,
      newSession: false,
    });
    track(page("/"));
    beacon.flush();
    expect(beacon.bootstrap()).toEqual({});
  });
});

describe("resolveIdentity", () => {
  const newId = () => "made-up";

  test("makes up a person and session for a first visit", () => {
    expect(resolveIdentity(null, null, NOW, newId)).toEqual({
      distinctId: "made-up",
      deviceId: "made-up",
      sessionId: "made-up",
      newPerson: true,
      newSession: true,
    });
  });

  test("reuses the stored person and a session active in the last 30 minutes", () => {
    const stored = JSON.stringify({
      distinct_id: "user_1",
      $device_id: "device-1",
      $sesid: [NOW - 60_000, "session-1", NOW - 600_000],
    });
    expect(resolveIdentity(stored, "1", NOW, newId)).toEqual({
      distinctId: "user_1",
      deviceId: "device-1",
      sessionId: "session-1",
      newPerson: false,
      newSession: false,
    });
  });

  test("starts a new session after 30 minutes without activity", () => {
    const stored = JSON.stringify({
      distinct_id: "user_1",
      $sesid: [NOW - 31 * 60_000, "session-1", NOW - 40 * 60_000],
    });
    expect(resolveIdentity(stored, null, NOW, newId)).toMatchObject({
      distinctId: "user_1",
      sessionId: "made-up",
      newPerson: false,
      newSession: true,
    });
  });

  test("treats unreadable storage as a first visit", () => {
    expect(resolveIdentity("{not json", null, NOW, newId)).toMatchObject({ newPerson: true });
  });

  test("returns null for a visitor who opted out", () => {
    expect(resolveIdentity(null, "0", NOW, newId)).toBeNull();
  });
});

describe("campaignProperties", () => {
  test("keeps utm parameters and click ids only", () => {
    expect(
      campaignProperties("https://ishortn.ink/?utm_source=x&utm_campaign=y&gclid=g&ref=z"),
    ).toEqual({ utm_source: "x", utm_campaign: "y", gclid: "g" });
  });
});

describe("uuidv7", () => {
  test("is a version 7 UUID starting with the time", () => {
    const id = uuidv7(NOW);
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(parseInt(id.replace(/-/g, "").slice(0, 12), 16)).toBe(NOW);
  });
});

describe("encodeBeaconBody", () => {
  test("is base64 of the JSON, including non-ASCII text", () => {
    const events: BeaconEvent[] = [
      { uuid: "u", event: "$pageview", timestamp: "t", properties: { $pathname: "/café" } },
    ];
    const decoded = new TextDecoder().decode(
      Uint8Array.from(atob(encodeBeaconBody(events)), (char) => char.charCodeAt(0)),
    );
    expect(JSON.parse(decoded)).toEqual(events);
  });
});

describe("isLikelyBot", () => {
  const chrome =
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

  test("matches the user agents posthog-js drops", () => {
    expect(BLOCKED_USER_AGENTS).toEqual(DEFAULT_BLOCKED_UA_STRS);
  });

  test("lets a phone browser through", () => {
    expect(isLikelyBot(chrome, ["Chromium", "Google Chrome"], false)).toBe(false);
  });

  test("catches Lighthouse, headless browsers, crawler brands and automation", () => {
    expect(isLikelyBot(`${chrome} Chrome-Lighthouse`, [], false)).toBe(true);
    expect(isLikelyBot(chrome.replace("Chrome/", "HeadlessChrome/"), [], false)).toBe(true);
    expect(isLikelyBot(chrome, ["HeadlessChrome"], false)).toBe(true);
    expect(isLikelyBot(chrome, [], true)).toBe(true);
  });
});
