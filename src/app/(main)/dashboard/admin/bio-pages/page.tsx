"use client";

import { IconBan, IconCheck, IconExternalLink, IconSearch } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

type PageToUnpublish = { id: number; slug: string; title: string | null } | null;

export default function AdminBioPagesPage() {
  const [query, setQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageToUnpublish, setPageToUnpublish] = useState<PageToUnpublish>(null);
  const [reason, setReason] = useState("");

  const { data, refetch, isLoading, error } = api.admin.searchBioPages.useQuery(
    { query: searchQuery, page, pageSize: 20 },
    { enabled: searchQuery.length > 0 },
  );

  const closeDialog = () => {
    setPageToUnpublish(null);
    setReason("");
  };

  const unpublishMutation = api.admin.unpublishBioPage.useMutation({
    onSuccess: () => {
      toast.success("Bio page unpublished");
      closeDialog();
      void refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const restoreMutation = api.admin.restoreBioPage.useMutation({
    onSuccess: () => {
      toast.success("Bio page restored");
      void refetch();
    },
    onError: (error) => toast.error(error.message),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearchQuery(query.trim());
  };

  const handleUnpublish = () => {
    if (!pageToUnpublish || !reason.trim()) return;
    unpublishMutation.mutate({ bioPageId: pageToUnpublish.id, reason: reason.trim() });
  };

  const totalPages = data ? Math.ceil(data.total / data.pageSize) : 0;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-foreground">
          Manage Bio Pages
        </h1>
        <p className="mt-1 text-[13px] text-neutral-400 dark:text-muted-foreground">
          Take down a single bio page without banning its owner
        </p>
      </div>

      <form onSubmit={handleSearch} className="mb-6 flex gap-2">
        <div className="relative min-w-0 flex-1">
          <IconSearch
            size={16}
            stroke={1.5}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-muted-foreground"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by handle, title, domain, or owner email..."
            aria-label="Search bio pages"
            className="pl-9 text-[13px]"
          />
        </div>
        <Button type="submit" disabled={!query.trim()}>
          Search
        </Button>
      </form>

      {/* Empty state before search */}
      {!searchQuery && (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50/50 px-4 py-12 text-center dark:border-border dark:bg-accent/50">
          <IconSearch
            size={32}
            stroke={1.5}
            className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600"
          />
          <p className="text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
            Search for bio pages to manage
          </p>
          <p className="mt-1 text-[12px] text-neutral-400 dark:text-muted-foreground">
            Enter a handle, page title, custom domain, or owner email address
          </p>
        </div>
      )}

      {isLoading && searchQuery && (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      )}

      {error && searchQuery && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-[13px] text-red-600 dark:bg-red-500/10 dark:text-red-400">
          {error.message}
        </p>
      )}

      {data && searchQuery && data.bioPages.length === 0 && (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50/50 px-4 py-12 text-center dark:border-border dark:bg-accent/50">
          <p className="break-all text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
            No bio pages found for &ldquo;{searchQuery}&rdquo;
          </p>
          <p className="mt-1 text-[12px] text-neutral-400 dark:text-muted-foreground">
            Try a different search term
          </p>
        </div>
      )}

      {data && data.bioPages.length > 0 && (
        <>
          <p className="mb-3 text-[12px] tabular-nums text-neutral-400 dark:text-muted-foreground">
            {data.total.toLocaleString()} {data.total === 1 ? "result" : "results"} found
          </p>

          <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-border">
            <table className="w-full table-fixed text-left text-[13px]">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 dark:border-border dark:bg-accent/50">
                  <th className="px-4 py-3 font-medium text-neutral-500 dark:text-neutral-400">
                    Page
                  </th>
                  <th className="hidden px-4 py-3 font-medium text-neutral-500 dark:text-neutral-400 md:table-cell">
                    Owner
                  </th>
                  <th className="hidden w-28 px-4 py-3 font-medium text-neutral-500 dark:text-neutral-400 lg:table-cell">
                    Created
                  </th>
                  <th className="w-32 px-4 py-3 font-medium text-neutral-500 dark:text-neutral-400">
                    Status
                  </th>
                  <th className="w-28 px-4 py-3 text-right font-medium text-neutral-500 dark:text-neutral-400">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-border/50">
                {data.bioPages.map((bio) => (
                  <tr key={bio.id} className="group hover:bg-neutral-50/50 dark:hover:bg-accent/50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                            <span className="text-neutral-400 dark:text-muted-foreground">/p/</span>
                            {bio.slug}
                          </p>
                          <p className="truncate text-[11px] text-neutral-400 dark:text-muted-foreground">
                            {bio.title || "Untitled"}
                            {bio.customDomain && <> &middot; {bio.customDomain}</>}
                          </p>
                        </div>
                        <a
                          href={`/p/${bio.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 rounded-md opacity-0 transition-opacity focus-visible:opacity-100 group-focus-within:opacity-100 group-hover:opacity-100"
                          title="Open public page"
                          aria-label={`Open /p/${bio.slug}`}
                        >
                          <IconExternalLink
                            size={14}
                            stroke={1.5}
                            className="text-neutral-400 hover:text-neutral-600 dark:text-muted-foreground dark:hover:text-neutral-300"
                          />
                        </a>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell">
                      <p className="truncate text-[12px] text-neutral-500 dark:text-neutral-400">
                        {bio.userEmail ?? "Unknown"}
                      </p>
                    </td>
                    <td className="hidden px-4 py-3 lg:table-cell">
                      <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                        {bio.createdAt ? new Date(bio.createdAt).toLocaleDateString() : "N/A"}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {bio.blockedAt ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-600 dark:bg-red-500/10 dark:text-red-400"
                          title={bio.blockedReason ?? undefined}
                        >
                          <IconBan size={11} />
                          Taken down
                        </span>
                      ) : bio.isPublished ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                          <IconCheck size={11} />
                          Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-500 dark:bg-muted dark:text-neutral-400">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {bio.blockedAt ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => restoreMutation.mutate({ bioPageId: bio.id })}
                          disabled={restoreMutation.isLoading}
                          className="h-7 text-[12px]"
                        >
                          Restore
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() =>
                            setPageToUnpublish({ id: bio.id, slug: bio.slug, title: bio.title })
                          }
                          className="h-7 text-[12px]"
                        >
                          Unpublish
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[12px] tabular-nums text-neutral-400 dark:text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="h-8 text-[12px]"
                >
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="h-8 text-[12px]"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Unpublish dialog */}
      <Dialog open={!!pageToUnpublish} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Unpublish Bio Page</DialogTitle>
            <DialogDescription>
              The page stops serving at once and the owner can&apos;t republish it. Their account
              and links are unaffected.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-4">
            <div className="rounded-lg bg-neutral-50 p-3 dark:bg-accent/50">
              <p className="truncate text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                <span className="text-neutral-400 dark:text-muted-foreground">/p/</span>
                {pageToUnpublish?.slug}
              </p>
              <p className="mt-0.5 truncate text-[12px] text-neutral-400 dark:text-muted-foreground">
                {pageToUnpublish?.title || "Untitled"}
              </p>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="unpublish-bio-reason"
                className="block text-[13px] font-medium text-neutral-700 dark:text-neutral-300"
              >
                Reason
              </label>
              <Textarea
                id="unpublish-bio-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Impersonates a webmail provider..."
                maxLength={255}
                rows={3}
                className="text-[13px]"
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleUnpublish}
              disabled={!reason.trim() || unpublishMutation.isLoading}
            >
              {unpublishMutation.isLoading ? "Unpublishing..." : "Unpublish Page"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
