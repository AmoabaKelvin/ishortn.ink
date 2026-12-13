import { logger } from "@/lib/logger";
import { runBackgroundTask } from "@/lib/utils/background";
import { INVALID_URL_MESSAGE } from "@/lib/utils/destination-url";
import { detectPhishingLink } from "@/server/api/routers/ai/ai.service";
import { scrapePageForSafetyCheck } from "@/server/lib/metadata";

import { checkBlocklist } from "./blocklist";
import { checkGoogleSafeBrowsing } from "./google-safe-browsing";
import { INVALID_URL_REASON, runHeuristicChecks } from "./heuristics";
import { findLookalikeBrand } from "./lookalike-host";
import { PAYING_NOTE } from "./rescan/utils";
import {
  INVALID_URL_OUTCOME,
  UrlSafetyError,
  type SafetyOutcome,
  type SafetyRejectionOutcome,
} from "./safety-error";
import { isSharedHostTenant } from "./shared-hosts";
import { hasSafeVerdict, storeSafeVerdict } from "./verdict-cache";
import { checkGoogleWebRisk } from "./web-risk";
import { isWellKnownHost } from "./well-known-hosts";

import type { Plan } from "@/lib/billing/plans";
import type { PageSignals, ScrapedPage } from "@/server/lib/metadata";
import type { ServerTiming } from "@/server/lib/server-timing";

const log = logger.child({ component: "phishing" });

/** Milliseconds spent in each safety step, logged so regressions show up. */
type SafetyTimings = Partial<
  Record<"deterministicMs" | "safeBrowsingMs" | "verdictCacheMs" | "scrapeMs" | "llmMs", number>
>;

/** Server-Timing metric name for each safety step. */
const SERVER_TIMING_STEPS: ReadonlyArray<readonly [keyof SafetyTimings, string]> = [
  ["deterministicMs", "deterministic"],
  ["safeBrowsingMs", "safebrowsing"],
  ["verdictCacheMs", "verdictcache"],
  ["scrapeMs", "scrape"],
  ["llmMs", "llm"],
];

type CheckResult = {
  blocked: boolean;
  /** Internal/admin-facing reason with technical details */
  reason: string;
  /** User-facing message — safe to show in toasts/UI */
  userMessage: string;
};

export const USER_MSG_UNSAFE =
  "This URL has been flagged as potentially unsafe and cannot be shortened. If you believe this is a mistake, please contact support.";

const USER_MSG_BLOCKLISTED =
  "This URL belongs to a domain that has been blocked. If you believe this is a mistake, please contact support.";

const USER_MSG_SUSPICIOUS =
  "This URL looks suspicious and cannot be shortened. Please double-check the URL and try again, or contact support if you believe this is an error.";

/** The lookups behind runPreLLMChecks; tests pass fakes. */
export type PreLLMCheckDeps = {
  blocklist?: typeof checkBlocklist;
  safeBrowsing?: typeof checkGoogleSafeBrowsing;
  webRisk?: typeof checkGoogleWebRisk;
};

/**
 * Runs all pre-LLM checks: heuristics, the blocklist, Google Safe Browsing and Web Risk
 * (fallback). Call this before the existing LLM-based phishing detection.
 */
