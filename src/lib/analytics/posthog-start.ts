// When posthog.ts starts loading posthog-js, kept apart from it so it can be tested without loading
// posthog-js. Listeners take the window (or any EventTarget) so tests can drive them.

type Target = Pick<EventTarget, "addEventListener" | "removeEventListener">;

/**
 * Calls `start` once, on the first of `events` on `target` or when `wait` calls back, whichever is
 * first, and removes the listeners when it does. Returns a cancel that removes them without
 * starting.
 */
export function startOnFirst(
  target: Target,
  events: readonly string[],
  wait: (fire: () => void) => void,
  start: () => void,
) {
  let done = false;
  const cancel = () => {
    done = true;
    for (const type of events) target.removeEventListener(type, fire, true);
  };
  function fire() {
    if (done) return;
    cancel();
    start();
  }
  for (const type of events) {
    target.addEventListener(type, fire, { capture: true, once: true, passive: true });
  }
  wait(fire);
  return cancel;
}

/** Calls `callback` once the document has loaded: now if it already has, else on `load`. */
export function afterLoad(target: Target, readyState: DocumentReadyState, callback: () => void) {
  if (readyState === "complete") callback();
  else target.addEventListener("load", callback, { once: true });
}
