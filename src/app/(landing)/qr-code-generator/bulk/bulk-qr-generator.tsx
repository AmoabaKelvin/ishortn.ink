"use client";

import {
  IconAlertCircle,
  IconAlertTriangle,
  IconDownload,
  IconFileSpreadsheet,
  IconPhoto,
  IconX,
} from "@tabler/icons-react";
import { useId, useMemo, useRef, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { buildQrZip } from "@/lib/qr-generator/export";
import { generateQRCodeSvg } from "@/lib/qr-generator/svg";
import { cn } from "@/lib/utils";

import {
  buttonClass,
  cardClass,
  fieldClass,
  h3Class,
  wellClass,
} from "../../_components/site-primitives";
import {
  BULK_QR_DEFAULT_COLOR,
  BULK_QR_MAX_FILE_BYTES,
  BULK_QR_PNG_SIZE,
  bulkQrState,
  indexCsv,
  isLowContrast,
  LOGO_TYPES,
  LOW_CONTRAST_MESSAGE,
  logoError,
  parseCsvFile,
  parseList,
  SAMPLE_LIST,
} from "./utils";

import type { BulkQrBatch, BulkQrCode } from "./utils";
import type { KeyboardEvent } from "react";

const TOOL = "bulk_qr_generator";
const NO_CODES: BulkQrCode[] = [];
const PREVIEW_ROWS = 10;
const SKIPPED_SHOWN = 20;
// The logo covers a quarter of a 1024px code. Redrawing it at this size keeps 500 SVGs, which
// each embed it, from holding hundreds of megabytes.
const LOGO_MAX_EDGE = 384;

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";
const hintClass = "mt-1.5 text-sm text-neutral-600";
// 44px tall on touch screens, the regular button height from sm up.
const touchTarget = "min-h-11 sm:min-h-0";

type Tab = "paste" | "csv";
const TABS: { value: Tab; label: string }[] = [
  { value: "paste", label: "Paste a list" },
  { value: "csv", label: "Upload CSV" },
];

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

const svgDataUri = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const saveBlob = (blob: Blob, fileName: string) => {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = fileName;
  a.click();
  // Revoke on the next tick so the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(href), 0);
};

const readDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });

/** The logo read in the browser and redrawn at most LOGO_MAX_EDGE pixels wide. */
const readLogo = async (file: File): Promise<string> => {
  const image = new Image();
  image.src = await readDataUrl(file);
  await image.decode();
  const scale = Math.min(1, LOGO_MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  // PNG keeps transparency; JPEG stays JPEG so photos don't grow.
  return file.type === "image/jpeg"
    ? canvas.toDataURL("image/jpeg", 0.92)
    : canvas.toDataURL("image/png");
};

export function BulkQrGenerator() {
  const [tab, setTab] = useState<Tab>("paste");
  const [list, setList] = useState("");
  const [csv, setCsv] = useState<{ fileName: string; batch: BulkQrBatch } | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [color, setColor] = useState(BULK_QR_DEFAULT_COLOR);
  const [logo, setLogo] = useState<{ fileName: string; dataUri: string } | null>(null);
  const [logoProblem, setLogoProblem] = useState<string | null>(null);
  const [drawn, setDrawn] = useState<number | null>(null);
  const [zipFailed, setZipFailed] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ paste: null, csv: null });
  const csvInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  const ids = {
    list: `${id}-list`,
    csv: `${id}-csv`,
    csvHint: `${id}-csv-hint`,
    color: `${id}-color`,
    colorHex: `${id}-color-hex`,
    logo: `${id}-logo`,
    status: `${id}-status`,
  };

  const listBatch = useMemo(() => parseList(list), [list]);
  const batch = tab === "paste" ? listBatch : (csv?.batch ?? null);
  const codes = batch?.codes ?? NO_CODES;
  const validColor = /^#[0-9a-f]{6}$/i.test(color) ? color : BULK_QR_DEFAULT_COLOR;
  const building = drawn !== null;
  const canDownload = codes.length > 0 && !batch?.error && !building;

  const previews = useMemo(
    () =>
      codes.slice(0, PREVIEW_ROWS).map((code) => ({
        ...code,
        // Small previews leave the logo out: it's unreadable at this size.
        src: svgDataUri(generateQRCodeSvg(bulkQrState(code.content, validColor))),
      })),
    [codes, validColor],
  );

  // The style preview: the first code, or the sample while there's no input.
  const stylePreview = useMemo(
    () =>
      svgDataUri(
        generateQRCodeSvg(
          bulkQrState(codes[0]?.content ?? SAMPLE_LIST[0]!, validColor, logo?.dataUri),
        ),
      ),
    [codes, validColor, logo],
  );

  const selectTab = (next: Tab) => {
    setTab(next);
    setZipFailed(false);
  };

  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = tab === "paste" ? "csv" : "paste";
    selectTab(next);
    tabRefs.current[next]?.focus();
  };

  const loadCsv = async (file: File | undefined) => {
    if (!file) return;
    setZipFailed(false);
    if (!/\.csv$/i.test(file.name)) {
      setCsvError(
        "Choose a .csv file. In Excel or Google Sheets, save or download the sheet as CSV.",
      );
      return;
    }
    if (file.size > BULK_QR_MAX_FILE_BYTES) {
      setCsvError("This file is larger than 2 MB. Split it into smaller files.");
      return;
    }
    try {
      setCsv({ fileName: file.name, batch: parseCsvFile(await file.text()) });
      setCsvError(null);
    } catch {
      setCsvError("This file couldn't be read. Save the sheet as CSV UTF-8 and try again.");
    }
  };

  const clearCsv = () => {
    setCsv(null);
    setCsvError(null);
    if (csvInputRef.current) csvInputRef.current.value = "";
  };

  const loadLogo = async (file: File | undefined) => {
    if (!file) return;
    const problem = logoError(file);
    if (problem) {
      setLogoProblem(problem);
      return;
    }
    try {
      setLogo({ fileName: file.name, dataUri: await readLogo(file) });
      setLogoProblem(null);
    } catch {
      setLogoProblem("This image couldn't be read. Try another PNG or JPEG.");
    }
  };

  const clearLogo = () => {
    setLogo(null);
    setLogoProblem(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const downloadZip = async () => {
    if (!canDownload) return;
    const batchCodes = codes;
    setDrawn(0);
    setZipFailed(false);
    try {
      const zip = await buildQrZip(
        batchCodes.map((code) => ({
          name: code.name,
          state: bulkQrState(code.content, validColor, logo?.dataUri),
        })),
        {
          pngSize: BULK_QR_PNG_SIZE,
          extraEntries: [
            { name: "index.csv", data: new TextEncoder().encode(indexCsv(batchCodes)) },
          ],
          onProgress: setDrawn,
        },
      );
      saveBlob(zip, "qr-codes.zip");
      trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, {
        tool: TOOL,
        action: "download_zip",
        count: batchCodes.length,
      });
    } catch {
      setZipFailed(true);
    } finally {
      setDrawn(null);
    }
  };

  const buttonLabel =
    drawn !== null
      ? `Drawing ${drawn.toLocaleString("en-US")} of ${codes.length.toLocaleString("en-US")}…`
      : codes.length > 0 && !batch?.error
        ? `Download ${plural(codes.length, "code", "codes")} as ZIP`
        : "Download ZIP";

  return (
    // The page promises the list never leaves the browser: keep it out of PostHog's autocapture.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        {/* Input */}
        <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
          <div
            role="tablist"
            aria-label="How to add your codes"
            className="flex rounded-lg bg-neutral-100 p-0.5 sm:self-start"
          >
            {TABS.map((option) => (
              <button
                key={option.value}
                ref={(element) => {
                  tabRefs.current[option.value] = element;
                }}
                type="button"
                role="tab"
                id={`${id}-tab-${option.value}`}
                aria-selected={tab === option.value}
                aria-controls={`${id}-panel-${option.value}`}
                tabIndex={tab === option.value ? 0 : -1}
                onClick={() => selectTab(option.value)}
                onKeyDown={onTabKeyDown}
                className={cn(
                  "flex-1 rounded-md px-3.5 py-2 text-base font-medium sm:flex-none sm:py-1.5 sm:text-sm",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900",
                  tab === option.value
                    ? "bg-white text-neutral-900 shadow-site-btn"
                    : "text-neutral-600 hover:text-neutral-900",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            id={`${id}-panel-paste`}
            aria-labelledby={`${id}-tab-paste`}
            hidden={tab !== "paste"}
          >
            <label htmlFor={ids.list} className={labelClass}>
              One link or text per line
            </label>
            <textarea
              id={ids.list}
              name="list"
              rows={8}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={SAMPLE_LIST.join("\n")}
              value={list}
              onChange={(e) => {
                setList(e.target.value);
                setZipFailed(false);
              }}
              aria-describedby={ids.status}
              className={cn(fieldClass, "min-h-40 resize-y font-mono sm:text-sm")}
            />
          </div>

          <div
            role="tabpanel"
            id={`${id}-panel-csv`}
            aria-labelledby={`${id}-tab-csv`}
            hidden={tab !== "csv"}
          >
            {/* The file input covers the zone, so clicks and drops both reach it natively. */}
            <div
              className={cn(
                wellClass,
                "relative flex flex-col items-center gap-3 border-2 border-dashed px-6 py-10 text-center",
                "focus-within:outline focus-within:outline-2 focus-within:outline-neutral-900",
                dragging
                  ? "border-neutral-900"
                  : "border-neutral-950/[0.12] hover:border-neutral-950/25",
              )}
            >
              <IconFileSpreadsheet
                aria-hidden="true"
                className="size-6 shrink-0 text-neutral-500"
                stroke={1.5}
              />
              <label
                htmlFor={ids.csv}
                className="max-w-[44ch] text-pretty text-base text-neutral-900 sm:text-sm"
              >
                Drop a CSV here or click to choose one. Use a url column for the content and a name
                column for the file names.
              </label>
              <input
                ref={csvInputRef}
                id={ids.csv}
                name="csv"
                type="file"
                accept=".csv,text/csv"
                aria-describedby={ids.csvHint}
                onDragEnter={() => setDragging(true)}
                onDragLeave={() => setDragging(false)}
                onDrop={() => setDragging(false)}
                onChange={(e) => void loadCsv(e.target.files?.[0])}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </div>
            <p id={ids.csvHint} className={hintClass}>
              The same url, alias and title columns work in the CSV import of an iShortn account, so
              one file works in both. Up to 2 MB.
            </p>
            {csv && (
              <div className="mt-3 flex items-center gap-2 text-sm text-neutral-900">
                <IconFileSpreadsheet
                  aria-hidden="true"
                  className="size-4 shrink-0 text-neutral-500"
                />
                <span className="min-w-0 truncate font-medium">{csv.fileName}</span>
                <button
                  type="button"
                  onClick={clearCsv}
                  aria-label={`Remove ${csv.fileName}`}
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
                >
                  <IconX aria-hidden="true" className="size-4" />
                </button>
              </div>
            )}
            <ErrorText message={csvError} />
          </div>

          {/* Row check */}
          <div id={ids.status} aria-live="polite" className="space-y-3">
            {batch && (batch.codes.length > 0 || batch.skipped.length > 0) && (
              <p className="text-sm font-medium text-neutral-900 tabular-nums">
                {plural(batch.codes.length, "code", "codes")} ready,{" "}
                {plural(batch.skipped.length, "row", "rows")} skipped
              </p>
            )}
            <ErrorText message={batch?.error ?? null} />
          </div>

          {previews.length > 0 && (
            <div className="overflow-x-auto rounded-xl shadow-site-card">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">
                  The first {Math.min(PREVIEW_ROWS, codes.length)} codes
                </caption>
                <thead className="text-neutral-900">
                  <tr className="border-b border-neutral-950/[0.07]">
                    <th scope="col" className="w-14 py-2.5 pl-3 pr-2 font-medium">
                      <span className="sr-only">Preview</span>
                    </th>
                    <th scope="col" className="whitespace-nowrap px-2 py-2.5 font-medium sm:w-44">
                      File name
                    </th>
                    <th
                      scope="col"
                      className="hidden whitespace-nowrap py-2.5 pl-2 pr-3 font-medium sm:table-cell"
                    >
                      Content
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-950/[0.07] text-neutral-600">
                  {previews.map((code) => (
                    <tr key={code.line}>
                      <td className="py-2 pl-3 pr-2">
                        {/* eslint-disable-next-line next/no-img-element -- data: URL of an SVG drawn in the browser */}
                        <img
                          src={code.src}
                          alt=""
                          width={40}
                          height={40}
                          className="block size-10"
                        />
                      </td>
                      {/* Under sm the content sits under the name instead of in its own column. */}
                      <td className="max-w-0 px-2 py-2">
                        <p className="truncate font-medium text-neutral-900">{code.name}</p>
                        <PreviewContent code={code} className="mt-0.5 sm:hidden" />
                      </td>
                      <td className="hidden max-w-0 py-2 pl-2 pr-3 sm:table-cell">
                        <PreviewContent code={code} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {codes.length > PREVIEW_ROWS && (
                <p className="border-t border-neutral-950/[0.07] px-3 py-2.5 text-sm text-neutral-600 tabular-nums">
                  And {plural(codes.length - PREVIEW_ROWS, "more code", "more codes")}
                </p>
              )}
            </div>
          )}

          {batch && batch.skipped.length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-neutral-900">Skipped rows</h3>
              <ul className="mt-2 space-y-1 text-sm text-neutral-600 tabular-nums">
                {batch.skipped.slice(0, SKIPPED_SHOWN).map((row) => (
                  <li key={row.line}>
                    Line {row.line.toLocaleString("en-US")}: {row.reason}
                  </li>
                ))}
              </ul>
              {batch.skipped.length > SKIPPED_SHOWN && (
                <p className="mt-1 text-sm text-neutral-600 tabular-nums">
                  And {plural(batch.skipped.length - SKIPPED_SHOWN, "more row", "more rows")}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Style and download: under the input on mobile, the right column on desktop */}
        <div className={cn(wellClass, "flex flex-col gap-5 p-6 md:sticky md:top-24 md:self-start")}>
          <h2 className={cn(h3Class, "text-lg")}>Style</h2>

          <div>
            <label htmlFor={ids.colorHex} className={labelClass}>
              Colour
            </label>
            <div className="mt-2 flex items-center gap-2">
              <input
                id={ids.color}
                name="color-picker"
                type="color"
                value={validColor}
                onChange={(e) => setColor(e.target.value)}
                aria-label="Pick a colour"
                className="h-11 w-12 shrink-0 cursor-pointer rounded-[10px] bg-white p-1 shadow-site-btn"
              />
              <input
                id={ids.colorHex}
                name="color"
                type="text"
                autoComplete="off"
                spellCheck={false}
                maxLength={7}
                value={color}
                onChange={(e) => setColor(e.target.value.trim())}
                aria-describedby={`${ids.colorHex}-note`}
                className={cn(fieldClass, "mt-0 font-mono")}
              />
            </div>
            <div id={`${ids.colorHex}-note`} aria-live="polite">
              {isLowContrast(validColor) && (
                <p className="mt-1.5 flex items-start gap-1.5 text-sm text-neutral-900">
                  <IconAlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  {LOW_CONTRAST_MESSAGE}
                </p>
              )}
            </div>
          </div>

          <div>
            <span id={`${ids.logo}-label`} className={labelClass}>
              Logo (optional, PNG or JPEG up to 2 MB)
            </span>
            {logo ? (
              <div className="mt-2 flex items-center gap-2 rounded-[10px] bg-white py-1.5 pl-1.5 pr-1 shadow-site-btn">
                {/* eslint-disable-next-line next/no-img-element -- data: URL read in the browser */}
                <img
                  src={logo.dataUri}
                  alt=""
                  className="size-8 shrink-0 rounded-md object-contain"
                />
                <span className="min-w-0 flex-1 truncate text-sm text-neutral-900">
                  {logo.fileName}
                </span>
                <button
                  type="button"
                  onClick={clearLogo}
                  aria-label="Remove logo"
                  className="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
                >
                  <IconX aria-hidden="true" className="size-4" />
                </button>
              </div>
            ) : (
              <label
                htmlFor={ids.logo}
                className={cn(
                  buttonClass({ variant: "secondary" }),
                  touchTarget,
                  "mt-2 w-full cursor-pointer gap-1.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-900",
                )}
              >
                <IconPhoto aria-hidden="true" className="size-4 shrink-0" />
                Add a logo
                <input
                  ref={logoInputRef}
                  id={ids.logo}
                  name="logo"
                  type="file"
                  accept={LOGO_TYPES.join(",")}
                  aria-labelledby={`${ids.logo}-label`}
                  onChange={(e) => void loadLogo(e.target.files?.[0])}
                  className="sr-only"
                />
              </label>
            )}
            <ErrorText message={logoProblem} />
          </div>

          <figure className="flex flex-col items-center gap-2">
            <div className="grid aspect-square w-full max-w-48 place-items-center overflow-hidden rounded-xl bg-white shadow-site-card">
              {/* eslint-disable-next-line next/no-img-element -- data: URL of an SVG drawn in the browser */}
              <img
                src={stylePreview}
                alt={codes.length > 0 ? "Preview of your first QR code" : "Sample QR code"}
                className="block h-auto w-full"
              />
            </div>
            <figcaption className="text-center text-sm text-neutral-600">
              {codes.length > 0 ? "Your first code" : "Sample code"}
            </figcaption>
          </figure>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void downloadZip()}
              disabled={!canDownload}
              aria-describedby={`${id}-download-note`}
              className={cn(
                buttonClass({ variant: "secondary" }),
                touchTarget,
                "w-full gap-1.5 tabular-nums",
              )}
            >
              <IconDownload aria-hidden="true" className="size-4 shrink-0" />
              {buttonLabel}
            </button>
            <div aria-live="polite" className="empty:hidden">
              <ErrorText
                message={
                  zipFailed
                    ? "The ZIP couldn't be made in this browser. Try again, or try another browser."
                    : null
                }
              />
            </div>
            <p id={`${id}-download-note`} className="text-pretty text-sm text-neutral-600">
              Each code is a static QR code: it holds the content itself, never expires and works
              without iShortn. Scan a few from the preview before you print the whole batch.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

const PreviewContent = ({ code, className }: { code: BulkQrCode; className?: string }) => (
  <div className={cn("flex min-w-0 items-center gap-2", className)}>
    <span className="min-w-0 truncate">{code.content}</span>
    {code.kind === "text" && (
      <span className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5 text-sm font-medium text-neutral-700">
        Text
      </span>
    )}
  </div>
);

const ErrorText = ({ message }: { message: string | null }) =>
  message ? (
    <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
      <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  ) : null;