export async function runPreLLMChecks(
  url: string,
  timings: SafetyTimings = {},
  deps: PreLLMCheckDeps = {},
): Promise<CheckResult> {
  const {
    blocklist = checkBlocklist,
    safeBrowsing = checkGoogleSafeBrowsing,
    webRisk = checkGoogleWebRisk,
  } = deps;

  // Layer 1a: Heuristic pattern checks (synchronous, instant)
  const heuristicResult = runHeuristicChecks(url);
  if (heuristicResult.blocked) {
    // An unparseable URL is a typo, not a phishing signal.
    return {
      ...heuristicResult,
      userMessage:
        heuristicResult.reason === INVALID_URL_REASON ? INVALID_URL_MESSAGE : USER_MSG_SUSPICIOUS,
    };
  }

  // Layer 1b and 2: the blocklist query and the Safe Browsing call are independent, so they run
  // together. Safe Browsing never rejects, so leaving it unawaited on a blocklist hit is safe.
  const started = Date.now();
  const safeBrowsingResultPromise = safeBrowsing(url).then((result) => {
    timings.safeBrowsingMs = Date.now() - started;
    return result;
  });

  // A blocklist hit wins over whatever Safe Browsing says.
  const blocklistResult = await blocklist(url);
  timings.deterministicMs = Date.now() - started;
  if (blocklistResult.blocked) {
    return { ...blocklistResult, userMessage: USER_MSG_BLOCKLISTED };
  }

  const safeBrowsingResult = await safeBrowsingResultPromise;
  if (safeBrowsingResult.status === "unsafe") {
    return {
      blocked: true,
      reason: `Google Safe Browsing flagged this URL: ${safeBrowsingResult.threats.join(", ")}`,
      userMessage: USER_MSG_UNSAFE,
    };
  }

  // Layer 2b: Google Web Risk API (fallback when Safe Browsing is unavailable or errors)
  if (safeBrowsingResult.status === "error") {
    const webRiskResult = await webRisk(url);
    timings.safeBrowsingMs = Date.now() - started;

    if (webRiskResult.status === "unsafe") {
      return {
        blocked: true,
        reason: `Google Web Risk flagged this URL: ${webRiskResult.threats.join(", ")}`,
        userMessage: USER_MSG_UNSAFE,
      };
    }

    // Both failed — fail open, let the LLM check handle it
    if (webRiskResult.status === "error") {
      log.warn({ url }, "both Safe Browsing and Web Risk failed");
    }
  }

  return { blocked: false, reason: "", userMessage: "" };
}

/** What the LLM step needs, prepared while the pre-LLM checks run. Never rejects. */
type LLMInput =
  | { kind: "well-known" }
  | { kind: "cached" }
  | { kind: "heuristic-block" }
  | { kind: "scraped"; page: ScrapedPage }
  | { kind: "scrape-failed"; error: unknown };

/** The account a link is created for; the credential-form rule treats new free accounts strictly. */
export type SafetyAccount = {
  plan: Plan;
  isTeam: boolean;
  /** Loaded only when a rule needs the account's age. */
  createdAt: () => Promise<Date | null>;
};

/** Work the caller records against the link once it exists (see `recordSafetyFollowUp`). */
export type SafetyFollowUp =
  | { kind: "review"; reason: string; details: string }
  | { kind: "recheck"; reason: "unverified-challenge" | "scrape-failed" | "llm-failed" };

export type UrlSafetyResult = {
  outcome: string;
  followUp?: SafetyFollowUp;
  /**
   * Set when the page fetch or LLM call ran out of its budget before the write: the caller runs
   * `checkUrlWithLlm` with these arguments once the link exists (see `recordSafetyFollowUp`).
   */
  afterResponse?: { url: string; options: AfterResponseCheckOptions };
};

export type UrlSafetyDeps = {
  preChecks?: typeof runPreLLMChecks;
  /** `timeoutMs` is set before a write; otherwise the fetch's own limit applies. */
  scrape?: (url: string, timeoutMs?: number) => Promise<ScrapedPage>;
  detect?: typeof detectPhishingLink;
  readVerdict?: (url: string) => Promise<boolean>;
  /** Remembers a "not phishing" verdict; must not delay the response. */
  rememberVerdict?: (url: string) => void;
  now?: () => Date;
  /** Overrides the pre-write budgets; tests use short ones. */
  preWriteBudgetMs?: { scrape: number; llm: number };
};

export type UrlSafetyOptions = UrlSafetyDeps & { account?: SafetyAccount };

export type AfterResponseCheckOptions = Omit<UrlSafetyOptions, "preChecks"> & {
  account: SafetyAccount;
};

/**
 * How long a write waits for the page fetch and the LLM call. Past either, the link is created
 * and `checkUrlWithLlm` runs after the response with the full limits (8 s fetch, 10 s LLM with
 * retries), blocking a free account's link or flagging a paying one.
 */
export const PRE_WRITE_SCRAPE_BUDGET_MS = 3_000;
export const PRE_WRITE_LLM_BUDGET_MS = 3_000;

