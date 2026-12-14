import { env } from "@/env.mjs";
import { isInternalEmail } from "@/lib/analytics/internal-accounts";
import { logger } from "@/lib/logger";
import { runBackgroundTask } from "@/lib/utils/background";

const log = logger.child({ component: "posthog-server" });

export type ServerEventName =
  | "checkout_started"
  | "checkout_failed"
  | "order_completed"
  | "extension_connected"
  | "extension_link_created"
  | "extension_limit_hit";

export type ServerEventUser = {
  id: string;
  email: string | null | undefined;
  /** User.isInternal, when the caller has the row; the email rules apply either way. */
  isInternal?: boolean | null;
};

/**
 * Sends one event to PostHog's capture endpoint after the response, under the user's id (the
 * same distinct id the browser identifies with). No-op when PostHog isn't configured or the user
 * has no email: every real account has one, so a missing email means no User row was found, which
 * only happens in test and local runs. Internal accounts' events carry `internal: true` and set
 * the same person property, so PostHog's internal-user filter can leave them out.
 */
export function captureServerEvent(
  user: ServerEventUser,
  event: ServerEventName,
  properties: Record<string, string | number | boolean> = {},
): void {
  const host = env.NEXT_PUBLIC_POSTHOG_HOST;
  const apiKey = env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!host || !apiKey || !user.email) return;
  const internal = Boolean(user.isInternal) || isInternalEmail(user.email);

  const send = fetch(new URL("/i/v0/e/", host), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      event,
      distinct_id: user.id,
      properties: {
        ...properties,
        $lib: "ishortn-server",
        ...(internal && { internal: true, $set: { internal: true } }),
      },
      timestamp: new Date().toISOString(),
    }),
    signal: AbortSignal.timeout(5000),
  }).then((response) => {
    if (!response.ok) log.warn({ event, status: response.status }, "posthog capture failed");
  });
  void runBackgroundTask(send).catch((err) => log.warn({ err, event }, "posthog capture failed"));
}
