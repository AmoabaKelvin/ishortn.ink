import { LaunchStripDismiss } from "./launch-strip-dismiss";
import { buildLaunchStripScript } from "./launch-strip-script";

const script = buildLaunchStripScript();

/**
 * Dismissible Product Hunt launch-day strip above the marketing header. Always server-rendered and
 * hidden by `.launch-strip` in site.css until the inline script marks `<html>`.
 */
export function LaunchStrip() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: script }} />
      <div className="launch-strip relative border-b border-neutral-950/[0.07] bg-white px-12 py-2 text-center text-sm text-neutral-600">
        <p className="text-pretty">
          We're on Product Hunt today.{" "}
          <a
            href="https://ishortn.ink/ph26-strip"
            target="_blank"
            rel="noopener"
            className="font-medium text-neutral-900 underline decoration-neutral-950/20 underline-offset-4 hover:decoration-neutral-900"
          >
            Come say hi<span className="sr-only"> (opens in a new tab)</span>
          </a>
          , and use code <span className="font-medium text-neutral-900">PRODUCTHUNT20</span> for 20%
          off your first year.
        </p>
        <LaunchStripDismiss />
      </div>
    </>
  );
}
