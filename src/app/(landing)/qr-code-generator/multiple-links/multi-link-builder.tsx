"use client";

import { IconAlertCircle, IconChevronRight, IconPlus, IconX } from "@tabler/icons-react";
import NextLink from "next/link";
import { useId, useRef, useState } from "react";

import { BioRenderer } from "@/components/bio/bio-renderer";
import { ViewfinderMark } from "@/components/viewfinder-mark";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { PLAN_CAPS } from "@/lib/billing/plans";
import { cn } from "@/lib/utils";

import { useSignedIn } from "../../_components/header";
import { buttonClass, cardClass, fieldClass, wellClass } from "../../_components/site-primitives";
import {
  buildDraft,
  checkRow,
  LABEL_MAX_LENGTH,
  MAX_DRAFT_LINKS,
  SAMPLE_PAGE,
  TITLE_MAX_LENGTH,
  writeDraft,
} from "./draft";
import { getMultiLinkHref } from "./utils";

import type { DraftLink, RowResult } from "./draft";
import type { BioRenderModel } from "@/components/bio/bio-renderer";

const TOOL = "multi_link_qr";

const labelClass = "block text-base font-medium text-neutral-900 sm:text-sm";
// 44px tall on touch screens, the regular button height from sm up.
const touchTarget = "min-h-11 sm:min-h-0";

type Row = DraftLink & { id: number };

const proHasNoLinkCap = PLAN_CAPS.pro.bioLinkBlocksPerPageLimit === undefined;

