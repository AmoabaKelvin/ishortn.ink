import { Paths } from "@/lib/constants/app";
import { qrZipBaseNames } from "@/lib/qr-generator/file-names";
import { defaultGeneratorState } from "@/lib/qr-generator/state";
import { colorHexToRgb } from "@/lib/qr-generator/utils";

import { parseUrl } from "../../_lib/parse-url";

import type { QRCodeGeneratorState } from "@/lib/qr-generator/types";

export const BULK_QR_MAX_ROWS = 500;
// Keeps each code at a version that still scans when printed a few centimetres wide.
export const BULK_QR_MAX_CONTENT_LENGTH = 900;
export const BULK_QR_MAX_FILE_BYTES = 2 * 1024 * 1024;
export const BULK_QR_PNG_SIZE = 1024;
export const BULK_QR_LIMIT_MESSAGE = `This tool makes up to ${BULK_QR_MAX_ROWS} codes at a time. Split the file, or use a CSV import in your iShortn account.`;
export const BULK_QR_DEFAULT_COLOR = "#000000";
export const LOW_CONTRAST_MESSAGE = "Low contrast: some phones may not read this code.";

// Shown as the textarea placeholder only; never encoded as the visitor's input.
export const SAMPLE_LIST = [
  "https://example.com/products/1",
  "https://example.com/products/2",
  "https://example.com/products/3",
];

export const BULK_QR_SIGNUP_HREF = `${Paths.Signup}?utm_source=ishortn_site&utm_medium=landing&utm_campaign=bulk-qr-generator&utm_content=cta`;

export const getBulkQrCtaHref = (signedIn: boolean | null): string =>
  signedIn ? "/dashboard" : BULK_QR_SIGNUP_HREF;

// The dashboard CSV import reads `url`, `alias` and `title`, so one file works in both.
const CONTENT_COLUMNS = ["url", "content", "link", "text", "data"];
const NAME_COLUMNS = ["name", "title", "alias"];

export type BulkQrKind = "link" | "text";
export type QrContent = { content: string; kind: BulkQrKind };

export type BulkQrCode = {
  /** The line (or spreadsheet row) the code came from, starting at 1. */
  line: number;
  /** File name without extension, unique within the batch. */
  name: string;
  /** What the code holds. */
  content: string;
  kind: BulkQrKind;
};

export type SkippedRow = { line: number; reason: string };

export type BulkQrBatch = {
  codes: BulkQrCode[];
  skipped: SkippedRow[];
  /** Set when the input has more codes than one batch allows; `codes` holds the first ones. */
  error: string | null;
};

type InputRow = { line: number; content: string; name: string };

/**
 * What a row encodes: http(s) links unchanged, text that looks like a domain ("example.com/menu")
 * as an https link, the same way the hero form reads it, and anything else as plain text.
 */
export const toQrContent = (input: string): QrContent => {
  if (/^https?:\/\//i.test(input)) return { content: input, kind: "link" };
  // "@" would turn an email address into a URL with a user name.
  if (!/[\s@]/.test(input)) {
    const parsed = parseUrl(input);
    if (parsed.ok && /\.(?:[a-z]{2,}|xn--[a-z\d-]+)$/i.test(new URL(parsed.url).hostname)) {
      return { content: parsed.url, kind: "link" };
    }
  }
  return { content: input, kind: "text" };
};

const toBatch = (rows: InputRow[]): BulkQrBatch => {
  const kept: (InputRow & { kind: BulkQrKind })[] = [];
  const skipped: SkippedRow[] = [];
  for (const row of rows) {
    if (!row.content) {
      skipped.push({ line: row.line, reason: "Empty" });
    } else if (row.content.length > BULK_QR_MAX_CONTENT_LENGTH) {
      skipped.push({
        line: row.line,
        reason: `Longer than ${BULK_QR_MAX_CONTENT_LENGTH} characters`,
      });
    } else {
      kept.push({ ...row, ...toQrContent(row.content) });
    }
  }

  const codes = kept.slice(0, BULK_QR_MAX_ROWS);
  // Rows without a name are named by their line number.
  const names = qrZipBaseNames(codes.map((code) => ({ alias: code.name, title: `${code.line}` })));
  return {
    codes: codes.map((code, i) => ({
      line: code.line,
      name: names[i]!,
      content: code.content,
      kind: code.kind,
    })),
    skipped,
    error: kept.length > BULK_QR_MAX_ROWS ? BULK_QR_LIMIT_MESSAGE : null,
  };
};

/** One code per non-blank line. */
export const parseList = (text: string): BulkQrBatch =>
  toBatch(
    text.split(/\r\n|\r|\n/).flatMap((value, i) => {
      const content = value.trim();
      return content ? [{ line: i + 1, content, name: "" }] : [];
    }),
  );

/**
 * RFC 4180 records: quoted cells may hold commas, quotes ("") and line breaks; CRLF, LF and a UTF-8
 * BOM are accepted. Excel in locales with a decimal comma saves semicolons, so a header row with
 * semicolons and no commas switches the delimiter.
 */
export const parseCsv = (input: string): string[][] => {
  const text = input.replace(/^\uFEFF/, "");
  const firstLine = text.slice(0, text.search(/\r|\n|$/));
  const delimiter = !firstLine.includes(",") && firstLine.includes(";") ? ";" : ",";
  const records: string[][] = [];
  let record: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = false;
    } else if (char === '"' && cell === "") {
      quoted = true;
    } else if (char === delimiter) {
      record.push(cell);
      cell = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      record.push(cell);
      records.push(record);
      record = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell !== "" || record.length > 0) {
    record.push(cell);
    records.push(record);
  }
  return records;
};

