"use client";

import { IconX } from "@tabler/icons-react";

import { LAUNCH_STRIP_ATTRIBUTE, LAUNCH_STRIP_DISMISS_KEY } from "./launch-strip-script";

export function LaunchStripDismiss() {
  const dismiss = () => {
    try {
      window.localStorage.setItem(LAUNCH_STRIP_DISMISS_KEY, String(Date.now()));
    } catch {
      // Storage can be unavailable (private mode); the strip then hides for this page view only.
    }
    document.documentElement.removeAttribute(LAUNCH_STRIP_ATTRIBUTE);
  };

  return (
    <button
      type="button"
      onClick={dismiss}
      aria-label="Dismiss"
      className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-950/5 hover:text-neutral-900"
    >
      <IconX className="size-4" />
    </button>
  );
}