/** Rejects once `ms` pass; fakes ignore the timeout they are given, so the race enforces it. */
function withinBudget<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`exceeded the ${ms} ms budget`)), ms);
  });
  return Promise.race([promise, expired]).finally(() => clearTimeout(timer));
}

const NEW_ACCOUNT_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
export const CREDENTIAL_FORM_REASON = "phishing-check:credential-form";
export const LLM_CHECK_REASON = "phishing-check:llm";
export const LOOKALIKE_HOST_REASON = "phishing-check:lookalike-host";

function isPayingAccount(account: SafetyAccount): boolean {
  return account.isTeam || account.plan !== "free";
}

/** A destination host posing as a card, bank or payment brand (see `findLookalikeBrand`). */
function lookalikeHostDetails(url: string): string | null {
  let host: string;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  const brand = findLookalikeBrand(host);
  return brand
    ? `Host ${host} looks like a "${brand}" brand site but is not its official domain`
    : null;
}

async function prepareLLMInput(
  url: string,
  scrape: NonNullable<UrlSafetyDeps["scrape"]>,
  readVerdict: (url: string) => Promise<boolean>,
  timings: SafetyTimings,
  budgetMs?: number,
): Promise<LLMInput> {
  if (isWellKnownHost(url)) return { kind: "well-known" };
  // The pre-LLM checks will reject this URL; don't fetch it in the meantime.
  if (runHeuristicChecks(url).blocked) return { kind: "heuristic-block" };

  let started = Date.now();
  const cached = await readVerdict(url).catch(() => false);
  timings.verdictCacheMs = Date.now() - started;
  if (cached) return { kind: "cached" };

  started = Date.now();
  try {
    const page =
      budgetMs === undefined ? scrape(url) : withinBudget(scrape(url, budgetMs), budgetMs);
    return { kind: "scraped", page: await page };
  } catch (error) {
    return { kind: "scrape-failed", error };
  } finally {
    timings.scrapeMs = Date.now() - started;
  }
}

/**
 * A sign-in form (password plus email or username) on a tenant subdomain of a page builder or
 * free host. A password field alone is also how WordPress.com protected posts and password-locked
 * file shares ask for their password, so it isn't enough.
 */
export function credentialFormHost(signals: PageSignals): string | null {
  if (!signals.hasPasswordInput || !signals.hasEmailInput) return null;
  let host: string;
  try {
    host = new URL(signals.finalUrl).hostname;
  } catch {
    return null;
  }
  return isSharedHostTenant(host) ? host : null;
}

/** New free accounts are rejected outright; anyone else (or an unknown account) is reviewed. */
async function isNewFreeAccount(account: SafetyAccount | undefined, now: Date): Promise<boolean> {
  if (!account || account.isTeam || account.plan !== "free") return false;
  const createdAt = await account.createdAt();
  return createdAt !== null && now.getTime() - createdAt.getTime() < NEW_ACCOUNT_DAYS * DAY_MS;
}

const DEFERRED_CHECK_MIN_ACCOUNT_DAYS = 7;

/**
 * Whether a dashboard write may run the page rules and LLM after the response
 * (`assertUrlSafeFast` + `checkUrlWithLlmAfterResponse`) instead of before the insert. Paying and
 * team accounts may, and free accounts older than 7 days; nearly all phishing comes from newer
 * free accounts, so they (and free accounts of unknown age) keep the full check.
 */
export async function canDeferLlmCheck(account: SafetyAccount, now = new Date()): Promise<boolean> {
  if (account.isTeam || account.plan !== "free") return true;
  const createdAt = await account.createdAt();
  return (
    createdAt !== null &&
    now.getTime() - createdAt.getTime() >= DEFERRED_CHECK_MIN_ACCOUNT_DAYS * DAY_MS
  );
}

/** A URL the page rules or the LLM found unsafe, with what to record and show for it. */
type UnsafeVerdict = { reason: string; details: string; userMessage: string };

/**
 * What the page rules and the LLM made of a URL that passed the pre-LLM checks. `deferred`: the
 * pre-write fetch or LLM call failed or ran out of budget, so the after-response check must run.
 */
type PageVerdict =
  | { outcome: SafetyRejectionOutcome; unsafe: UnsafeVerdict; followUp?: undefined }
  | { outcome: string; unsafe?: undefined; followUp?: SafetyFollowUp; deferred?: boolean };

