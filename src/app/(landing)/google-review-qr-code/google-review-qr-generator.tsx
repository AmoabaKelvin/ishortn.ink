"use client";

import {
  IconAlertCircle,
  IconCheck,
  IconChevronRight,
  IconCopy,
  IconDownload,
  IconExternalLink,
  IconQrcode,
} from "@tabler/icons-react";
import NextLink from "next/link";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { useId, useMemo, useRef, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { serializeShortenIntentCookie } from "@/lib/auth/shorten-intent";
import { cn } from "@/lib/utils";

import { useSignedIn } from "../_components/header";
import {
  bodyClass,
  buttonClass,
  cardClass,
  fieldClass,
  h3Class,
  wellClass,
} from "../_components/site-primitives";
import { saveBlob, svgDataUri, toSvgFile } from "../_lib/qr-export";
import { useCopy } from "../_lib/use-copy";
import {
  canPrintPdf,
  layoutSign,
  renderSignPng,
  signPdf,
  signSvg,
} from "../qr-code-generator/wifi/sign";
import {
  BUSINESS_NAME_ERROR,
  BUSINESS_NAME_MAX_LENGTH,
  getReviewTrackHref,
  isPrintableBusinessName,
  parseReviewLink,
  reviewSignContent,
} from "./utils";

// Drawn at print resolution and scaled down with CSS, so the download is crisp.
const QR_EXPORT_SIZE = 1024;
const QR_LEVEL = "M";
const TOOL = "google_review_qr_code";

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";
const hintClass = "mt-1.5 text-sm text-neutral-600";
// 44px tall on touch screens, the regular button height from sm up.
const touchTarget = "min-h-11 sm:min-h-0";

type Action =
  | "input_valid"
  | "copy_link"
  | "download_png"
  | "download_svg"
  | "download_sign_pdf"
  | "download_sign_png";

// Only the tool and the action: the review link never goes into an event.
const track = (action: Action) => trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, { tool: TOOL, action });

