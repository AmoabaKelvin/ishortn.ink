import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  jest,
  spyOn,
  test,
} from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import * as events from "@/lib/analytics/events";

import { CHECKOUT_SLOW_MS, CheckoutHandoffPanel, useCheckoutHandoff } from "./checkout-handoff";

import type { Root } from "react-dom/client";

let container: HTMLDivElement;
let root: Root;
let flushTrackEvent: ReturnType<typeof spyOn<typeof events, "flushTrackEvent">>;
let trackEvent: ReturnType<typeof spyOn<typeof events, "trackEvent">>;

beforeAll(() => {
  GlobalRegistrator.register();
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
});

afterAll(async () => {
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  await GlobalRegistrator.unregister();
});

beforeEach(() => {
  jest.useFakeTimers();
  flushTrackEvent = spyOn(events, "flushTrackEvent").mockImplementation(async () => {});
  trackEvent = spyOn(events, "trackEvent").mockImplementation(() => {});
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  flushTrackEvent.mockRestore();
  trackEvent.mockRestore();
  jest.useRealTimers();
});

/** A checkout request the test answers by hand, like a slow provider. */
function pendingRequests() {
  const resolvers: ((url: string) => void)[] = [];
  const rejecters: ((error: Error) => void)[] = [];
  const request = () =>
    new Promise<string>((resolve, reject) => {
      resolvers.push(resolve);
      rejecters.push(reject);
    });
  return { request, resolvers, rejecters };
}

// The same wiring as the pricing cards: the button stays mounted so a repeat click can reach it.
function Harness({
  request,
  navigate,
}: {
  request: () => Promise<string>;
  navigate: (url: string) => void;
}) {
  const checkout = useCheckoutHandoff({ navigate });
  const send = () =>
    void request().then(
      (url) => checkout.redirect(url, { plan: "pro", interval: "monthly" }),
      (error: Error) =>
        checkout.fail(error.message, { plan: "pro", interval: "monthly", reason: "request_error" }),
    );
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (checkout.begin("Pro · $8/month")) send();
        }}
      >
        Upgrade to Pro
      </button>
      {checkout.handoff && (
        <CheckoutHandoffPanel
          handoff={checkout.handoff}
          slow={checkout.slow}
          onRetry={() => {
            checkout.retry();
            send();
          }}
          onCancel={checkout.reset}
        />
      )}
    </>
  );
}

const upgradeButton = () =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === "Upgrade to Pro");
const buttonNamed = (name: string) =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === name);
const openCheckoutButton = () =>
  [...container.querySelectorAll("button")].find((b) => b.textContent === "Open checkout");