type PageCheckDeps = Required<Pick<UrlSafetyDeps, "detect" | "rememberVerdict" | "now">> & {
  account?: SafetyAccount;
};

/**
 * Layer 3: the page rules and LLM phishing detection on the page `prepareLLMInput` fetched. Fails
 * open: an outage in the metadata service or the LLM provider must not block link creation, but
 * always leaves a re-check. With `llmBudgetMs` (before a write) a failed fetch or LLM call is
 * `deferred` to the after-response check instead.
 */
async function checkPage(
  url: string,
  input: Exclude<LLMInput, { kind: "heuristic-block" }>,
  { detect, rememberVerdict, now, account }: PageCheckDeps,
  timings: SafetyTimings,
  llmBudgetMs?: number,
): Promise<PageVerdict> {
  if (input.kind === "well-known" || input.kind === "cached") return { outcome: input.kind };

  const preWrite = llmBudgetMs !== undefined;
  if (input.kind === "scrape-failed") {
    const followUp: SafetyFollowUp = { kind: "recheck", reason: "scrape-failed" };
    if (preWrite) {
      log.warn({ err: input.error, url }, "page fetch failed before the write, checking after it");
      return { outcome: "deferred-scrape", followUp, deferred: true };
    }
    log.warn({ err: input.error, url }, "page fetch failed, allowing link");
    return { outcome: "scrape-failed", followUp };
  }

  const { metadata, signals } = input.page;
  // A challenge or error page says nothing about the real page, so no verdict on it is cached.
  const unverified = signals.isChallenge || signals.status < 200 || signals.status >= 300;

  // Layer 3a: credential form on a page builder or free host (deterministic, before the LLM).
  let followUp: SafetyFollowUp | undefined;
  const formHost = credentialFormHost(signals);
  if (formHost) {
    if (await isNewFreeAccount(account, now())) {
      log.warn({ url, host: formHost }, "link blocked (credential form on shared host)");
      return {
        outcome: "blocked-credential-form",
        unsafe: {
          reason: CREDENTIAL_FORM_REASON,
          details: `Password form on shared host ${formHost} (new free account)`,
          userMessage: USER_MSG_SUSPICIOUS,
        },
      };
    }
    followUp = {
      kind: "review",
      reason: CREDENTIAL_FORM_REASON,
      details: `Password form on shared host ${formHost} (allowed for a paying, team or established account, review before blocking)`,
    };
  } else if (unverified) {
    followUp = { kind: "recheck", reason: "unverified-challenge" };
  }

  const llmStarted = Date.now();
  let phishingResult: { url: string; phishing: boolean };
  try {
    phishingResult = preWrite
      ? await withinBudget(
          detect(url, metadata, signals, { timeoutMs: llmBudgetMs, maxRetries: 0 }),
          llmBudgetMs,
        )
      : await detect(url, metadata, signals);
  } catch (error) {
    timings.llmMs = Date.now() - llmStarted;
    // A form or challenge follow-up already brings the link back; otherwise queue a re-check.
    const failedFollowUp: SafetyFollowUp = followUp ?? { kind: "recheck", reason: "llm-failed" };
    if (preWrite) {
      log.warn(
        { err: error, url },
        "LLM phishing check failed before the write, checking after it",
      );
      return { outcome: "deferred-llm", followUp: failedFollowUp, deferred: true };
    }
    log.warn({ err: error, url }, "LLM phishing check failed, allowing link");
    return { outcome: "llm-failed", followUp: failedFollowUp };
  }
  timings.llmMs = Date.now() - llmStarted;

  if (phishingResult.phishing) {
    return {
      outcome: "blocked-llm",
      unsafe: {
        reason: LLM_CHECK_REASON,
        details: `LLM phishing check flagged ${url}`,
        userMessage: USER_MSG_UNSAFE,
      },
    };
  }
  if (formHost) return { outcome: "flagged-credential-form", followUp };
  if (unverified) return { outcome: "unverified-challenge", followUp };

  // Only a completed "not phishing" verdict on the real page is cached; everything above returns
  // early, so a URL that is flagged or unverified is checked again next time.
  rememberVerdict(url);
  return { outcome: "allowed" };
}

