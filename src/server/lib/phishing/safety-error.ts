import { TRPCError } from "@trpc/server";

/** The outcomes `assertUrlSafe` and `assertUrlSafeFast` reject a URL with. */
export const SAFETY_REJECTION_OUTCOMES = [
  "blocked-pre-llm",
  "blocked-lookalike-host",
  "blocked-heuristics",
  "blocked-credential-form",
  "blocked-llm",
] as const;

export type SafetyRejectionOutcome = (typeof SAFETY_REJECTION_OUTCOMES)[number];

/** The outcome for a URL that doesn't parse: a typo, not a phishing signal. */
export const INVALID_URL_OUTCOME = "invalid-url";

export type SafetyOutcome = SafetyRejectionOutcome | typeof INVALID_URL_OUTCOME;

function hostnameOf(url: string): string | null {
  try {
    return new URL(url).hostname || null;
  } catch {
    return null;
  }
}

/**
 * The BAD_REQUEST a URL safety check throws. Carries the outcome and the destination's hostname
 * (never the path or query) so link-creation failures can record what was refused, and the
 * outcome reaches the client (see `errorFormatter`) so it can offer a review request.
 */
export class UrlSafetyError extends TRPCError {
  readonly outcome: SafetyOutcome;
  readonly host: string | null;

  constructor(outcome: SafetyOutcome, url: string, message: string) {
    super({ code: "BAD_REQUEST", message });
    this.outcome = outcome;
    this.host = hostnameOf(url);
  }
}
