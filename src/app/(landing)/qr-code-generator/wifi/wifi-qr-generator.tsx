"use client";

import {
  IconAlertCircle,
  IconChevronDown,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconQrcode,
} from "@tabler/icons-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useId, useRef, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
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
import { canPrintPdf, layoutSign, SIGN_PNG_SIZE, signPdf, signSvg } from "./sign";
import {
  buildWifi,
  EMPTY_WIFI_FIELDS,
  getWifiSignupHref,
  SECURITY_OPTIONS,
  SIGN_FOOTER,
  SIGN_HEADING_DEFAULT,
  SIGN_HEADING_MAX_LENGTH,
  signLines,
} from "./utils";

import type { WifiFields } from "./utils";
import type { WifiSecurity } from "@/lib/qr-generator/payload";

// Drawn at print resolution and scaled down with CSS, so the download is crisp.
const QR_EXPORT_SIZE = 1024;
const QR_LEVEL = "M";
const TOOL = "wifi_qr_generator";

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";
const hintClass = "mt-1.5 text-sm text-neutral-600";
const checkboxClass = "mt-0.5 size-4 shrink-0 accent-neutral-900 sm:mt-px";
// 44px tall on touch screens, the regular button height from sm up.
const touchTarget = "min-h-11 sm:min-h-0";

const download = (href: string, fileName: string) => {
  const a = document.createElement("a");
  a.href = href;
  a.download = fileName;
  a.click();
};

const downloadBlob = (blob: Blob, fileName: string) => {
  const href = URL.createObjectURL(blob);
  download(href, fileName);
  URL.revokeObjectURL(href);
};

/** Draws the sign's SVG on a canvas at 300 dpi. */
const renderSignPng = async (svg: string): Promise<Blob> => {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = SIGN_PNG_SIZE.width;
  canvas.height = SIGN_PNG_SIZE.height;
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Canvas export failed");
  return blob;
};

