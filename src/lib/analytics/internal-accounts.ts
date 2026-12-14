import { env } from "@/env.mjs";

// Team and QA accounts. Their PostHog activity is left out, and admin signup, checkout
// and conversion counts skip them (User.isInternal, set from these lists when the row is created).
// The hourly internal-accounts cron flags existing rows with the same lists (internalEmailCondition).
export const INTERNAL_EMAIL_PREFIXES: readonly string[] = [
  "ishortn-qa-",
  "ishortn-phqa-",
  "ishortn-smoke-",
];
export const INTERNAL_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  "euploading.com",
  "mail.ishortn.ink",
]);
export const INTERNAL_EMAILS: ReadonlySet<string> = new Set(["kelvin@ishortn.ink"]);

/**
 * INTERNAL_EMAILS from the environment: comma-separated, trimmed and lowercased. For internal
 * addresses that can't be listed in public code. Server-only, so the browser sees none of them.
 */
export function configuredInternalEmails(): string[] {
  // env.mjs throws when browser code reads a server variable.
  // eslint-disable-next-line anti-slop/no-runtime-typeof -- SSR guard
  if (typeof window !== "undefined" || !env.INTERNAL_EMAILS) return [];
  return env.INTERNAL_EMAILS.split(",").flatMap((email) => {
    const normalized = email.trim().toLowerCase();
    return normalized ? [normalized] : [];
  });
}

/** Whether `email` belongs to an internal account; unknown emails count as external. */
export function isInternalEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at === -1) return false;
  return (
    INTERNAL_EMAILS.has(normalized) ||
    configuredInternalEmails().includes(normalized) ||
    INTERNAL_EMAIL_DOMAINS.has(normalized.slice(at + 1)) ||
    INTERNAL_EMAIL_PREFIXES.some((prefix) => normalized.startsWith(prefix))
  );
}
