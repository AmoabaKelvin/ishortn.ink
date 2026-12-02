"use client";

import { IconBrandLinktree, IconLock, IconX } from "@tabler/icons-react";
import { useState } from "react";

import { getInitials } from "@/components/bio/initials";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UpgradeCta } from "@/components/upgrade-cta";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { api } from "@/trpc/react";

import { useUpgradeOffer } from "../../_components/upgrade-offer";

import type { RouterOutputs } from "@/trpc/shared";

export type LinktreeImport = RouterOutputs["bioPage"]["importLinktree"];

const plural = (count: number, word: string) =>
  `${count.toLocaleString()} ${count === 1 ? word : `${word}s`}`;

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** The URL field that reads a public Linktree page. */
export function LinktreeImportField({
  onImported,
}: {
  onImported: (page: LinktreeImport) => void;
}) {
  const [url, setUrl] = useState("");
  const importPage = api.bioPage.importLinktree.useMutation({
    onSuccess: (page) => {
      trackEvent(POSTHOG_EVENTS.BIO_IMPORT_COMPLETED, {
        source: "linktree",
        link_count: page.links.length + page.overLimit.length,
        imported_count: page.links.length,
        over_limit_count: page.overLimit.length,
        skipped_count: page.skipped,
        social_count: page.socials.length,
      });
      onImported(page);
    },
    onError: (error) => {
      trackEvent(POSTHOG_EVENTS.BIO_IMPORT_FAILED, {
        source: "linktree",
        code: error.data?.code ?? null,
      });
    },
  });

  return (
    <form
      className="space-y-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!url.trim() || importPage.isLoading) return;
        trackEvent(POSTHOG_EVENTS.BIO_IMPORT_STARTED, { source: "linktree" });
        importPage.mutate({ url });
      }}
    >
      <Label htmlFor="bio-linktree">Import from Linktree (optional)</Label>
      <div className="flex gap-2">
        <Input
          id="bio-linktree"
          name="linktree"
          type="text"
          inputMode="url"
          autoComplete="off"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
            if (importPage.isError) importPage.reset();
          }}
          placeholder="linktr.ee/yourname"
          aria-invalid={importPage.isError}
          aria-describedby="bio-linktree-hint"
          className="min-w-0 flex-1"
        />
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={!url.trim() || importPage.isLoading}
          className="shrink-0"
        >
          {importPage.isLoading ? "Importing…" : "Import"}
        </Button>
      </div>
      {importPage.error ? (
        <p id="bio-linktree-hint" role="alert" className="text-[12px] text-red-500">
          {importPage.error.message}
        </p>
      ) : (
        <p id="bio-linktree-hint" className="text-[12px] text-neutral-500 dark:text-neutral-400">
          We&apos;ll copy your title, photo, bio, social icons and links.
        </p>
      )}
    </form>
  );
}

/** What the import found, and what the new page will hold. */
export function LinktreeImportSummary({
  page,
  onClear,
}: {
  page: LinktreeImport;
  onClear: () => void;
}) {
  const upgradeOffer = useUpgradeOffer();
  const total = page.links.length + page.overLimit.length;
  const name = page.title ?? page.username;

  return (
    <div className="rounded-lg border border-neutral-200 dark:border-border">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-neutral-100 p-3 dark:border-border/50">
        <Avatar className="h-9 w-9">
          {page.avatar && <AvatarImage src={page.avatar} alt="" />}
          <AvatarFallback className="bg-neutral-100 text-[12px] font-medium text-neutral-500 dark:bg-muted dark:text-neutral-400">
            {getInitials(name) || <IconBrandLinktree size={16} stroke={1.5} />}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-neutral-900 dark:text-foreground">
            {name}
          </p>
          <p className="truncate text-[12px] text-neutral-400 dark:text-muted-foreground">
            linktr.ee/{page.username}
            {page.socials.length > 0 && <> &middot; {plural(page.socials.length, "social icon")}</>}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          aria-label="Remove imported Linktree page"
          className="shrink-0 rounded-md p-1.5 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-700 dark:text-muted-foreground dark:hover:bg-accent dark:hover:text-neutral-300"
        >
          <IconX size={14} stroke={1.5} />
        </button>
      </div>

      {/* Links */}
      {total > 0 ? (
        <ul
          aria-label="Imported links"
          className="max-h-48 divide-y divide-neutral-100 overflow-y-auto dark:divide-border/50"
        >
          {page.links.map((link, index) => (
            <li key={index} className="flex min-w-0 items-baseline gap-2 px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-[13px] text-neutral-700 dark:text-neutral-300">
                {link.label}
              </span>
              <span className="min-w-0 max-w-40 truncate text-[12px] text-neutral-400 dark:text-muted-foreground">
                {hostOf(link.url)}
              </span>
            </li>
          ))}
          {page.overLimit.map((link, index) => (
            <li
              key={`over-${index}`}
              className="flex min-w-0 items-center gap-2 bg-neutral-50 px-3 py-2 dark:bg-accent/50"
            >
              <IconLock
                size={14}
                stroke={1.5}
                aria-label="Not included on your plan"
                className="shrink-0 text-neutral-400 dark:text-muted-foreground"
              />
              <span className="min-w-0 flex-1 truncate text-[13px] text-neutral-400 dark:text-muted-foreground">
                {link.label}
              </span>
              <span className="min-w-0 max-w-40 truncate text-[12px] text-neutral-400 dark:text-muted-foreground">
                {hostOf(link.url)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-3 py-3 text-[13px] text-neutral-500 dark:text-neutral-400">
          We didn&apos;t find any links to import. You can add them in the editor.
        </p>
      )}

      {/* Footer */}
      {(page.overLimit.length > 0 || page.skipped > 0) && (
        <div className="space-y-1 border-t border-neutral-100 px-3 py-2 text-[12px] dark:border-border/50">
          {page.overLimit.length > 0 && (
            <p className="text-neutral-500 dark:text-neutral-400">
              Free pages hold {plural(page.links.length, "link")}.{" "}
              <UpgradeCta
                requiredPlan="pro"
                source="linktree_import"
                promo={upgradeOffer}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Unlock all {total.toLocaleString()} links on Pro
              </UpgradeCta>
            </p>
          )}
          {page.skipped > 0 && (
            <p className="text-neutral-400 dark:text-muted-foreground">
              {plural(page.skipped, "item")} skipped (headers, embeds, shop and locked items).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