export function MultiLinkBuilder() {
  const [title, setTitle] = useState("");
  const [rows, setRows] = useState<Row[]>([
    { id: 0, label: "", url: "" },
    { id: 1, label: "", url: "" },
  ]);
  // Rows whose fields have lost focus once; their errors show from then on.
  const [touched, setTouched] = useState<ReadonlySet<number>>(() => new Set());
  const nextId = useRef(2);
  const focusRowId = useRef<number | null>(null);
  const signedIn = useSignedIn();
  const id = useId();

  const results: RowResult[] = rows.map(checkRow);
  const validCount = results.filter((result) => result.kind === "ok").length;
  // A half-filled row would be dropped silently, so it blocks the button until it's fixed.
  const canCreate = validCount > 0 && !results.some((result) => result.kind === "invalid");
  const atCap = rows.length >= MAX_DRAFT_LINKS;

  const isEmpty = !title.trim() && rows.every((row) => !row.label.trim() && !row.url.trim());
  const preview: BioRenderModel = {
    slug: "your-name",
    title: isEmpty ? SAMPLE_PAGE.title : title.trim() || null,
    description: null,
    avatarUrl: null,
    theme: null,
    removeBranding: false,
    blocks: isEmpty
      ? SAMPLE_PAGE.labels.map((label, i) => ({ id: i, type: "link", title: label }))
      : rows
          .filter((row) => row.label.trim())
          .map((row) => ({ id: row.id, type: "link", title: row.label.trim() })),
  };

  const updateRow = (rowId: number, patch: Partial<DraftLink>) =>
    setRows((current) => current.map((row) => (row.id === rowId ? { ...row, ...patch } : row)));

  const touch = (rowId: number) =>
    setTouched((current) => (current.has(rowId) ? current : new Set(current).add(rowId)));

  const addRow = () => {
    if (atCap) return;
    const rowId = nextId.current++;
    focusRowId.current = rowId;
    setRows((current) => [...current, { id: rowId, label: "", url: "" }]);
  };

  const removeRow = (rowId: number) =>
    setRows((current) => current.filter((row) => row.id !== rowId));

  const create = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const draft = canCreate ? buildDraft(title, rows) : null;
    if (!draft) {
      event.preventDefault();
      return;
    }
    writeDraft(window.localStorage, draft);
    // Counts only: the labels and URLs stay out of analytics.
    trackEvent(POSTHOG_EVENTS.FREE_TOOL_USED, {
      tool: TOOL,
      action: "create_multi_link_page",
      count: draft.links.length,
      signed_in: signedIn === true,
    });
  };

  return (
    // Keep the visitor's labels and URLs out of PostHog's autocaptured events.
    <div className={cn(cardClass, "ph-no-capture mx-auto max-w-4xl p-2")}>
      <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        {/* Fields */}
        <div className="flex min-w-0 flex-col gap-6 p-4 sm:p-6">
          <div>
            <label htmlFor={`${id}-title`} className={labelClass}>
              Page title
            </label>
            <input
              id={`${id}-title`}
              name="page-title"
              type="text"
              autoComplete="off"
              maxLength={TITLE_MAX_LENGTH}
              placeholder={SAMPLE_PAGE.title}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={fieldClass}
            />
          </div>

          <ol className="flex flex-col gap-4">
            {rows.map((row, i) => {
              const result = results[i];
              const errors = result?.kind === "invalid" && touched.has(row.id) ? result.errors : {};
              const rowId = `${id}-row-${row.id}`;
              return (
                <li key={row.id}>
                  <fieldset className={cn(wellClass, "relative p-4")}>
                    <legend className="float-left text-sm font-medium text-neutral-900">
                      Link {i + 1}
                    </legend>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRow(row.id)}
                        aria-label={`Remove link ${i + 1}`}
                        className="absolute right-2 top-2 grid size-10 place-items-center rounded-lg text-neutral-500 hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
                      >
                        <IconX aria-hidden="true" className="size-4" />
                      </button>
                    )}
                    <div className="clear-left grid gap-4 pt-3 sm:grid-cols-2">
                      <div className="min-w-0">
                        <label htmlFor={`${rowId}-label`} className={labelClass}>
                          Button label
                        </label>
                        <input
                          id={`${rowId}-label`}
                          ref={(node) => {
                            if (node && focusRowId.current === row.id) {
                              focusRowId.current = null;
                              node.focus();
                            }
                          }}
                          name={`link-${i + 1}-label`}
                          type="text"
                          autoComplete="off"
                          maxLength={LABEL_MAX_LENGTH}
                          placeholder={SAMPLE_PAGE.labels[i] ?? "Book a table"}
                          value={row.label}
                          onChange={(e) => updateRow(row.id, { label: e.target.value })}
                          onBlur={() => touch(row.id)}
                          aria-invalid={errors.label !== undefined}
                          aria-describedby={`${rowId}-label-error`}
                          className={fieldClass}
                        />
                        <FieldError id={`${rowId}-label-error`} message={errors.label} />
                      </div>
                      <div className="min-w-0">
                        <label htmlFor={`${rowId}-url`} className={labelClass}>
                          Link
                        </label>
                        <input
                          id={`${rowId}-url`}
                          name={`link-${i + 1}-url`}
                          type="text"
                          inputMode="url"
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          placeholder="example.com/page"
                          value={row.url}
                          onChange={(e) => updateRow(row.id, { url: e.target.value })}
                          onBlur={() => touch(row.id)}
                          aria-invalid={errors.url !== undefined}
                          aria-describedby={`${rowId}-url-error`}
                          className={fieldClass}
                        />
                        <FieldError id={`${rowId}-url-error`} message={errors.url} />
                      </div>
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>

          <div aria-live="polite">
            {atCap ? (
              <p className="text-sm text-neutral-600">
                The free page holds {MAX_DRAFT_LINKS.toLocaleString("en-US")} link buttons.
                {proHasNoLinkCap && " Pro has no limit."}
              </p>
            ) : (
              <button
                type="button"
                onClick={addRow}
                className={cn(buttonClass({ variant: "secondary" }), touchTarget, "gap-1.5")}
              >
                <IconPlus aria-hidden="true" className="size-4 shrink-0" />
                Add a link
              </button>
            )}
          </div>

          <div className="border-t border-neutral-950/[0.07] pt-6">
            {/* A link, so it works with a new tab too; next/link because it honours
                preventDefault, and no prefetch because neither target is worth one. */}
            <NextLink
              href={getMultiLinkHref(signedIn)}
              prefetch={false}
              onClick={create}
              aria-disabled={!canCreate}
              className={cn(
                buttonClass({ size: "lg", arrow: true }),
                touchTarget,
                "w-full whitespace-normal text-center sm:w-auto",
                "aria-disabled:pointer-events-none aria-disabled:opacity-60",
              )}
            >
              {signedIn ? "Create my page and QR code" : "Create my page and QR code, free"}
              <IconChevronRight aria-hidden="true" className="size-4 shrink-0 opacity-70" />
            </NextLink>
            <p className="mt-3 text-pretty text-sm text-neutral-600">
              Free account, no credit card. The free page holds{" "}
              {MAX_DRAFT_LINKS.toLocaleString("en-US")} link buttons plus social icons, text and an
              email button.
            </p>
          </div>
        </div>

        {/* Preview: under the fields on mobile, the right column on desktop */}
        <div
          className={cn(
            wellClass,
            "flex flex-col items-center gap-5 p-6 md:sticky md:top-24 md:self-start",
          )}
        >
          {/* Same renderer as the live bio page, inert so its buttons and credit aren't
              clickable here. */}
          <div
            inert
            aria-hidden="true"
            className="w-full max-w-72 overflow-hidden rounded-[2rem] border-[6px] border-neutral-800 bg-white shadow-site-card"
          >
            <div
              className={cn(
                "h-[34rem] overflow-y-auto overflow-x-hidden motion-safe:transition-opacity",
                isEmpty && "opacity-50",
              )}
            >
              <BioRenderer model={preview} />
            </div>
          </div>

          <div className="flex w-full max-w-72 items-start gap-3">
            <div
              aria-hidden="true"
              className="grid size-14 shrink-0 place-items-center rounded-xl bg-white text-neutral-400 shadow-site-card"
            >
              <ViewfinderMark className="size-7" />
            </div>
            <p className="text-pretty text-sm text-neutral-600">
              Your QR code is ready as soon as the page is created. It opens
              ishortn.ink/p/your-name.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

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
