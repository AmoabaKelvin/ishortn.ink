"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";

import {
  clearDraft,
  parseDraft,
  readStoredDraft,
} from "@/app/(landing)/qr-code-generator/multiple-links/draft";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { toastMutationError } from "@/lib/analytics/plan-limit-toast";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

import { useUpgradeOffer } from "../../_components/upgrade-offer";
import { LinktreeImportField, LinktreeImportSummary } from "./linktree-import";
import { draftHandle, isHandleError, MAX_SLUG_LENGTH, MIN_SLUG_LENGTH, toSlug } from "./utils";

import type { LinktreeImport } from "./linktree-import";

const subscribeNever = () => () => {};
const readStorage = () => readStoredDraft(window.localStorage);
const readStorageOnServer = () => null;

// Without a trigger the dialog only opens for a page drafted on the multi-link QR code page.
// `openRequest` opens it from the weekly summary's "Try this" button (`createBioPageHash`).
export function CreateBioPageDialog({
  trigger,
  openRequest = null,
}: {
  trigger?: React.ReactNode;
  openRequest?: { linktree: boolean } | null;
}) {
  const router = useRouter();
  // A page drafted on the multi-link QR code page opens the dialog with its title filled in. The
  // draft stays until a page is created, so closing the dialog and trying again still adds the links.
  const storedDraft = useSyncExternalStore(subscribeNever, readStorage, readStorageOnServer);
  const [draftUsed, setDraftUsed] = useState(false);
  const parsedDraft = useMemo(() => parseDraft(storedDraft), [storedDraft]);
  const draft = draftUsed ? null : parsedDraft;
  const [openState, setOpen] = useState<boolean | null>(null);
  const open = openState ?? (draft !== null || openRequest !== null);
  // An imported Linktree page takes the draft's place; the draft stays for a later page.
  const [imported, setImported] = useState<LinktreeImport | null>(null);
  const fromDraft = draft !== null && imported === null;
  // A draft's handle comes from its title until the visitor types one.
  const [slugState, setSlug] = useState<string | null>(null);
  const slug = slugState ?? (fromDraft ? draftHandle(draft.title) : "");
  const [titleState, setTitle] = useState<string | null>(null);
  const title = titleState ?? draft?.title ?? "";
  // With a draft the Linktree field waits behind a link, so the handle comes first.
  const [linktreeOpen, setLinktreeOpen] = useState(openRequest?.linktree ?? false);
  const [handleError, setHandleError] = useState<string | null>(null);
  const slugInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // An expired or malformed draft is removed.
    if (storedDraft !== null && !parsedDraft) clearDraft(window.localStorage);
  }, [storedDraft, parsedDraft]);

  const upgradeOffer = useUpgradeOffer();
  const onCreateError = (error: Parameters<typeof toastMutationError>[0]) =>
    toastMutationError(error, "bio_page_limit", { promo: upgradeOffer });
  const openPage = (id: number, { showQr = false } = {}) => {
    toast.success("Bio page created.");
    setOpen(false);
    // `?qr=1` opens the page's QR code, which is what a multi-link draft was made for.
    router.push(`/dashboard/bio-pages/${id}${showQr ? "?qr=1" : ""}`);
  };

  // An import creates the page with all its blocks in one call, so it's never half saved.
  const createFromImport = api.bioPage.createFromImport.useMutation({
    onSuccess: (res) => {
      trackEvent(POSTHOG_EVENTS.BIO_PAGE_CREATED, {
        source: "linktree",
        link_count: Math.max((imported?.links.length ?? 0) - res.skipped, 0),
      });
      setImported(null);
      openPage(res.id);
      if (res.skipped > 0) {
        toast.error(
          `${res.skipped.toLocaleString()} ${res.skipped === 1 ? "link" : "links"} couldn't be added. Add them from the editor.`,
        );
      }
    },
    onError: onCreateError,
  });

  const addBlock = api.bioPage.addBlock.useMutation();
  const create = api.bioPage.create.useMutation({
    // Awaited by the mutation, so the button stays on "Creating…" while the links are added.
    onSuccess: async (res) => {
      let added = 0;
      // One at a time, so the blocks keep the draft's order.
      for (const link of draft?.links ?? []) {
        try {
          await addBlock.mutateAsync({
            bioPageId: res.id,
            type: "link",
            title: link.label,
            url: link.url,
          });
          added += 1;
        } catch {
          // Counted below; the visitor adds it from the editor.
        }
      }

      trackEvent(POSTHOG_EVENTS.BIO_PAGE_CREATED, {
        source: draft ? "multi_link_draft" : "manual",
        link_count: added,
      });
      if (draft) {
        clearDraft(window.localStorage);
        setDraftUsed(true);
      }
      openPage(res.id, { showQr: draft !== null });
      if (added < (draft?.links.length ?? 0)) {
        toast.error("Some items couldn't be added. Add them from the editor.");
      }
    },
    onError: (error) => {
      // With a draft, a taken handle is fixed in place rather than from a toast.
      if (draft && isHandleError(error)) {
        setHandleError(error.message);
        slugInputRef.current?.focus();
        return;
      }
      onCreateError(error);
    },
  });
  const isCreating = create.isLoading || createFromImport.isLoading;

  const normalizedSlug = toSlug(slug);
  // Mirror the server's slug constraint (3–100 chars) to avoid failed submissions.
  const canCreate =
    normalizedSlug.length >= MIN_SLUG_LENGTH &&
    normalizedSlug.length <= MAX_SLUG_LENGTH &&
    !isCreating;

  const submit = () => {
    const page = { slug: normalizedSlug, title: title.trim() || undefined };
    if (!imported) {
      create.mutate(page);
      return;
    }
    createFromImport.mutate({
      ...page,
      description: imported.description ?? undefined,
      avatar: imported.avatar,
      socials: imported.socials,
      socialsFirst: imported.socialsFirst,
      links: imported.links,
    });
  };

  const linktreeField = (
    <LinktreeImportField
      onImported={(page) => {
        setImported(page);
        setHandleError(null);
        if (page.title && !title.trim()) setTitle(page.title);
        // A handle suggested from a draft gives way to the Linktree username.
        if (!slugState?.trim()) setSlug(toSlug(page.username).slice(0, MAX_SLUG_LENGTH));
      }}
    />
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        onOpenAutoFocus={(event) => {
          // Only on the first open, which came from the "Import from Linktree" email button.
          if (!openRequest?.linktree || openState !== null) return;
          event.preventDefault();
          document.getElementById("bio-linktree")?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>New bio page</DialogTitle>
          <DialogDescription>
            Pick a handle for your bio page, or start from your Linktree. You can change it later.
          </DialogDescription>
        </DialogHeader>

        {/* min-w-0: the dialog is a grid, so long nowrap link labels would otherwise widen it. */}
        <DialogBody className="min-w-0 space-y-4">
          {fromDraft && (
            <p className="rounded-lg bg-blue-50 px-3 py-2 text-[13px] text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              We&apos;ll add your {draft.links.length.toLocaleString()}{" "}
              {draft.links.length === 1 ? "link" : "links"} to the new page.
            </p>
          )}

          {imported ? (
            <LinktreeImportSummary page={imported} onClear={() => setImported(null)} />
          ) : (
            !fromDraft && linktreeField
          )}

          <div className="space-y-1.5">
            <Label htmlFor="bio-slug">Handle</Label>
            <div
              className={cn(
                "flex h-9 items-center overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-border dark:bg-card dark:shadow-none",
                handleError &&
                  "border-red-500 focus-within:border-red-500 focus-within:ring-red-500/20 dark:border-red-500",
              )}
            >
              <span className="flex h-full select-none items-center border-r border-gray-200 bg-gray-50 px-3 text-[13px] text-gray-500 dark:border-border dark:bg-muted dark:text-gray-400">
                ishortn.ink/p/
              </span>
              <input
                ref={slugInputRef}
                id="bio-slug"
                value={normalizedSlug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setHandleError(null);
                }}
                placeholder="yourname"
                maxLength={MAX_SLUG_LENGTH}
                aria-invalid={handleError !== null}
                aria-describedby={handleError ? "bio-slug-error" : undefined}
                className="h-full flex-1 bg-transparent px-3 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-500 dark:text-foreground dark:placeholder:text-gray-400"
              />
            </div>
            {handleError && (
              <p id="bio-slug-error" role="alert" className="text-[12px] text-red-500">
                {handleError}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="bio-title">Title (optional)</Label>
            <Input
              id="bio-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Jane Doe"
            />
          </div>

          {fromDraft &&
            (linktreeOpen ? (
              linktreeField
            ) : (
              <button
                type="button"
                onClick={() => {
                  // The link unmounts, so focus moves to the field that replaces it.
                  flushSync(() => setLinktreeOpen(true));
                  document.getElementById("bio-linktree")?.focus();
                }}
                className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Start from Linktree instead
              </button>
            ))}
        </DialogBody>

        <DialogFooter>
          <Button onClick={submit} disabled={!canCreate}>
            {isCreating ? "Creating…" : "Create page"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
