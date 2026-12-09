import { describe, expect, test } from "bun:test";

import { afterLoad, startOnFirst } from "./posthog-start";

const EVENTS = ["pointerdown", "keydown", "touchstart", "scroll"];

function setup(readyState: DocumentReadyState = "loading") {
  const target = new EventTarget();
  let starts = 0;
  const timers: (() => void)[] = [];
  const cancel = startOnFirst(
    target,
    EVENTS,
    // As posthog.ts waits on marketing pages: after load, then a delay (idle folded in here).
    (fire) => afterLoad(target, readyState, () => timers.push(fire)),
    () => {
      starts += 1;
    },
  );
  return { target, cancel, timers, starts: () => starts };
}

describe("startOnFirst", () => {
  for (const type of EVENTS) {
    test(`starts on the first ${type}`, () => {
      const { target, starts } = setup();
      target.dispatchEvent(new Event(type));
      expect(starts()).toBe(1);
    });
  }

  test("does not start before an interaction or the load delay", () => {
    const { target, timers, starts } = setup();
    target.dispatchEvent(new Event("mousemove"));
    expect(timers).toHaveLength(0);
    expect(starts()).toBe(0);
  });

  test("starts once the delay after load has passed", () => {
    const { target, timers, starts } = setup();
    target.dispatchEvent(new Event("load"));
    expect(timers).toHaveLength(1);
    expect(starts()).toBe(0);
    timers[0]!();
    expect(starts()).toBe(1);
  });

  test("counts the delay from now when the document has already loaded", () => {
    const { timers, starts } = setup("complete");
    expect(timers).toHaveLength(1);
    timers[0]!();
    expect(starts()).toBe(1);
  });

  test("starts only once, whatever comes after the first trigger", () => {
    const { target, timers, starts } = setup("complete");
    target.dispatchEvent(new Event("scroll"));
    target.dispatchEvent(new Event("pointerdown"));
    target.dispatchEvent(new Event("keydown"));
    timers[0]!();
    expect(starts()).toBe(1);
  });

  test("never starts once cancelled", () => {
    const { target, timers, cancel, starts } = setup("complete");
    cancel();
    target.dispatchEvent(new Event("pointerdown"));
    timers[0]!();
    expect(starts()).toBe(0);
  });
});
