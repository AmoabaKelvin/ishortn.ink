"use client";

import {
  IconAlertCircle,
  IconCircleCheck,
  IconDownload,
  IconPhoto,
  IconQrcode,
  IconX,
} from "@tabler/icons-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useId, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { serializeShortenIntentCookie } from "@/lib/auth/shorten-intent";
import { FREE_QR_CODE_LIMIT } from "@/lib/billing/entitlements";
import { renderQrPng } from "@/lib/qr-generator/export";
import { generateQRCodeSvg } from "@/lib/qr-generator/svg";
import { cn } from "@/lib/utils";

import { useSignedIn } from "../_components/header";
import {
  bodyClass,
  ButtonLink,
  buttonClass,
  cardClass,
  fieldClass,
  h3Class,
  wellClass,
} from "../_components/site-primitives";
import { saveBlob, svgDataUri } from "../_lib/qr-export";
import { LOGO_TYPES, logoError, logoQrState, readLogo } from "../_lib/qr-logo";
import { getQrSignupHref, parseQrUrl, qrUrlFromSearch, toSvgFile } from "./utils";

// Drawn at print resolution and scaled down with CSS, so the download is crisp.
const QR_EXPORT_SIZE = 1024;
const QR_LEVEL = "M";
// Half the 1024px export's width: the logo covers a quarter of it, so this stays sharp.
const LOGO_MAX_EDGE = 512;

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";

const subscribeToNothing = () => () => {};
const readUrlParam = () => qrUrlFromSearch(window.location.search);

type SignupPlacement = "post_download" | "static_card" | "comparison";

/**
 * The "make it dynamic" link and its click handler. Signed out, the URL goes in a cookie set on
 * click, not the href. No prefetch on the links: the sign-up page reads that cookie when it
 * renders, so it must load after the click.
 */
const useQrSignup = (tool: string, utmCampaign: string, enteredUrl: string | null) => {
  const signedIn = useSignedIn();
  const href = getQrSignupHref(enteredUrl, signedIn, utmCampaign);
  const onClick = (placement: SignupPlacement) => {
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_SIGNUP_CLICKED, {
      tool,
      placement,
      signed_in: signedIn === true,
    });
    if (signedIn) return;
    document.cookie = serializeShortenIntentCookie(
      enteredUrl,
      window.location.protocol === "https:",
    );
  };
  return { signedIn, href, onClick };
};

type QrGeneratorProps = {
  /** The `tool` sent with analytics events. */
  tool?: string;
  utmCampaign?: string;
  /** Puts the logo field above the URL field as step 1. */
  logoFirst?: boolean;
};

