"use client";

import { IconAlertCircle, IconChevronRight } from "@tabler/icons-react";
import NextLink from "next/link";
import { useId, useState } from "react";

import { serializeShortenIntentCookie } from "@/lib/auth/shorten-intent";
import { cn } from "@/lib/utils";

import { useSignedIn } from "../_components/header";
import { buttonClass, cardClass, fieldClass } from "../_components/site-primitives";
import { MAX_URL_LENGTH, parseUrl } from "../_lib/parse-url";
import { getQrTrackHref } from "./utils";

const INVALID_MESSAGE = "Enter a full web address, like https://example.com/page.";

export function QrCodeTrackerForm() {
  const [value, setValue] = useState("");
  const [showError, setShowError] = useState(false);
  const signedIn = useSignedIn();
  const inputId = useId();
  const messageId = useId();

  const parsed = parseUrl(value);
  const url = parsed.ok ? parsed.url : null;
  const href = getQrTrackHref(url, signedIn);
  const error = parsed.ok
    ? null
    : value.trim().length > MAX_URL_LENGTH
      ? parsed.error
      : INVALID_MESSAGE;

  // Returns whether navigation may go ahead. Signed out, the URL goes in a cookie, not the href.
  const prepare = () => {
    if (!url) {
      setShowError(true);
      return false;
    }
    if (!signedIn) {
      document.cookie = serializeShortenIntentCookie(
        url,
        window.location.protocol === "https:",
        "qr",
      );
    }
    return true;
  };

  return (
    <div className={cn(cardClass, "mx-auto max-w-2xl p-2")}>
      <form
        noValidate
        className="p-4 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (prepare()) window.location.assign(href);
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Page your QR code opens
        </label>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <input
            id={inputId}
            type="url"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            // Signed out, the button goes to sign-up; ClerkWarmup starts Clerk's downloads on focus.
            data-clerk-warmup
            placeholder="https://example.com/menu"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setShowError(false);
            }}
            aria-invalid={showError && error ? true : undefined}
            aria-describedby={showError && error ? messageId : undefined}
            className={cn(fieldClass, "mt-0 min-w-0 flex-1")}
          />
          {/* next/link, not the view-transition Link: that one navigates even when onClick calls
              preventDefault, and invalid input must not navigate. No prefetch: the sign-up page
              reads the intent cookie when it renders, so it must load after the click. */}
          <NextLink
            href={href}
            prefetch={false}
            aria-disabled={url ? undefined : true}
            onClick={(event) => {
              if (!prepare()) event.preventDefault();
            }}
            className={cn(
              buttonClass({ size: "lg", arrow: true }),
              "whitespace-normal",
              !url && "opacity-60",
            )}
          >
            {signedIn ? "Make the QR code" : "Make a trackable QR code"}
            <IconChevronRight aria-hidden="true" className="size-4 shrink-0 opacity-70" />
          </NextLink>
        </div>
        <div id={messageId} aria-live="polite">
          {showError && error && (
            <p className="mt-3 flex items-start gap-1.5 text-base text-red-600 sm:text-sm">
              <IconAlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}
        </div>
        <p className="mt-3 text-sm text-neutral-500">
          Free account, no credit card. Download the code as PNG or SVG once it&apos;s made.
        </p>
      </form>
    </div>
  );
}