export function GoogleReviewQrGenerator() {
  const [value, setValue] = useState("");
  // Errors wait for a paste or blur, so typing a link by hand doesn't flash one per keystroke.
  const [checked, setChecked] = useState(false);
  const [businessName, setBusinessName] = useState("");
  const [signError, setSignError] = useState(false);
  const signedIn = useSignedIn();
  const previewRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<HTMLDivElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const copier = useCopy(() => linkRef.current?.select());
  const id = useId();
  const ids = {
    input: `${id}-input`,
    hint: `${id}-hint`,
    error: `${id}-error`,
    link: `${id}-link`,
    name: `${id}-name`,
    nameError: `${id}-name-error`,
    signTitle: `${id}-sign-title`,
  };

  const result = parseReviewLink(value);
  const link = result.ok ? result.link : null;
  const showError = checked && !result.ok && result.error !== "empty";
  const nameOk = isPrintableBusinessName(businessName);
  const trackHref = getReviewTrackHref(link, signedIn);

  const sign = useMemo(() => {
    if (!link) return null;
    const content = reviewSignContent(link, nameOk ? businessName : "");
    const layout = layoutSign(content);
    return { layout, svg: signSvg(layout), pdf: canPrintPdf(content) };
  }, [link, businessName, nameOk]);

  const onInput = (next: string) => {
    const nextResult = parseReviewLink(next);
    if (nextResult.ok && nextResult.link !== link) track("input_valid");
    setValue(next);
    copier.reset();
    setSignError(false);
  };

  const downloadPng = () => {
    const canvas = previewRef.current?.querySelector("canvas");
    if (!link || !canvas) return;
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = "google-review-qr-code.png";
    a.click();
    track("download_png");
  };

  const downloadSvg = () => {
    const svg = svgRef.current?.querySelector("svg");
    if (!link || !svg) return;
    const markup = toSvgFile(new XMLSerializer().serializeToString(svg));
    saveBlob(new Blob([markup], { type: "image/svg+xml" }), "google-review-qr-code.svg");
    track("download_svg");
  };

  const downloadSignPdf = () => {
    if (!sign?.pdf || !nameOk) return;
    saveBlob(
      new Blob([signPdf(sign.layout)], { type: "application/pdf" }),
      "google-review-sign.pdf",
    );
    track("download_sign_pdf");
  };

  const downloadSignPng = async () => {
    if (!sign || !nameOk) return;
    try {
      saveBlob(await renderSignPng(sign.svg), "google-review-sign.png");
      track("download_sign_png");
    } catch {
      setSignError(true);
    }
  };

  const copyLink = () => {
    if (!link) return;
    void copier.copy(link);
    track("copy_link");
  };

  // Signed out, the link goes in the shorten-intent cookie (cleared when there's none), not the href.
  const onTrackClick = () => {
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_SIGNUP_CLICKED, {
      tool: TOOL,
      placement: "track_cta",
      signed_in: signedIn === true,
    });
    if (signedIn) return;
    document.cookie = serializeShortenIntentCookie(
      link,
      window.location.protocol === "https:",
      "qr",
    );
  };

  return (
    // The link is the visitor's own until they choose to track it: keep it out of PostHog's
    // autocaptured events.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:grid-rows-[auto_auto_1fr]">
        {/* Input + normalised link */}
        <div className="flex min-w-0 flex-col gap-5 p-4 sm:p-6">
          <div>
            <label htmlFor={ids.input} className={labelClass}>
              Your Google review link or Place ID
            </label>
            <input
              id={ids.input}
              name="review-link"
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="https://g.page/r/.../review"
              value={value}
              onChange={(e) => onInput(e.target.value)}
              onPaste={() => setChecked(true)}
              onBlur={() => setChecked(true)}
              aria-invalid={showError ? true : undefined}
              aria-describedby={`${ids.hint} ${ids.error}`}
              className={fieldClass}
            />
            <p id={ids.hint} className={hintClass}>
              We build the code in your browser. Your link isn&apos;t sent anywhere until you choose
              to track it.
            </p>
            <div id={ids.error} aria-live="polite">
              {showError && (
                <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
                  <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span>
                    {result.error === "maps" ? (
                      <>
                        This looks like a Maps link, not a review link. Copy the review link from
                        your Business Profile (
                        <a href="#how-to-get-your-link" className="underline underline-offset-4">
                          steps below
                        </a>
                        ), or paste your Place ID.
                      </>
                    ) : (
                      result.message
                    )}
                  </span>
                </p>
              )}
            </div>
          </div>

          {link && (
            <div>
              <label htmlFor={ids.link} className={labelClass}>
                Your review link
              </label>
              <input
                ref={linkRef}
                id={ids.link}
                type="text"
                readOnly
                value={link}
                onFocus={(e) => e.currentTarget.select()}
                className={cn(fieldClass, "truncate font-mono sm:text-sm")}
              />
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={copyLink}
                  className={cn(buttonClass({ variant: "primary" }), touchTarget, "gap-1.5")}
                >
                  {copier.state === "copied" ? (
                    <IconCheck aria-hidden="true" className="size-4 shrink-0" />
                  ) : (
                    <IconCopy aria-hidden="true" className="size-4 shrink-0" />
                  )}
                  {copier.state === "copied" ? "Copied" : "Copy link"}
                </button>
                <a
                  href={link}
                  target="_blank"
                  rel="noopener"
                  className={cn(buttonClass({ variant: "secondary" }), touchTarget, "gap-1.5")}
                >
                  <IconExternalLink aria-hidden="true" className="size-4 shrink-0" />
                  Open to test
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </div>
              <p aria-live="polite" className="text-sm text-neutral-600 empty:hidden">
                {copier.state === "copied" && <span className="sr-only">Copied</span>}
                {copier.state === "failed" && (
                  <span className="mt-2 block">Press Ctrl+C or ⌘C to copy the selected link.</span>
                )}
              </p>
            </div>
          )}
        </div>

        {/* QR preview: under the link on mobile, the right column on desktop */}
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
            {link ? (
              <>
                <span className="sr-only">QR code for your Google review link</span>
                <QRCodeCanvas
                  value={link}
                  size={QR_EXPORT_SIZE}
                  level={QR_LEVEL}
                  includeMargin
                  aria-hidden="true"
                  // The library sets width/height inline from `size`; override to fit the tile.
                  style={{ width: "100%", height: "auto" }}
                />
                {/* Source for the SVG download; same value, level and quiet zone as the PNG */}
                <div ref={svgRef} hidden>
                  <QRCodeSVG value={link} size={QR_EXPORT_SIZE} level={QR_LEVEL} includeMargin />
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 text-center text-neutral-500">
                <IconQrcode aria-hidden="true" className="size-8" stroke={1.5} />
                <span className="text-sm">Paste your review link to see the code</span>
              </div>
            )}
          </div>
          <p className="w-full max-w-60 text-pretty text-sm text-neutral-600">
            Test it before you print: scan the preview with your phone. It should open the
            &ldquo;Write a review&rdquo; form.
          </p>
          <div className="flex w-full max-w-60 flex-col gap-2">
            <DownloadButton label="Download PNG" onClick={downloadPng} disabled={!link} />
            <DownloadButton label="Download SVG" onClick={downloadSvg} disabled={!link} />
          </div>
        </div>

        {/* Printable sign */}
        <section
          aria-labelledby={ids.signTitle}
          className="min-w-0 border-t border-neutral-950/[0.07] p-4 sm:p-6 md:col-start-1 md:row-start-2"
        >
          <h2 id={ids.signTitle} className={cn(h3Class, "text-lg")}>
            Printable counter sign
          </h2>
          <p className={cn(bodyClass, "mt-1 sm:text-sm")}>
            An A5 sign that asks for a review, with the code and your business name.
          </p>
          <div className="mt-5 flex flex-col gap-5 sm:flex-row-reverse sm:items-start">
            {/* Sign preview, an A5 page in miniature */}
            <div className="mx-auto w-40 shrink-0 overflow-hidden rounded-md bg-white shadow-site-card sm:mx-0">
              {sign ? (
                // eslint-disable-next-line next/no-img-element -- data: URL of the sign SVG drawn in the browser; nothing to optimise
                <img
                  src={svgDataUri(sign.svg)}
                  alt="Preview of your Google review sign"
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
                <label htmlFor={ids.name} className={labelClass}>
                  Business name <span className="font-normal text-neutral-600">(optional)</span>
                </label>
                <input
                  id={ids.name}
                  name="business-name"
                  type="text"
                  autoComplete="organization"
                  maxLength={BUSINESS_NAME_MAX_LENGTH}
                  placeholder="Cafe Lumen"
                  value={businessName}
                  onChange={(e) => {
                    setBusinessName(e.target.value);
                    setSignError(false);
                  }}
                  aria-invalid={nameOk ? undefined : true}
                  aria-describedby={ids.nameError}
                  className={fieldClass}
                />
                <div id={ids.nameError} aria-live="polite">
                  {!nameOk && (
                    <p className="mt-1.5 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
                      <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                      {BUSINESS_NAME_ERROR}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <DownloadButton
                  label="Download sign (PDF)"
                  onClick={downloadSignPdf}
                  disabled={!sign?.pdf || !nameOk}
                />
                <DownloadButton
                  label="Download sign (PNG)"
                  onClick={() => void downloadSignPng()}
                  disabled={!sign || !nameOk}
                />
              </div>
              <div aria-live="polite" className="empty:hidden">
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

        {/* Tracking: directly under the downloads on mobile */}
        <div
          className={cn(wellClass, "p-5 md:col-start-1 md:row-start-3 md:m-6 md:mt-0 md:self-end")}
        >
          <h2 className={cn(h3Class, "text-lg")}>Want to know if anyone scans it?</h2>
          <p className={cn(bodyClass, "mt-2 sm:text-sm")}>
            The code above opens Google directly, so nobody can count its scans. A tracked code goes
            through iShortn first and counts each scan by day, country and device. Make one per
            placement to see which one gets used.
          </p>
          {/* next/link, not the view-transition Link, and no prefetch: the sign-up page reads the
              intent cookie when it renders, so it must load after the click. */}
          <NextLink
            href={trackHref}
            prefetch={false}
            onClick={onTrackClick}
            className={cn(buttonClass({ arrow: true }), "mt-4 whitespace-normal", touchTarget)}
          >
            Track scans of this code, free
            <IconChevronRight aria-hidden="true" className="size-4 shrink-0 opacity-70" />
          </NextLink>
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
