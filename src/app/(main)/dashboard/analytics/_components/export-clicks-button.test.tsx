import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  spyOn,
  test,
} from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import * as events from "@/lib/analytics/events";

import { LockedExportButton } from "./export-clicks-button";

import type { Root } from "react-dom/client";

let container: HTMLDivElement;
let root: Root;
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
  trackEvent = spyOn(events, "trackEvent").mockImplementation(() => {});
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  trackEvent.mockRestore();
});

const shownSources = () =>
  trackEvent.mock.calls
    .filter(([name]) => name === events.POSTHOG_EVENTS.UPGRADE_PROMPT_SHOWN)
    .map(([, properties]) => properties?.source);

describe("LockedExportButton", () => {
  test("records no impression on render, one once its tooltip opens", () => {
    act(() => root.render(<LockedExportButton />));
    expect(shownSources()).toEqual([]);

    const trigger = container.querySelector("a");
    expect(trigger?.getAttribute("href")).toBe(
      "/dashboard/pricing?highlight=pro&source=analytics_export",
    );
    act(() => trigger?.focus());
    expect(shownSources()).toEqual(["analytics_export"]);

    act(() => trigger?.blur());
    act(() => trigger?.focus());
    expect(shownSources()).toEqual(["analytics_export"]);
  });
});