const findColumn = (header: string[], names: string[]) => {
  for (const name of names) {
    const index = header.indexOf(name);
    if (index !== -1) return index;
  }
  return -1;
};

/**
 * Codes from a CSV file. The content comes from the `url` column (or `content`, `link`, `text`,
 * `data`), the file name from `name`, `title` or `alias`; headers match in any case. Without a
 * recognised content column the first other column is used, and a first row whose first cell is
 * a link is read as data rather than a header. Line numbers are spreadsheet rows.
 */
export const parseCsvFile = (text: string): BulkQrBatch => {
  const records = parseCsv(text);
  const first = records[0] ?? [];
  const header = first.map((cell) => cell.trim().toLowerCase());
  const nameIndex = findColumn(header, NAME_COLUMNS);
  let contentIndex = findColumn(header, CONTENT_COLUMNS);
  const hasHeader =
    contentIndex !== -1 || nameIndex !== -1 || toQrContent(first[0]?.trim() ?? "").kind === "text";
  if (contentIndex === -1) contentIndex = nameIndex === 0 ? 1 : 0;

  const rows = records.flatMap((record, index) => {
    if (hasHeader && index === 0) return [];
    // Blank rows are ignored; they're kept until here so line numbers match the spreadsheet.
    if (record.every((cell) => cell.trim() === "")) return [];
    return [
      {
        line: index + 1,
        content: record[contentIndex]?.trim() ?? "",
        name: nameIndex === -1 ? "" : (record[nameIndex]?.trim() ?? ""),
      },
    ];
  });
  return toBatch(rows);
};

const csvCell = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;

/** index.csv for the ZIP: every file next to the content its code holds. */
export const indexCsv = (codes: BulkQrCode[]): string =>
  // The BOM makes Excel read the file as UTF-8.
  `\uFEFF${[
    "file,content",
    ...codes.flatMap((code) =>
      ["png", "svg"].map(
        (extension) => `${csvCell(`${code.name}.${extension}`)},${csvCell(code.content)}`,
      ),
    ),
  ].join("\r\n")}\r\n`;

const channel = (value: number) => {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** WCAG contrast ratio of a #rrggbb colour against white; null for anything else. */
export const contrastWithWhite = (hex: string): number | null => {
  const rgb = colorHexToRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(channel);
  const luminance = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  return 1.05 / (luminance + 0.05);
};

export const isLowContrast = (hex: string) => (contrastWithWhite(hex) ?? 21) < 3;

export const LOGO_TYPES = ["image/png", "image/jpeg"];

/** Why a logo can't be used, or null when it can. */
export const logoError = (file: { type: string; size: number }): string | null => {
  if (!LOGO_TYPES.includes(file.type)) return "Choose a PNG or JPEG logo.";
  if (file.size > BULK_QR_MAX_FILE_BYTES) return "Choose a logo under 2 MB.";
  return null;
};

/**
 * Generator state for one code: plain square modules on white with a 4-module quiet zone. A logo
 * uses the dashboard's defaults (25% of the code, 4px padding) and switches the code to error
 * correction level H, as the dashboard renderer does.
 */
export const bulkQrState = (
  content: string,
  darkColor: string,
  logoImage?: string,
): QRCodeGeneratorState => ({
  ...defaultGeneratorState(),
  text: content,
  seed: 0,
  margin: 4,
  pixelStyle: "square",
  markerFrame: "square",
  markerCenter: "square",
  darkColor,
  lightColor: "#ffffff",
  logoImage,
});
