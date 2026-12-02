"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
import { toastMutationError } from "@/lib/analytics/plan-limit-toast";
import { api } from "@/trpc/react";

import { useUpgradeOffer } from "../../_components/upgrade-offer";
import { LinktreeImportField, LinktreeImportSummary } from "./linktree-import";

import type { LinktreeImport } from "./linktree-import";

const subscribeNever = () => () => {};
const readStorage = () => readStoredDraft(window.localStorage);
const readStorageOnServer = () => null;

const MAX_SLUG_LENGTH = 100;

const toSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");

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
  const [slug, setSlug] = useState("");
  const [titleState, setTitle] = useState<string | null>(null);
  const title = titleState ?? draft?.title ?? "";
  // An imported Linktree page takes the draft's place; the draft stays for a later page.
  const [imported, setImported] = useState<LinktreeImport | null>(null);

  useEffect(() => {
    // An expired or malformed draft is removed.
    if (storedDraft !== null && !parsedDraft) clearDraft(window.localStorage);
  }, [storedDraft, parsedDraft]);

  const upgradeOffer = useUpgradeOffer();
  const onCreateError = (error: Parameters<typeof toastMutationError>[0]) =>
    toastMutationError(error, "bio_page_limit", { promo: upgradeOffer });
  const openPage = (id: number) => {
    toast.success("Bio page created.");
    setOpen(false);
    router.push(`/dashboard/bio-pages/${id}`);
  };

  // An import creates the page with all its blocks in one call, so it's never half saved.
  const createFromImport = api.bioPage.createFromImport.useMutation({
    onSuccess: (res) => {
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
      let failed = false;
      // One at a time, so the blocks keep the draft's order.
      for (const link of draft?.links ?? []) {
        try {
          await addBlock.mutateAsync({
            bioPageId: res.id,
            type: "link",
            title: link.label,
            url: link.url,
          });
        } catch {
          failed = true;
        }
      }

      if (draft) {
        clearDraft(window.localStorage);
        setDraftUsed(true);
      }
      openPage(res.id);
      if (failed) toast.error("Some items couldn't be added. Add them from the editor.");
    },
    onError: onCreateError,
  });
  const isCreating = create.isLoading || createFromImport.isLoading;

  const normalizedSlug = toSlug(slug);
  // Mirror the server's slug constraint (3–100 chars) to avoid failed submissions.
  const canCreate =
    normalizedSlug.length >= 3 && normalizedSlug.length <= MAX_SLUG_LENGTH && !isCreating;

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
          {imported ? (
            <LinktreeImportSummary page={imported} onClear={() => setImported(null)} />
          ) : (
            <LinktreeImportField
              onImported={(page) => {
                setImported(page);
                if (page.title && !title.trim()) setTitle(page.title);
                if (!slug.trim()) setSlug(toSlug(page.username).slice(0, MAX_SLUG_LENGTH));
              }}
            />
          )}

          <div className="space-y-1.5">
            <Label htmlFor="bio-slug">Handle</Label>
            <div className="flex h-9 items-center overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-colors focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 dark:border-border dark:bg-card dark:shadow-none">
              <span className="flex h-full select-none items-center border-r border-gray-200 bg-gray-50 px-3 text-[13px] text-gray-500 dark:border-border dark:bg-muted dark:text-gray-400">
                ishortn.ink/p/
              </span>
              <input
                id="bio-slug"
                value={normalizedSlug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="yourname"
                maxLength={MAX_SLUG_LENGTH}
                className="h-full flex-1 bg-transparent px-3 text-sm font-medium text-gray-900 outline-none placeholder:text-gray-500 dark:text-foreground dark:placeholder:text-gray-400"
              />
            </div>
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

          {draft && !imported && (
            <p className="rounded-lg bg-blue-50 px-3 py-2 text-[13px] text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              We&apos;ll add your {draft.links.length.toLocaleString()}{" "}
              {draft.links.length === 1 ? "link" : "links"} to the new page.
            </p>
          )}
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
