// Account-notice wording that phishing pages put on user-hosted text (bio page titles, headings,
// text blocks) to pose as a mail provider or bank. Text is lowercased and punctuation becomes a
// space before matching, so "Sign-In", "E-mail" and "WEBMAIL" all reach the same patterns.

// One of these alone is a notice, not something a creator page says.
const STRONG_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "webmail", pattern: /\bweb ?mail\b/ },
  { label: "verify account", pattern: /\bverify (your |the )?(e ?mail )?account\b/ },
  { label: "account verification", pattern: /\baccount (re ?)?verification\b/ },
  {
    label: "mailbox notice",
    pattern: /\bmailbox (is )?(full|quota|upgrade|storage|deactivation)\b/,
  },
  {
    label: "account notice",
    pattern:
      /\b(e ?mail|mailbox|account) (upgrade|deactivation|suspension|termination|has been (suspended|locked|disabled))\b/,
  },
  {
    label: "credential request",
    pattern: /\bconfirm (your )?(password|credentials|login details|identity)\b/,
  },
  {
    label: "credential request",
    pattern:
      /\b(update|validate|verify) (your )?(e ?mail|password|login|billing) (details|information|info)\b/,
  },
];

// Ordinary on their own ("Sign in to my course"); two different ones together read as a notice,
// e.g. "Important update for all <provider> email customers".
const WEAK_PATTERNS: { label: string; pattern: RegExp }[] = [
  { label: "sign-in", pattern: /\b(sign ?in|log ?in)\b/ },
  { label: "password", pattern: /\bpasswords?\b/ },
  {
    label: "mail provider",
    pattern: /\b(e ?mail (customers?|users?|subscribers?|service)|mail service)\b/,
  },
  { label: "urgent notice", pattern: /\b((important|urgent) (update|notice)|action required)\b/ },
  { label: "verify", pattern: /\bverif(y|ication)\b/ },
  { label: "security alert", pattern: /\b(security alert|(unusual|suspicious) activity)\b/ },
];

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Returns what made the texts read as an account or sign-in notice (for logs), or null. The texts
 * are judged together, since a page's heading and text block are read together.
 */
export function findImpersonationText(texts: (string | null | undefined)[]): string | null {
  const joined = normalize(texts.filter(Boolean).join(" "));
  if (!joined) return null;

  const strong = STRONG_PATTERNS.find(({ pattern }) => pattern.test(joined));
  if (strong) return strong.label;

  const weak = new Set(
    WEAK_PATTERNS.filter(({ pattern }) => pattern.test(joined)).map(({ label }) => label),
  );
  return weak.size >= 2 ? [...weak].join(" + ") : null;
}
