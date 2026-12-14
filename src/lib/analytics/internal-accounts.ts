// Team and QA accounts. Their PostHog activity is marked or left out, and admin signup, checkout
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

/** Whether `email` belongs to an internal account; unknown emails count as external. */
export function isInternalEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const at = normalized.lastIndexOf("@");
  if (at === -1) return false;
  return (
    INTERNAL_EMAILS.has(normalized) ||
    INTERNAL_EMAIL_DOMAINS.has(normalized.slice(at + 1)) ||
    INTERNAL_EMAIL_PREFIXES.some((prefix) => normalized.startsWith(prefix))
  );
}
