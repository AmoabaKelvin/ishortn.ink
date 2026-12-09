import { LAUNCH_STRIP } from "@/lib/billing/promo";

export const LAUNCH_STRIP_DISMISS_KEY = "ph-launch-2026-dismissed";
export const LAUNCH_STRIP_ATTRIBUTE = "data-launch-strip";

/**
 * Inline script that runs before first paint and marks `<html>` when the strip should show. The
 * strip is server-rendered hidden and revealed by CSS, so it never shifts the page after paint.
 * The decision stays in the browser: marketing pages are cached for up to an hour, so a
 * server-side clock could show the strip late or keep it after the window.
 */
export function buildLaunchStripScript(
  range: { startsAt: string; endsAt: string } = LAUNCH_STRIP,
): string {
  const startsAt = Date.parse(range.startsAt);
  const endsAt = Date.parse(range.endsAt);
  const key = JSON.stringify(LAUNCH_STRIP_DISMISS_KEY);
  const attribute = JSON.stringify(LAUNCH_STRIP_ATTRIBUTE);
  // Unavailable storage (private mode) shows the strip, as dismissal can't be remembered anyway.
  return `(function(){var t=Date.now();if(t<${startsAt}||t>${endsAt})return;try{if(localStorage.getItem(${key})!==null)return}catch(e){}document.documentElement.setAttribute(${attribute},"")})()`;
}
