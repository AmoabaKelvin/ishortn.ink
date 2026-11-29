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

const subscribeNever = () => () => {};
const readStorage = () => readStoredDraft(window.localStorage);
const readStorageOnServer = () => null;

const MAX_SLUG_LENGTH = 100;

// Without a trigger the dialog only opens for a page drafted on the multi-link QR code page.
export function CreateBioPageDialog({ trigger }: { trigger?: React.ReactNode }) {
  const router = useRouter();
  // A page drafted on the multi-link QR code page opens the dialog with its title filled in. The
  // draft stays until a page is created, so closing the dialog and trying again still adds the links.
  const storedDraft = useSyncExternalStore(subscribeNever, readStorage, readStorageOnServer);
  const [draftUsed, setDraftUsed] = useState(false);
  const parsedDraft = useMemo(() => parseDraft(storedDraft), [storedDraft]);
  const draft = draftUsed ? null : parsedDraft;
  const [openState, setOpen] = useState<boolean | null>(null);
  const open = openState ?? draft !== null;
  const [slug, setSlug] = useState("");
  const [titleState, setTitle] = useState<string | null>(null);
  const title = titleState ?? draft?.title ?? "";

  useEffect(() => {
    // An expired or malformed draft is removed.
    if (storedDraft !== null && !parsedDraft) clearDraft(window.localStorage);
  }, [storedDraft, parsedDraft]);

  const upgradeOffer = useUpgradeOffer();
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
      toast.success("Bio page created.");
      if (failed) toast.error("Some links couldn't be added. Add them from the editor.");
      setOpen(false);
      router.push(`/dashboard/bio-pages/${res.id}`);
    },
    onError: (error) => toastMutationError(error, "bio_page_limit", { promo: upgradeOffer }),
  });

  const normalizedSlug = slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");
  // Mirror the server's slug constraint (3–100 chars) to avoid failed submissions.
  const canCreate =
    normalizedSlug.length >= 3 && normalizedSlug.length <= MAX_SLUG_LENGTH && !create.isLoading;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New bio page</DialogTitle>
          <DialogDescription>
            Pick a handle for your bio page. You can change it later.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="space-y-4">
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

          {draft && (
            <p className="rounded-lg bg-blue-50 px-3 py-2 text-[13px] text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              We&apos;ll add your {draft.links.length.toLocaleString()}{" "}
              {draft.links.length === 1 ? "link" : "links"} to the new page.
            </p>
          )}
        </DialogBody>

        <DialogFooter>
          <Button
            onClick={() =>
              create.mutate({ slug: normalizedSlug, title: title.trim() || undefined })
            }
            disabled={!canCreate}
          >
            {create.isLoading ? "Creating…" : "Create page"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
