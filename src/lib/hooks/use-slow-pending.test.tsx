import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import { useSlowPending } from "./use-slow-pending";

import type { Root } from "react-dom/client";

const DELAY_MS = 30;
// The "stays quiet" case needs the timer not to fire during a short wait; a long delay keeps
// that true when the test runner is under load and timers fire late.
const LONG_DELAY_MS = 1000;

function Probe({ pending, delayMs = DELAY_MS }: { pending: boolean; delayMs?: number }) {
  return <p>{useSlowPending(pending, delayMs) ? "slow" : "quiet"}</p>;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let container: HTMLDivElement;
let root: Root;

beforeAll(() => {
  GlobalRegistrator.register();
  Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);
});

afterAll(async () => {
  Reflect.deleteProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT");
  await GlobalRegistrator.unregister();
});

beforeEach(() => {
  container = document.createElement("div");
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
});

describe("useSlowPending", () => {
  test("stays quiet while pending is shorter than the delay", async () => {
    act(() => root.render(<Probe pending delayMs={LONG_DELAY_MS} />));
    await act(() => wait(DELAY_MS));
    expect(container.textContent).toBe("quiet");
    act(() => root.render(<Probe pending={false} delayMs={LONG_DELAY_MS} />));
    await act(() => wait(DELAY_MS * 2));
    expect(container.textContent).toBe("quiet");
  });

  test("turns on after the delay and off as soon as pending ends", async () => {
    act(() => root.render(<Probe pending />));
    await act(() => wait(DELAY_MS * 2));
    expect(container.textContent).toBe("slow");
    act(() => root.render(<Probe pending={false} />));
    expect(container.textContent).toBe("quiet");
  });

  test("waits the full delay again on the next pending run", async () => {
    act(() => root.render(<Probe pending />));
    await act(() => wait(DELAY_MS * 2));
    act(() => root.render(<Probe pending={false} />));
    act(() => root.render(<Probe pending />));
    expect(container.textContent).toBe("quiet");
    await act(() => wait(DELAY_MS * 2));
    expect(container.textContent).toBe("slow");
  });

  test("never turns on while idle", async () => {
    act(() => root.render(<Probe pending={false} />));
    await act(() => wait(DELAY_MS * 2));
    expect(container.textContent).toBe("quiet");
  });
});
