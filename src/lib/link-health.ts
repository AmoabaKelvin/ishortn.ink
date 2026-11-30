/** Why a destination check got no usable HTTP response (stored in LinkHealth.lastError). */
export type LinkHealthError =
  | "dns_failure"
  | "timeout"
  | "tls_error"
  | "connection_failed"
  | "too_many_redirects";

const ERROR_LABELS = new Map(
  Object.entries({
    dns_failure: "DNS lookup failed",
    timeout: "Timed out",
    tls_error: "TLS/SSL error",
    connection_failed: "Connection failed",
    too_many_redirects: "Too many redirects",
  } satisfies Record<LinkHealthError, string>),
);

const STATUS_LABELS = new Map([
  [404, "Not Found"],
  [410, "Gone"],
  [500, "Server error"],
  [502, "Bad gateway"],
  [503, "Service unavailable"],
  [504, "Gateway timeout"],
]);

/** "404 Not Found", "DNS lookup failed": what the last failed check saw, for badges and emails. */
export function describeLinkHealth(status: number | null, error: string | null): string {
  const errorLabel = error ? ERROR_LABELS.get(error) : undefined;
  if (errorLabel) return errorLabel;
  if (status === null) return "Unreachable";
  const label = STATUS_LABELS.get(status) ?? (status >= 500 ? "Server error" : null);
  return label ? `${status} ${label}` : `HTTP ${status}`;
}

/**
 * The fragment on an email's "Fix destination" button, read by the dashboard to open that link's
 * edit view. A fragment because the button is a fixed tracked short link: browsers carry a
 * fragment across a redirect whose Location has none, and the redirect drops query strings.
 * `search` is the alias, so the links list shows the row even when it isn't on the first page.
 */
export function editLinkHash(linkId: number, search?: string | null): string {
  const params = new URLSearchParams({ edit: String(linkId) });
  if (search) params.set("search", search);
  return `#${params.toString()}`;
}

/** The link id and search from an `editLinkHash` fragment, or null for any other hash. */
export function parseEditLinkHash(hash: string): { linkId: number; search: string | null } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const edit = params.get("edit");
  if (!edit || !/^\d+$/.test(edit)) return null;
  const linkId = Number(edit);
  if (!Number.isSafeInteger(linkId) || linkId <= 0) return null;
  return { linkId, search: params.get("search") || null };
}
