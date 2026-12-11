import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "bun:test";

import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { act } from "react";
import { createRoot } from "react-dom/client";

import { useSlowPending } from "./use-slow-pending";

import type { Root } from "react-dom/client";

const DELAY_MS = 30;

function Probe({ pending }: { pending: boolean }) {
  return <p>{useSlowPending(pending, DELAY_MS) ? "slow" : "quiet"}</p>;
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
    act(() => root.render(<Probe pending />));
    await act(() => wait(DELAY_MS / 3));
    expect(container.textContent).toBe("quiet");
    act(() => root.render(<Probe pending={false} />));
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