/** Logs the per-step timings of one safety check and reports them to `serverTiming`. */
function safetyLogger(
  url: string,
  part: "full" | "fast" | "after-response",
  timings: SafetyTimings,
  serverTiming?: ServerTiming,
) {
  const started = Date.now();
  return (outcome: string) => {
    const totalMs = Date.now() - started;
    log.info({ url, part, outcome, totalMs, ...timings }, "url safety checked");
    if (serverTiming) {
      serverTiming.add("safety", totalMs, outcome);
      for (const [key, name] of SERVER_TIMING_STEPS) {
        const ms = timings[key];
        if (ms !== undefined) serverTiming.add(name, ms);
      }
    }
  };
}

function preLLMOutcome(reason: string): SafetyOutcome {
  return reason === INVALID_URL_REASON ? INVALID_URL_OUTCOME : "blocked-pre-llm";
}

function withDefaults(options: UrlSafetyOptions) {
  return {
    preChecks: options.preChecks ?? runPreLLMChecks,
    scrape:
      options.scrape ??
      ((target: string, timeoutMs?: number) =>
        scrapePageForSafetyCheck(target, undefined, timeoutMs)),
    detect: options.detect ?? detectPhishingLink,
    readVerdict: options.readVerdict ?? hasSafeVerdict,
    rememberVerdict:
      options.rememberVerdict ??
      ((safeUrl: string) => void runBackgroundTask(storeSafeVerdict(safeUrl))),
    now: options.now ?? (() => new Date()),
    account: options.account,
    budgetMs: options.preWriteBudgetMs ?? {
      scrape: PRE_WRITE_SCRAPE_BUDGET_MS,
      llm: PRE_WRITE_LLM_BUDGET_MS,
    },
  };
}

/**
 * Run the full URL safety pipeline (pre-LLM checks, page rules and LLM phishing detection) and
 * throw if the URL is unsafe. Call this from every link write path, passing the account, and hand
 * the result to `recordSafetyFollowUp` once the link exists.
 *
 * The pre-LLM checks always run. The scrape and LLM call are skipped for well-known hosts and
 * for URLs the LLM cleared in the last 24 h; the blocklist and Safe Browsing still cover those.
 * They get `PRE_WRITE_SCRAPE_BUDGET_MS` and `PRE_WRITE_LLM_BUDGET_MS`; past those, or if they
 * fail, the outcome is `deferred-scrape`/`deferred-llm` and `afterResponse` is set.
 * `serverTiming` receives `safety` (with the outcome) and the durations of the steps that finished.
 */
export async function assertUrlSafe(
  url: string,
  options: UrlSafetyOptions = {},
  serverTiming?: ServerTiming,
): Promise<UrlSafetyResult> {
  const deps = withDefaults(options);
  const timings: SafetyTimings = {};
  const done = safetyLogger(url, "full", timings, serverTiming);
  const reject = (outcome: SafetyOutcome, message: string): never => {
    done(outcome);
    throw new UrlSafetyError(outcome, url, message);
  };

  // The page fetch doesn't depend on the pre-LLM checks, so it runs alongside them. Its result
  // is discarded if they block the URL.
  const llmInput = prepareLLMInput(
    url,
    deps.scrape,
    deps.readVerdict,
    timings,
    deps.budgetMs.scrape,
  );

  // Layer 1 & 2: Deterministic checks + Google Safe Browsing / Web Risk
  const preLLMResult = await deps.preChecks(url, timings);
  if (preLLMResult.blocked) {
    log.warn({ url, reason: preLLMResult.reason }, "link blocked (pre-LLM)");
    return reject(preLLMOutcome(preLLMResult.reason), preLLMResult.userMessage);
  }

  // Free accounts can't create a lookalike link; anyone else (or an unknown account) gets it
  // flagged for review, unless the page rules below reject it outright.
  const lookalike = lookalikeHostDetails(url);
  if (lookalike && deps.account && !isPayingAccount(deps.account)) {
    log.warn({ url, reason: LOOKALIKE_HOST_REASON }, "link blocked (lookalike host)");
    return reject("blocked-lookalike-host", USER_MSG_SUSPICIOUS);
  }

  const input = await llmInput;
  // Only reachable if the pre-LLM checks skipped the heuristics; never let such a URL through.
  if (input.kind === "heuristic-block") return reject("blocked-heuristics", USER_MSG_SUSPICIOUS);

  const verdict = await checkPage(url, input, deps, timings, deps.budgetMs.llm);
  if (verdict.unsafe) return reject(verdict.outcome, verdict.unsafe.userMessage);
  // The after-response check would only flag a lookalike again, without fetching it.
  if (lookalike) {
    done("flagged-lookalike-host");
    return {
      outcome: "flagged-lookalike-host",
      followUp: {
        kind: "review",
        reason: LOOKALIKE_HOST_REASON,
        details: deps.account ? lookalike + PAYING_NOTE : lookalike,
      },
    };
  }
  done(verdict.outcome);
  // Without an account the re-check row alone brings the link back (the scheduled re-scan).
  const afterResponse =
    verdict.deferred && deps.account
      ? { url, options: { ...options, account: deps.account } }
      : undefined;
  return { outcome: verdict.outcome, followUp: verdict.followUp, afterResponse };
}

