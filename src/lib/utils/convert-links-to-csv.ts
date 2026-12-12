import type { RouterOutputs } from "@/trpc/shared";
type LinkExportData = RouterOutputs["link"]["exportUserLinks"][number];

// `url`, `alias`, `domain`, `name` and `note` match the bulk importer's columns, so the file
// re-imports as-is.
const CSV_HEADERS = [
  "createdAt",
  "type",
  "shortUrl",
  "url",
  "alias",
  "domain",
  "name",
  "note",
  "folder",
  "tags",
  "disabled",
  "blocked",
  "archived",
  "clicks",
] as const;

// RFC 4180: quote any field holding a delimiter, quote or line break, and double inner quotes.
const escapeCsvField = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

const formatCsvValue = (value: LinkExportData[(typeof CSV_HEADERS)[number]]) => {
  if (value instanceof Date) return value.toISOString();
  if (value === null) return "";
  if (Array.isArray(value)) return escapeCsvField(value.join(", "));
  return escapeCsvField(String(value));
};

export const convertDataToCSV = (data: LinkExportData[]) => {
  const lines = data.map((row) =>
    CSV_HEADERS.map((header) => formatCsvValue(row[header])).join(","),
  );

  return [CSV_HEADERS.join(","), ...lines].join("\r\n") + "\r\n";
};
