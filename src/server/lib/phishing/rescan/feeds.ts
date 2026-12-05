import { env } from "@/env.mjs";

import {
  type DomainAction,
  type FeedKind,
  type LinkIndex,
  matchFeedEntry,
  parsePhishTankCsvLine,
  parsePlainFeedLine,
  parseUrlhausCsvLine,
  type RescanMatch,
  type RescanSource,
} from "./utils";

type Feed = {
  source: RescanSource;
  kind: FeedKind;
  /** Null when the feed needs a key that isn't configured. */
  url: string | null;
  parseLine: (line: string) => string | null;
  /** Domain feeds only; see `decideMatch`. Defaults to `flag`. */
  domainAction?: DomainAction;
  /**
   * Expected response content type. PhishTank answers over-limit downloads with an HTML page, which
   * would otherwise parse as an empty feed.
   */
  contentType?: string;
};

// Feeds run to ~130k lines, so they're streamed line by line against the in-memory link index
// rather than loaded whole.
const FEED_TIMEOUT_MS = 120_000;

export function getFeeds(): Feed[] {
  const urlhausKey = env.URLHAUS_AUTH_KEY;
  return [
    {
      // CERT Polska's analyst-verified warning list, so its listings may block the host.
      source: "cert-polska",
      kind: "domain",
      url: "https://hole.cert.pl/domains/v2/domains.txt",
      parseLine: parsePlainFeedLine,
      domainAction: "block",
    },
    {
      // Keyless downloads are rate-limited (75 per 3 days), so this is fetched by full scans only.
      source: "phishtank",
      kind: "url",
      url: "https://data.phishtank.com/data/online-valid.csv",
      parseLine: parsePhishTankCsvLine,
      contentType: "text/csv",
    },
    {
      // abuse.ch retired the keyless text_online download; the keyed export carries a status column.
      source: "urlhaus",
      kind: "url",
      url: urlhausKey
        ? `https://urlhaus-api.abuse.ch/v2/files/exports/${encodeURIComponent(urlhausKey)}/recent.csv`
        : null,
      parseLine: parseUrlhausCsvLine,
    },
  ];
}

export async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffered = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffered += value;
    const lines = buffered.split("\n");
    buffered = lines.pop() ?? "";
    yield* lines;
  }
  if (buffered) yield buffered;
}

export type FeedScanResult = { entries: number; matches: RescanMatch[]; error?: string };

/**
 * Streams one feed and returns the links it matches. Lines are independent, so if the stream
 * breaks part-way the matches found so far are kept alongside the error.
 */
export async function scanFeed(feed: Feed, index: LinkIndex): Promise<FeedScanResult> {
  const result: FeedScanResult = { entries: 0, matches: [] };
  if (!feed.url) return { ...result, error: "not configured" };

  try {
    const response = await fetch(feed.url, {
      headers: { "User-Agent": "ishortn-phishing-rescan (+https://ishortn.ink)" },
      signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
    });
    if (!response.ok || !response.body) {
      return { ...result, error: `HTTP ${response.status}` };
    }
    const contentType = response.headers.get("content-type") ?? "";
    if (feed.contentType && !contentType.includes(feed.contentType)) {
      await response.body.cancel();
      return { ...result, error: `Unexpected content type: ${contentType || "none"}` };
    }

    for await (const line of readLines(response.body)) {
      const entry = feed.parseLine(line);
      if (!entry) continue;
      result.entries++;
      result.matches.push(
        ...matchFeedEntry(index, feed.source, feed.kind, entry, feed.domainAction),
      );
    }
    return result;
  } catch (error) {
    return { ...result, error: error instanceof Error ? error.message : "Unknown error" };
  }
}