describe("checkout handoff", () => {
  test("shows the progress state on the click itself, before any response", () => {
    const { request } = pendingRequests();
    act(() => root.render(<Harness request={request} navigate={() => {}} />));

    act(() => upgradeButton()?.click());

    // Rendered in the click's own commit, so well within 100 ms and with no timer advanced.
    expect(container.textContent).toContain("Opening secure checkout");
    expect(container.textContent).toContain("Pro · $8/month");
  });

  test("a second click sends no second checkout request", () => {
    const requests = pendingRequests();
    let sent = 0;
    const request = () => {
      sent += 1;
      return requests.request();
    };
    act(() => root.render(<Harness request={request} navigate={() => {}} />));

    act(() => upgradeButton()?.click());
    act(() => upgradeButton()?.click());

    expect(sent).toBe(1);
  });

  test("offers to open the checkout again after 8 s without a URL", async () => {
    const { request, resolvers } = pendingRequests();
    const navigated: string[] = [];
    act(() => root.render(<Harness request={request} navigate={(url) => navigated.push(url)} />));
    act(() => upgradeButton()?.click());

    act(() => jest.advanceTimersByTime(CHECKOUT_SLOW_MS - 1));
    expect(openCheckoutButton()).toBeUndefined();

    act(() => jest.advanceTimersByTime(1));
    expect(container.textContent).toContain("Still opening…");

    act(() => openCheckoutButton()?.click());
    expect(resolvers).toHaveLength(2);
    // The retry restarts the wait.
    expect(openCheckoutButton()).toBeUndefined();

    await act(async () => resolvers[1]?.("https://pay.test/c/2"));
    await act(async () => resolvers[0]?.("https://pay.test/c/1"));

    expect(navigated).toEqual(["https://pay.test/c/2"]);
    expect(flushTrackEvent).toHaveBeenCalledTimes(1);
    const [name, properties] = flushTrackEvent.mock.calls[0] ?? [];
    expect(name).toBe(events.POSTHOG_EVENTS.CHECKOUT_REDIRECTED);
    expect(properties).toMatchObject({ plan: "pro", interval: "monthly", retried: true });
    expect(properties?.checkout_redirect_ms).toBeGreaterThanOrEqual(0);
  });

  test("links to the URL that arrived when the hosted page is slow to load", async () => {
    const { request, resolvers } = pendingRequests();
    act(() => root.render(<Harness request={request} navigate={() => {}} />));
    act(() => upgradeButton()?.click());

    await act(async () => resolvers[0]?.("https://pay.test/c/1"));
    act(() => jest.advanceTimersByTime(CHECKOUT_SLOW_MS));

    const link = [...container.querySelectorAll("a")].find(
      (a) => a.textContent === "Open checkout",
    );
    expect(link?.getAttribute("href")).toBe("https://pay.test/c/1");
    expect(resolvers).toHaveLength(1);
  });

  test("a failed request shows the error with a retry and records the failure", async () => {
    const { request, resolvers, rejecters } = pendingRequests();
    const navigated: string[] = [];
    act(() => root.render(<Harness request={request} navigate={(url) => navigated.push(url)} />));
    act(() => upgradeButton()?.click());

    await act(async () => rejecters[0]?.(new Error("Our payment provider is unavailable.")));

    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "Our payment provider is unavailable.",
    );
    expect(trackEvent).toHaveBeenCalledWith(events.POSTHOG_EVENTS.CHECKOUT_REDIRECT_FAILED, {
      plan: "pro",
      interval: "monthly",
      reason: "request_error",
      retried: false,
    });
    // The error stays put: no "still opening" state turns up behind it.
    act(() => jest.advanceTimersByTime(CHECKOUT_SLOW_MS));
    expect(container.textContent).not.toContain("Still opening…");

    act(() => buttonNamed("Try again")?.click());
    expect(container.textContent).toContain("Opening secure checkout");
    await act(async () => resolvers[1]?.("https://pay.test/c/2"));

    expect(navigated).toEqual(["https://pay.test/c/2"]);
    expect(flushTrackEvent.mock.calls[0]?.[1]).toMatchObject({ retried: true });
  });

  test("Back to plans leaves a failed checkout", async () => {
    const { request, rejecters } = pendingRequests();
    act(() => root.render(<Harness request={request} navigate={() => {}} />));
    act(() => upgradeButton()?.click());
    await act(async () => rejecters[0]?.(new Error("Unavailable")));

    act(() => buttonNamed("Back to plans")?.click());

    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.textContent).not.toContain("Opening secure checkout");
  });

  test("records a redirect that hasn't left the page after 8 s", async () => {
    const { request, resolvers } = pendingRequests();
    act(() => root.render(<Harness request={request} navigate={() => {}} />));
    act(() => upgradeButton()?.click());
    await act(async () => resolvers[0]?.("https://pay.test/c/1"));

    act(() => jest.advanceTimersByTime(CHECKOUT_SLOW_MS));

    expect(trackEvent).toHaveBeenCalledTimes(1);
    expect(trackEvent).toHaveBeenCalledWith(events.POSTHOG_EVENTS.CHECKOUT_REDIRECT_FAILED, {
      plan: "pro",
      interval: "monthly",
      reason: "stalled",
      retried: false,
    });
  });

  test("hands checkout_redirected to PostHog before leaving", async () => {
    let flushed: () => void = () => {};
    flushTrackEvent.mockImplementation(() => new Promise<void>((resolve) => (flushed = resolve)));
    const { request, resolvers } = pendingRequests();
    const navigated: string[] = [];
    act(() => root.render(<Harness request={request} navigate={(url) => navigated.push(url)} />));
    act(() => upgradeButton()?.click());

    await act(async () => resolvers[0]?.("https://pay.test/c/1"));
    expect(navigated).toEqual([]);

    await act(async () => flushed());
    expect(navigated).toEqual(["https://pay.test/c/1"]);
  });
});
