"use client";

import { IconAlertCircle, IconAlertTriangle, IconDownload, IconQrcode } from "@tabler/icons-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useId, useRef, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { serializeVCard, vcardFileName } from "@/lib/qr-generator/vcard";
import { cn } from "@/lib/utils";

import { useSignedIn } from "../../_components/header";
import {
  bodyClass,
  ButtonLink,
  buttonClass,
  cardClass,
  fieldClass,
  h3Class,
  wellClass,
} from "../../_components/site-primitives";
import { toSvgFile } from "../../_lib/qr-export";
import { buildVCard, DENSE_VCARD_LENGTH, EMPTY_VCARD_FIELDS, getVCardSignupHref } from "./utils";

import type { VCardField, VCardFields } from "./utils";

// Drawn at print resolution and scaled down with CSS, so the download is crisp.
const QR_EXPORT_SIZE = 1024;
const QR_LEVEL = "M";
const TOOL = "vcard_qr_generator";

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";
// 44px tall on touch screens, the regular button height from sm up.
const touchTarget = "min-h-11 sm:min-h-0";

type Field = {
  name: VCardField;
  label: string;
  placeholder: string;
  type?: "email" | "tel" | "url";
  autoComplete: string;
  wide?: boolean;
  multiline?: boolean;
};

// The placeholders repeat the sample shown in the preview before anything is typed.
const FIELDS: Field[] = [
  { name: "firstName", label: "First name", placeholder: "Alex", autoComplete: "given-name" },
  { name: "lastName", label: "Last name", placeholder: "Morgan", autoComplete: "family-name" },
  {
    name: "organization",
    label: "Organisation",
    placeholder: "Morgan & Co.",
    autoComplete: "organization",
  },
  {
    name: "jobTitle",
    label: "Job title",
    placeholder: "Founder",
    autoComplete: "organization-title",
  },
  { name: "phone", label: "Phone", placeholder: "+14155550100", type: "tel", autoComplete: "tel" },
  {
    name: "phone2",
    label: "Second phone",
    placeholder: "Optional",
    type: "tel",
    autoComplete: "off",
  },
  {
    name: "email",
    label: "Email",
    placeholder: "alex@example.com",
    type: "email",
    autoComplete: "email",
  },
  {
    name: "website",
    label: "Website",
    placeholder: "example.com",
    type: "url",
    autoComplete: "url",
  },
  {
    name: "address",
    label: "Address",
    placeholder: "Street, city, postcode, country",
    autoComplete: "street-address",
    wide: true,
  },
  {
    name: "note",
    label: "Note",
    placeholder: "Optional",
    autoComplete: "off",
    wide: true,
    multiline: true,
  },
];

const INPUT_MODES = { email: "email", tel: "tel", url: "url" } as const;