export function WifiQrGenerator() {
  const [fields, setFields] = useState<WifiFields>(EMPTY_WIFI_FIELDS);
  const [heading, setHeading] = useState(SIGN_HEADING_DEFAULT);
  const [passwordOnSign, setPasswordOnSign] = useState(true);
  const [signError, setSignError] = useState(false);
  const signedIn = useSignedIn();
  const previewRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const ids = {
    ssid: `${id}-ssid`,
    password: `${id}-password`,
    security: `${id}-security`,
    hidden: `${id}-hidden`,
    heading: `${id}-heading`,
    passwordOnSign: `${id}-password-on-sign`,
  };

  const result = buildWifi(fields);
  const encoded = result.kind === "invalid" ? null : result.encoded;
  // Downloads are for the visitor's own network, never the sample.
  const network = result.kind === "ok" ? result.network : null;
  const errors = result.kind === "invalid" ? result.errors : {};
  const shown = result.kind === "invalid" ? null : result.network;

  const sign = (() => {
    if (!shown || !encoded) return null;
    const content = {
      encoded,
      heading,
      lines: signLines(shown, passwordOnSign),
      footer: SIGN_FOOTER,
    };
    const layout = layoutSign(content);
    return { layout, svg: signSvg(layout), pdf: canPrintPdf(content) };
  })();

  const update = (patch: Partial<WifiFields>) => {
    setFields((current) => ({ ...current, ...patch }));
    setSignError(false);
  };

  const downloadPng = () => {
    const canvas = previewRef.current?.querySelector("canvas");
    if (!network || !canvas) return;
    download(canvas.toDataURL("image/png"), "wifi-qr-code.png");
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_png" });
  };

  const downloadSvg = () => {
    const svg = svgRef.current?.querySelector("svg");
    if (!network || !svg) return;
    const markup = toSvgFile(new XMLSerializer().serializeToString(svg));
    downloadBlob(new Blob([markup], { type: "image/svg+xml" }), "wifi-qr-code.svg");
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_svg" });
  };

  const downloadSignPdf = () => {
    if (!network || !sign?.pdf) return;
    downloadBlob(new Blob([signPdf(sign.layout)], { type: "application/pdf" }), "wifi-sign.pdf");
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_sign_pdf" });
  };

  const downloadSignPng = async () => {
    if (!network || !sign) return;
    try {
      downloadBlob(await renderSignPng(sign.svg), "wifi-sign.png");
      trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action: "download_sign_png" });
    } catch {
      setSignError(true);
    }
  };

  return (
    // The page promises the password never leaves the browser: keep it out of PostHog's
    // autocaptured events.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:grid-rows-[auto_auto_1fr]">
        {/* Network fields */}
        <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
          <div>
            <label htmlFor={ids.ssid} className={labelClass}>
              Network name (SSID)
            </label>
            <input
              id={ids.ssid}
              name="ssid"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Cafe Guest"
              value={fields.ssid}
              onChange={(e) => update({ ssid: e.target.value })}
              aria-invalid={errors.ssid !== undefined}
              aria-describedby={`${ids.ssid}-error`}
              className={fieldClass}
            />
            <FieldError id={`${ids.ssid}-error`} message={errors.ssid} />
          </div>

          <div>
            <label htmlFor={ids.security} className={labelClass}>
              Security
            </label>
            <div className="relative">
              <select
                id={ids.security}
                name="security"
                value={fields.security}
                // SAFETY: the options are SECURITY_OPTIONS, whose values are WifiSecurity.
                onChange={(e) => update({ security: e.target.value as WifiSecurity })}
                className={cn(fieldClass, "cursor-pointer appearance-none pr-10")}
              >
                {SECURITY_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <IconChevronDown
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-neutral-500"
              />
            </div>
          </div>

          <PasswordField
            id={ids.password}
            security={fields.security}
            value={fields.password}
            error={errors.password}
            onChange={(password) => update({ password })}
          />

          <div>
            <div className="flex items-start gap-2">
              <input
                id={ids.hidden}
                name="hidden"
                type="checkbox"
                checked={fields.hidden}
                onChange={(e) => update({ hidden: e.target.checked })}
                aria-describedby={`${ids.hidden}-hint`}
                className={checkboxClass}
              />
              <label htmlFor={ids.hidden} className="text-base text-neutral-900 sm:text-sm">
                Hidden network
              </label>
            </div>
            <p id={`${ids.hidden}-hint`} className={cn(hintClass, "ml-6")}>
              Tick this only if your network doesn&apos;t show up in the list of networks.
            </p>
          </div>

          <p className="text-sm text-neutral-600">
            The preview updates as you type. Nothing is sent or stored.
          </p>
        </div>

        {/* Preview: under the fields on mobile, the right column on desktop */}
        <div
          className={cn(
            wellClass,
            "flex flex-col items-center gap-4 p-6 md:sticky md:top-24 md:col-start-2 md:row-span-3 md:row-start-1 md:self-start",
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
                    ? "Sample QR code for the Cafe Guest network"
                    : "QR code for your Wi-Fi network"}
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
          <div aria-live="polite" className="w-full max-w-60 space-y-2 text-sm">
            {result.kind === "sample" && (
              <p className="text-neutral-600">
                Sample code. Enter your network name and password to make your own.
              </p>
            )}
            <p className="text-pretty text-neutral-600">
              Test it before you print: scan the preview with your phone while you&apos;re near the
              network.
            </p>
          </div>
          <div className="flex w-full max-w-60 flex-col gap-2">
            <DownloadButton label="Download PNG" onClick={downloadPng} disabled={!network} />
            <DownloadButton label="Download SVG" onClick={downloadSvg} disabled={!network} />
          </div>
        </div>

        {/* Printable sign */}
        <section
          aria-labelledby={`${id}-sign-title`}
          className="min-w-0 border-t border-neutral-950/[0.07] p-4 sm:p-6 md:col-start-1 md:row-start-2"
        >
          <h2 id={`${id}-sign-title`} className={cn(h3Class, "text-lg")}>
            Printable sign
          </h2>
          <p className={cn(bodyClass, "mt-1 sm:text-sm")}>
            An A5 sign with the code, the network name and, if you like, the password.
          </p>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row-reverse sm:items-start">
            {/* Sign preview, an A5 page in miniature */}
            <div className="mx-auto w-40 shrink-0 overflow-hidden rounded-md bg-white shadow-site-card sm:mx-0">
              {sign ? (
                // eslint-disable-next-line next/no-img-element -- data: URL of the sign SVG drawn in the browser; nothing to optimise
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(sign.svg)}`}
                  alt={
                    result.kind === "sample"
                      ? "Preview of a sample sign for the Cafe Guest network"
                      : "Preview of your Wi-Fi sign"
                  }
                  className="block h-auto w-full"
                />
              ) : (
                <div className="grid h-56 place-items-center px-4 text-center text-sm text-neutral-500">
                  No sign to preview yet
                </div>
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-5">
              <div>
                <label htmlFor={ids.heading} className={labelClass}>
                  Sign heading
                </label>
                <input
                  id={ids.heading}
                  name="sign-heading"
                  type="text"
                  autoComplete="off"
                  maxLength={SIGN_HEADING_MAX_LENGTH}
                  value={heading}
                  onChange={(e) => setHeading(e.target.value)}
                  className={fieldClass}
                />
              </div>
              {fields.security !== "nopass" && (
                <div className="flex items-start gap-2">
                  <input
                    id={ids.passwordOnSign}
                    name="password-on-sign"
                    type="checkbox"
                    checked={passwordOnSign}
                    onChange={(e) => setPasswordOnSign(e.target.checked)}
                    className={checkboxClass}
                  />
                  <label
                    htmlFor={ids.passwordOnSign}
                    className="text-base text-neutral-900 sm:text-sm"
                  >
                    Show the password on the sign
                  </label>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <DownloadButton
                  label="Download sign (PDF)"
                  onClick={downloadSignPdf}
                  disabled={!network || !sign?.pdf}
                />
                <DownloadButton
                  label="Download sign (PNG)"
                  onClick={() => void downloadSignPng()}
                  disabled={!network}
                />
              </div>
              <div aria-live="polite" className="empty:hidden">
                {network && sign && !sign.pdf && (
                  <p className="text-sm text-neutral-600">
                    The PDF can only print Latin letters, so use the PNG sign for this network.
                  </p>
                )}
                {signError && (
                  <p className="flex items-start gap-1.5 text-sm text-red-600">
                    <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    The sign couldn&apos;t be drawn in this browser. Try the PDF, or another
                    browser.
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic codes: directly under the downloads on mobile */}
        <div
          className={cn(wellClass, "p-5 md:col-start-1 md:row-start-3 md:m-6 md:mt-0 md:self-end")}
        >
          <h2 className={cn(h3Class, "text-lg")}>Changing the password soon?</h2>
          <p className={cn(bodyClass, "mt-2 sm:text-sm")}>
            A Wi-Fi code holds the password itself, so a new password needs a new code. Every Wi-Fi
            code works that way. Keep the SVG and the sign file so a reprint takes a minute. For
            menus, review links and anything else that changes, use a dynamic QR code instead. You
            can repoint it after printing.
          </p>
          <ButtonLink
            href={getWifiSignupHref(signedIn)}
            onClick={() =>
              trackEvent(POSTHOG_EVENTS.FREE_TOOL_SIGNUP_CLICKED, {
                tool: TOOL,
                placement: "static_card",
                signed_in: signedIn === true,
              })
            }
            className={cn("mt-4 whitespace-normal", touchTarget)}
          >
            Make a dynamic QR code free
          </ButtonLink>
          <p className="mt-3 text-sm text-neutral-600">
            In your iShortn account you can also save Wi-Fi codes next to your other QR codes, on
            any plan.
          </p>
        </div>
      </div>
    </div>
  );
}

/** The password input; hidden and disabled for an open network, which has no password. */
export const PasswordField = ({
  id,
  security,
  value,
  error,
  onChange,
}: {
  id: string;
  security: WifiSecurity;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) => {
  const [visible, setVisible] = useState(false);
  const open = security === "nopass";
  return (
    <div hidden={open}>
      <label htmlFor={id} className={labelClass}>
        Password
      </label>
      <div className="relative">
        <input
          id={id}
          name="password"
          type={visible ? "text" : "password"}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="coffee2026"
          disabled={open}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error !== undefined}
          aria-describedby={`${id}-error`}
          className={cn(fieldClass, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          disabled={open}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-controls={id}
          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
        >
          {visible ? (
            <IconEyeOff aria-hidden="true" className="size-4" />
          ) : (
            <IconEye aria-hidden="true" className="size-4" />
          )}
        </button>
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
};

const FieldError = ({ id, message }: { id: string; message?: string }) => (
  <div id={id} aria-live="polite">
    {message && (
      <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
        <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        {message}
      </p>
    )}
  </div>
);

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