/**
 * The part of `assertUrlSafe` a link create waits for: heuristics, the blocklist and Safe
 * Browsing / Web Risk, which reject with the same messages. Pair it with
 * `checkUrlWithLlmAfterResponse` once the link exists, which runs the page rules and the LLM.
 */
export async function assertUrlSafeFast(
  url: string,
  options: Pick<UrlSafetyDeps, "preChecks"> = {},
  serverTiming?: ServerTiming,
): Promise<void> {
  const { preChecks = runPreLLMChecks } = options;
  const timings: SafetyTimings = {};
  const done = safetyLogger(url, "fast", timings, serverTiming);
  const preLLMResult = await preChecks(url, timings);
  if (preLLMResult.blocked) {
    log.warn({ url, reason: preLLMResult.reason }, "link blocked (pre-LLM)");
    const outcome = preLLMOutcome(preLLMResult.reason);
    done(outcome);
    throw new UrlSafetyError(outcome, url, preLLMResult.userMessage);
  }
  done("passed-fast");
}

/** What the after-response check leaves against a link: block it, or a `SafetyFollowUp`. */
export type SafetyAction = { kind: "block"; reason: string; details: string } | SafetyFollowUp;

/**
 * The page rules and LLM check of `assertUrlSafe`, for a link that already passed
 * `assertUrlSafeFast` and exists. Instead of rejecting, an unsafe URL becomes an action with the
 * re-scan's rules: free accounts are blocked, paying and team accounts flagged for review. A
 * failed scrape or LLM call leaves the link live.
 */
export async function checkUrlWithLlm(
  url: string,
  options: AfterResponseCheckOptions,
): Promise<SafetyAction | undefined> {
  const deps = withDefaults(options);
  const timings: SafetyTimings = {};
  const done = safetyLogger(url, "after-response", timings);
  const { account } = options;

  // Deterministic, so the page fetch and the LLM add nothing.
  const lookalike = lookalikeHostDetails(url);
  if (lookalike) {
    done("lookalike-host");
    return unsafeAction(url, account, LOOKALIKE_HOST_REASON, lookalike);
  }

  const input = await prepareLLMInput(url, deps.scrape, deps.readVerdict, timings);
  // The fast checks rejected this URL already, so no link exists for it.
  if (input.kind === "heuristic-block") {
    done("blocked-heuristics");
    return undefined;
  }

  const verdict = await checkPage(url, input, deps, timings);
  done(verdict.outcome);
  if (!verdict.unsafe) return verdict.followUp;

  return unsafeAction(url, account, verdict.unsafe.reason, verdict.unsafe.details);
}

function unsafeAction(
  url: string,
  account: SafetyAccount,
  reason: string,
  details: string,
): SafetyAction {
  if (isPayingAccount(account)) {
    log.warn({ url, reason }, "link flagged after creation (paying account)");
    return { kind: "review", reason, details: details + PAYING_NOTE };
  }
  log.warn({ url, reason }, "link blocked after creation");
  return { kind: "block", reason, details };
}