export function QrGenerator({
  tool = "qr_code_generator",
  utmCampaign = "qr-code-generator",
  logoFirst = false,
}: QrGeneratorProps) {
  // The page is static, so `?url=` is read from the URL on the client (the server snapshot is the
  // default) rather than through useSearchParams, which would need a Suspense boundary.
  const urlParam = useSyncExternalStore(subscribeToNothing, readUrlParam, () => null);
  const [typed, setTyped] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState<"png" | "svg" | null>(null);
  const [pngFailed, setPngFailed] = useState(false);
  const [logo, setLogo] = useState<{ fileName: string; dataUri: string } | null>(null);
  const [logoProblem, setLogoProblem] = useState<string | null>(null);
  const value = typed ?? urlParam ?? "https://ishortn.ink";
  const previewRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const messageId = useId();
  const logoId = useId();

  const result = parseQrUrl(value);
  const isEmpty = value.trim() === "";
  // The sample URL shown before any input isn't the visitor's, so it isn't carried into sign-up.
  const enteredUrl = (typed !== null || urlParam !== null) && result.ok ? result.url : null;
  const {
    signedIn,
    href: signupHref,
    onClick: onSignupClick,
  } = useQrSignup(tool, utmCampaign, enteredUrl);

  // With a logo the code is drawn by the shared renderer at level H; without one it stays the
  // qrcode.react output at level M, so codes made before logos existed don't change.
  const qrUrl = result.ok ? result.url : null;
  const logoState = useMemo(
    () => (qrUrl && logo ? logoQrState(qrUrl, logo.dataUri) : null),
    [qrUrl, logo],
  );
  const logoSvg = useMemo(() => (logoState ? generateQRCodeSvg(logoState) : null), [logoState]);

  // A new URL or logo is a new code, so the saved-file note no longer applies.
  const resetDownload = () => {
    setDownloaded(null);
    setPngFailed(false);
  };

  const trackDownload = (action: "download_png" | "download_svg") =>
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool, action, logo: logo !== null });

  const downloadPng = async () => {
    if (logoState) {
      try {
        const png = await renderQrPng(logoState, QR_EXPORT_SIZE);
        saveBlob(new Blob([png], { type: "image/png" }), "qr-code.png");
      } catch {
        setPngFailed(true);
        return;
      }
    } else {
      const canvas = previewRef.current?.querySelector("canvas");
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = "qr-code.png";
      a.click();
    }
    setPngFailed(false);
    setDownloaded("png");
    trackDownload("download_png");
  };

  const downloadSvg = () => {
    const svgElement = svgRef.current?.querySelector("svg");
    const svg = logoSvg ?? (svgElement && new XMLSerializer().serializeToString(svgElement));
    if (!svg) return;
    saveBlob(new Blob([toSvgFile(svg)], { type: "image/svg+xml" }), "qr-code.svg");
    setPngFailed(false);
    setDownloaded("svg");
    trackDownload("download_svg");
  };

  const loadLogo = async (file: File | undefined) => {
    if (!file) return;
    const problem = logoError(file);
    if (problem) {
      setLogoProblem(problem);
      return;
    }
    try {
      setLogo({ fileName: file.name, dataUri: await readLogo(file, LOGO_MAX_EDGE) });
      setLogoProblem(null);
      resetDownload();
    } catch {
      setLogoProblem("This image couldn't be read. Try another PNG or JPEG.");
    }
  };

  const clearLogo = () => {
    setLogo(null);
    setLogoProblem(null);
    resetDownload();
    if (logoInputRef.current) logoInputRef.current.value = "";
  };

  const urlField = (
    <div>
      <label htmlFor={inputId} className={labelClass}>
        {logoFirst ? "2. Website URL" : "Website URL"}
      </label>
      <input
        id={inputId}
        type="url"
        inputMode="url"
        autoComplete="url"
        spellCheck={false}
        placeholder="https://example.com"
        value={value}
        onChange={(e) => {
          setTyped(e.target.value);
          resetDownload();
        }}
        aria-invalid={!result.ok && !isEmpty}
        aria-describedby={messageId}
        className={fieldClass}
      />
      <div id={messageId} aria-live="polite" className="mt-2">
        {!result.ok && !isEmpty ? (
          <p className="flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
            <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {result.error}
          </p>
        ) : (
          <p className="text-base text-neutral-600 sm:text-sm">
            The preview updates as you type. Nothing is sent or stored.
          </p>
        )}
      </div>
    </div>
  );

  const logoField = (
    <div>
      <span id={`${logoId}-label`} className={labelClass}>
        {logoFirst
          ? "1. Your logo (PNG or JPEG, up to 2 MB)"
          : "Logo (optional, PNG or JPEG up to 2 MB)"}
      </span>
      {logo ? (
        <div className="mt-2 flex items-center gap-2 rounded-[10px] bg-white py-1.5 pl-1.5 pr-1 shadow-site-btn">
          {/* eslint-disable-next-line next/no-img-element -- data: URL read in the browser */}
          <img src={logo.dataUri} alt="" className="size-8 shrink-0 rounded-md object-contain" />
          <span className="min-w-0 flex-1 truncate text-sm text-neutral-900">{logo.fileName}</span>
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
          htmlFor={logoId}
          className={cn(
            buttonClass({ variant: "secondary" }),
            "mt-2 min-h-11 w-full cursor-pointer gap-1.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-900 sm:min-h-0 sm:w-auto",
          )}
        >
          <IconPhoto aria-hidden="true" className="size-4 shrink-0" />
          Add a logo
          <input
            ref={logoInputRef}
            id={logoId}
            name="logo"
            type="file"
            accept={LOGO_TYPES.join(",")}
            aria-labelledby={`${logoId}-label`}
            onChange={(e) => void loadLogo(e.target.files?.[0])}
            className="sr-only"
          />
        </label>
      )}
      <div aria-live="polite">
        {logoProblem ? (
          <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
            <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {logoProblem}
          </p>
        ) : (
          logo && (
            <p className="mt-1.5 text-pretty text-sm text-neutral-600">
              Your logo covers the middle quarter of the code. Scan it with your phone before you
              print.
            </p>
          )
        )}
      </div>
    </div>
  );

  return (
    // The page promises the URL and the logo never leave the browser: keep them out of PostHog's
    // autocapture.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:grid-rows-[auto_1fr]">
        {/* Input */}
        <div className="flex flex-col gap-5 p-4 sm:p-6">
          {logoFirst ? logoField : urlField}
          {logoFirst ? urlField : logoField}
        </div>

        {/* Preview */}
        <div
          className={cn(
            wellClass,
            "flex flex-col items-center justify-center gap-4 p-6 md:col-start-2 md:row-span-2 md:row-start-1",
          )}
        >
          <div
            ref={previewRef}
            className="grid aspect-square w-full max-w-60 place-items-center overflow-hidden rounded-xl bg-white shadow-site-card"
          >
            {result.ok && logoSvg ? (
              <>
                <span className="sr-only">QR code for {result.url}</span>
                {/* eslint-disable-next-line next/no-img-element -- data: URL of an SVG drawn in the browser */}
                <img src={svgDataUri(logoSvg)} alt="" className="block h-auto w-full" />
              </>
            ) : result.ok ? (
              <>
                <span className="sr-only">QR code for {result.url}</span>
                <QRCodeCanvas
                  value={result.url}
                  size={QR_EXPORT_SIZE}
                  level={QR_LEVEL}
                  includeMargin
                  aria-hidden="true"
                  // The library sets width/height inline from `size`; override to fit the tile.
                  style={{ width: "100%", height: "auto" }}
                />
                {/* Source for the SVG download; same value, level and quiet zone as the PNG */}
                <div ref={svgRef} hidden>
                  <QRCodeSVG
                    value={result.url}
                    size={QR_EXPORT_SIZE}
                    level={QR_LEVEL}
                    includeMargin
                  />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-neutral-500">
                <IconQrcode aria-hidden="true" className="size-8" stroke={1.5} />
                <span className="text-sm">Enter a valid URL to see your QR code</span>
              </div>
            )}
          </div>
          <div className="flex w-full max-w-60 flex-col gap-2">
            <button
              type="button"
              onClick={() => void downloadPng()}
              disabled={!result.ok}
              className={cn(buttonClass({ variant: "secondary" }), "w-full gap-1.5")}
            >
              <IconDownload aria-hidden="true" className="size-4 shrink-0" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={downloadSvg}
              disabled={!result.ok}
              className={cn(buttonClass({ variant: "secondary" }), "w-full gap-1.5")}
            >
              <IconDownload aria-hidden="true" className="size-4 shrink-0" />
              Download SVG
            </button>
          </div>
          <div aria-live="polite" className="w-full max-w-60 empty:hidden">
            {pngFailed && (
              <p className="flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
                <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                The PNG couldn&apos;t be made in this browser. Try again, or download the SVG.
              </p>
            )}
            {downloaded && (
              <div className="flex flex-col gap-3 duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] animate-in fade-in-0 motion-safe:slide-in-from-bottom-1">
                <p className="flex items-center gap-1.5 text-sm text-neutral-600">
                  <IconCircleCheck aria-hidden="true" className="size-4 shrink-0" />
                  Saved qr-code.{downloaded}
                </p>
                <p className="text-pretty text-sm text-neutral-600">
                  Printing it? This code can&apos;t be changed or tracked later.
                </p>
                <ButtonLink
                  href={signupHref}
                  prefetch={false}
                  onClick={() => onSignupClick("post_download")}
                  className="w-full whitespace-normal"
                >
                  {signedIn ? "Make it dynamic" : "Make it dynamic, free"}
                </ButtonLink>
                <p className="text-pretty text-xs text-neutral-500">
                  {`Free includes ${FREE_QR_CODE_LIMIT} dynamic QR codes. No card needed.`}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Upgrade path: directly under the preview on mobile */}
        <div
          className={cn(wellClass, "p-5 md:col-start-1 md:row-start-2 md:m-6 md:mt-0 md:self-end")}
        >
          <h2 className={cn(h3Class, "text-lg")}>This code is static</h2>
          <p className={cn(bodyClass, "mt-2 sm:text-sm")}>
            The link is baked into the pattern, so you can&apos;t change where it goes after
            printing, and you can&apos;t see how many people scan it. A free iShortn account gives
            you dynamic codes you can edit and track.
          </p>
          <ButtonLink
            href={signupHref}
            prefetch={false}
            onClick={() => onSignupClick("static_card")}
            className="mt-4 whitespace-normal"
          >
            {`${enteredUrl ? "Track scans of this code" : "Make it dynamic and trackable"}${signedIn ? "" : ", free"}`}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

/** A "make it dynamic" link outside the generator, such as under a page's comparison cards. */
export function QrSignupLink({
  tool,
  utmCampaign,
  label,
  className,
}: {
  tool: string;
  utmCampaign: string;
  /** The text when signed out; ", free" is dropped from the end when signed in. */
  label: string;
  className?: string;
}) {
  const { signedIn, href, onClick } = useQrSignup(tool, utmCampaign, null);
  return (
    <ButtonLink
      href={href}
      prefetch={false}
      onClick={() => onClick("comparison")}
      className={cn("whitespace-normal", className)}
    >
      {signedIn ? label.replace(/, free$/, "") : label}
    </ButtonLink>
  );
}