export function VCardQrGenerator({
  proPrice,
}: {
  /** Pro's monthly price, e.g. "$8". */ proPrice: string;
}) {
  const [fields, setFields] = useState<VCardFields>(EMPTY_VCARD_FIELDS);
  const signedIn = useSignedIn();
  const previewRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const id = useId();

  const result = buildVCard(fields);
  const encoded = result.kind === "invalid" ? null : result.encoded;
  // Downloads are for the visitor's own card, never the sample.
  const card = result.kind === "ok" ? result.card : null;
  const errors = result.kind === "invalid" ? result.errors : {};

  const download = (href: string, fileName: string) => {
    const a = document.createElement("a");
    a.href = href;
    a.download = fileName;
    a.click();
  };
  const baseName = card ? vcardFileName(card).replace(/\.vcf$/, "") : "contact";

  const downloadPng = () => {
    const canvas = previewRef.current?.querySelector("canvas");
    if (!card || !canvas) return;
    download(canvas.toDataURL("image/png"), `${baseName} QR code.png`);
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_png" });
  };

  const downloadBlob = (content: string, type: string, fileName: string) => {
    const href = URL.createObjectURL(new Blob([content], { type }));
    download(href, fileName);
    URL.revokeObjectURL(href);
  };

  const downloadSvg = () => {
    const svg = svgRef.current?.querySelector("svg");
    if (!card || !svg) return;
    const markup = toSvgFile(new XMLSerializer().serializeToString(svg));
    downloadBlob(markup, "image/svg+xml", `${baseName} QR code.svg`);
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_svg" });
  };

  const downloadVcf = () => {
    if (!card) return;
    downloadBlob(serializeVCard(card), "text/vcard", vcardFileName(card));
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_vcf" });
  };

  return (
    // The page promises the details never leave the browser: keep them out of PostHog's
    // autocaptured events.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:grid-rows-[auto_1fr]">
        {/* Fields */}
        <div className="grid min-w-0 grid-cols-1 gap-x-4 gap-y-5 p-4 sm:grid-cols-2 sm:p-6">
          {FIELDS.map((field) => {
            const inputId = `${id}-${field.name}`;
            const errorId = `${inputId}-error`;
            const error = errors[field.name];
            const props = {
              id: inputId,
              name: field.name,
              placeholder: field.placeholder,
              autoComplete: field.autoComplete,
              value: fields[field.name],
              "aria-invalid": error !== undefined,
              "aria-describedby": error ? errorId : undefined,
            };
            const onChange = (value: string) =>
              setFields((current) => ({ ...current, [field.name]: value }));
            return (
              <div key={field.name} className={cn("min-w-0", field.wide && "sm:col-span-2")}>
                <label htmlFor={inputId} className={labelClass}>
                  {field.label}
                </label>
                {field.multiline ? (
                  <textarea
                    {...props}
                    rows={3}
                    onChange={(e) => onChange(e.target.value)}
                    className={cn(fieldClass, "resize-y")}
                  />
                ) : (
                  <input
                    {...props}
                    type={field.type ?? "text"}
                    inputMode={field.type ? INPUT_MODES[field.type] : undefined}
                    spellCheck={field.type ? false : undefined}
                    onChange={(e) => onChange(e.target.value)}
                    className={fieldClass}
                  />
                )}
                <div id={errorId} aria-live="polite">
                  {error && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
                      <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      {error}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
          <p className="text-sm text-neutral-600 sm:col-span-2">
            The preview updates as you type. Nothing is sent or stored.
          </p>
        </div>

        {/* Preview: under the fields on mobile, the right column on desktop */}
        <div
          className={cn(
            wellClass,
            "flex flex-col items-center gap-4 p-6 md:sticky md:top-24 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start",
          )}
        >
          <div
            ref={previewRef}
            className="grid aspect-square w-full max-w-60 place-items-center overflow-hidden rounded-xl bg-white shadow-site-card"
          >
            {encoded ? (
              <>
                <span className="sr-only">
                  {result.kind === "sample"
                    ? "Sample QR code for Alex Morgan's contact card"
                    : "QR code for your contact card"}
                </span>
                <QRCodeCanvas
                  value={encoded}
                  size={QR_EXPORT_SIZE}
                  level={QR_LEVEL}
                  includeMargin
                  aria-hidden="true"
                  // The library sets width/height inline from `size`; override to fit the tile.
                  style={{ width: "100%", height: "auto" }}
                />
                {/* Source for the SVG download; same value, level and quiet zone as the PNG */}
                <div ref={svgRef} hidden>
                  <QRCodeSVG value={encoded} size={QR_EXPORT_SIZE} level={QR_LEVEL} includeMargin />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-neutral-500">
                <IconQrcode aria-hidden="true" className="size-8" stroke={1.5} />
                <span className="text-sm">Fix the fields marked in red to see your QR code</span>
              </div>
            )}
          </div>
          <div aria-live="polite" className="w-full max-w-60 space-y-2 text-sm empty:hidden">
            {result.kind === "sample" && (
              <p className="text-neutral-600">Sample code. Type your details to make your own.</p>
            )}
            {encoded && (
              <p className="tabular-nums text-neutral-600">
                This code holds {encoded.length.toLocaleString()} characters.
              </p>
            )}
            {encoded && encoded.length > DENSE_VCARD_LENGTH && (
              <p className="flex items-start gap-1.5 text-amber-700">
                <IconAlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Print it at least 2.5 cm (1 inch) wide, or remove fields to make it easier to scan.
              </p>
            )}
          </div>
          <div className="flex w-full max-w-60 flex-col gap-2">
            <DownloadButton label="Download PNG" onClick={downloadPng} disabled={!card} />
            <DownloadButton label="Download SVG" onClick={downloadSvg} disabled={!card} />
            <DownloadButton label="Download .vcf" onClick={downloadVcf} disabled={!card} />
          </div>
        </div>

        {/* Upgrade path: directly under the downloads on mobile */}
        <div
          className={cn(wellClass, "p-5 md:col-start-1 md:row-start-2 md:m-6 md:mt-0 md:self-end")}
        >
          <h2 className={cn(h3Class, "text-lg")}>
            Want to change your details after the cards are printed?
          </h2>
          <p className={cn(bodyClass, "mt-2 sm:text-sm")}>
            This code stores your details in the pattern, so a new phone number means new cards. An
            iShortn contact card code opens a page with a Save contact button instead. You can edit
            it at any time, it stays small on the card, and you see how often it&apos;s scanned.
          </p>
          <ButtonLink
            href={getVCardSignupHref(signedIn)}
            onClick={() =>
              trackEvent(POSTHOG_EVENTS.FREE_TOOL_SIGNUP_CLICKED, {
                tool: TOOL,
                placement: "static_card",
                signed_in: signedIn === true,
              })
            }
            className={cn("mt-4 whitespace-normal", touchTarget)}
          >
            Make an editable contact card
          </ButtonLink>
          <p className="mt-3 text-sm text-neutral-600">
            {`Contact card codes are on Pro (${proPrice} a month) and Ultra.`}
          </p>
        </div>
      </div>
    </div>
  );
}

const DownloadButton = ({
  label,
  onClick,
  disabled,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(buttonClass({ variant: "secondary" }), touchTarget, "w-full gap-1.5")}
  >
    <IconDownload aria-hidden="true" className="size-4 shrink-0" />
    {label}
  </button>
);
