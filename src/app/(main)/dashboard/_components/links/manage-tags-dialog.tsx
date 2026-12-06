"use client";

import { IconTag, IconTrash } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/trpc/react";

import type { RouterOutputs } from "@/trpc/shared";

type TagWithCount = RouterOutputs["tag"]["list"][number];

type ManageTagsDialogProps = {
  tags: TagWithCount[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: (tagName: string) => void;
};

const pluralLinks = (count: number) =>
  `${count.toLocaleString("en-US")} ${count === 1 ? "link" : "links"}`;

export function ManageTagsDialog({ tags, open, onOpenChange, onDeleted }: ManageTagsDialogProps) {
  const utils = api.useUtils();
  const [pendingTag, setPendingTag] = useState<TagWithCount | null>(null);

  const deleteTagMutation = api.tag.delete.useMutation({
    onSuccess: async (_data, { tagId }) => {
      const deleted = tags.find((tag) => tag.id === tagId);
      toast.success("Tag deleted");
      setPendingTag(null);
      if (deleted) onDeleted(deleted.name);
      await Promise.all([utils.tag.list.invalidate(), utils.link.invalidate()]);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Manage tags</DialogTitle>
            <DialogDescription>
              Deleting a tag removes it from its links. The links stay.
            </DialogDescription>
          </DialogHeader>

          {/* min-w-0: a long tag name must truncate, not widen the dialog's grid */}
          <DialogBody className="min-w-0">
            {tags.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-neutral-200 px-4 py-10 text-center dark:border-border">
                <IconTag
                  size={20}
                  stroke={1.5}
                  className="text-neutral-400 dark:text-muted-foreground"
                />
                <p className="mt-3 text-[13px] font-medium text-neutral-900 dark:text-foreground">
                  No tags yet
                </p>
                <p className="mt-1 max-w-xs text-[12px] text-neutral-400 dark:text-muted-foreground">
                  Add tags when you create or edit a link.
                </p>
              </div>
            ) : (
              <ul className="max-h-80 divide-y divide-neutral-300/60 overflow-y-auto rounded-lg border border-neutral-200 dark:divide-border dark:border-border">
                {tags.map((tag) => (
                  <li key={tag.id} className="flex items-center gap-3 px-3 py-2">
                    <IconTag
                      size={14}
                      stroke={1.5}
                      className="shrink-0 text-neutral-400 dark:text-muted-foreground"
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-neutral-900 dark:text-foreground">
                      {tag.name}
                    </span>
                    <span className="shrink-0 text-[12px] tabular-nums text-neutral-400 dark:text-muted-foreground">
                      {pluralLinks(tag.linkCount)}
                    </span>
                    <button
                      type="button"
                      aria-label={`Delete tag ${tag.name}`}
                      onClick={() => setPendingTag(tag)}
                      className="shrink-0 rounded-md p-1 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-muted-foreground dark:hover:bg-red-500/10 dark:hover:text-red-400"
                    >
                      <IconTrash size={14} stroke={1.5} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </DialogBody>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={pendingTag !== null}
        onOpenChange={(next) => {
          if (!next && !deleteTagMutation.isLoading) setPendingTag(null);
        }}
      >
        <AlertDialogContent className="max-w-md rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="break-all text-[14px] font-semibold text-neutral-900 dark:text-foreground">
              Delete tag &lsquo;{pendingTag?.name}&rsquo;?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-[12px] text-neutral-500 dark:text-neutral-400">
              It will be removed from {pluralLinks(pendingTag?.linkCount ?? 0)}. Links themselves
              are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-lg border-neutral-200 text-[13px] dark:border-border">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (pendingTag) deleteTagMutation.mutate({ tagId: pendingTag.id });
              }}
              disabled={deleteTagMutation.isLoading}
              className="rounded-lg bg-red-600 text-[13px] text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleteTagMutation.isLoading ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
