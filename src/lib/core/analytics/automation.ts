/** What the dashboard's Human clicks cards count. */
export const HUMAN_CLICKS_DESCRIPTION =
  "Clicks from browsers and apps. Requests from scripts, HTTP clients and headless browsers are not included.";

export type AutomationReason = "no_user_agent" | "http_client" | "headless" | "unparsed_ua";

// HTTP client libraries and API tools. Matched case-insensitively against the raw user agent.
const HTTP_CLIENT_TOKENS = [
  "curl/",
  "wget/",
  "python-requests",
  "python-urllib",
  "aiohttp",
  "httpx",
  "go-http-client",
  "node-fetch",
  "axios/",
  "undici",
  "okhttp",
  "java/",
  "apache-httpclient",
  "libwww-perl",
  "postmanruntime",
  "insomnia",
];

const HEADLESS_TOKENS = ["headlesschrome", "phantomjs", "puppeteer", "playwright", "selenium"];

/**
 * Why a click looks automated, or null for a browser or app. Only high-confidence signals count:
 * the referrer never does, and in-app browsers and WebViews are people. `userAgent` is undefined
 * for queue messages from before the user agent was sent; the parsed fields still apply.
 */
export function classifyAutomation(input: {
  userAgent: string | undefined;
  browser: string;
  os: string;
}): AutomationReason | null {
  const { userAgent, browser, os } = input;
  if (userAgent === "") return "no_user_agent";
  const ua = userAgent?.toLowerCase() ?? "";
  if (HTTP_CLIENT_TOKENS.some((token) => ua.includes(token))) return "http_client";
  if (browser === "Chrome Headless" || HEADLESS_TOKENS.some((token) => ua.includes(token))) {
    return "headless";
  }
  if (browser === "Unknown" && os === "Unknown") return "unparsed_ua";
  return null;
}
