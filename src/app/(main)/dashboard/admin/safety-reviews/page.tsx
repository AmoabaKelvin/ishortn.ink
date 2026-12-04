"use client";

import { IconCheck, IconShieldCheck, IconShieldQuestion, IconX } from "@tabler/icons-react";
import { formatDistanceStrict } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";

type StatusFilter = "pending" | "approved" | "rejected" | undefined;

const statusTabs: { label: string; value: StatusFilter }[] = [
  { label: "All", value: undefined },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

function hostOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

const formatDate = (date: Date) =>
  date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function AdminSafetyReviewsPage() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [page, setPage] = useState(1);

  const { data, refetch, isLoading, error } = api.admin.getSafetyReviews.useQuery({
    status: statusFilter,
    page,
    pageSize: 20,
  });

  const resolveMutation = api.admin.resolveSafetyReview.useMutation({
    onSuccess: async (result, variables) => {
      if (variables.action === "rejected") toast.success("Review rejected");
      else if (result.emailed) toast.success("Approved and emailed the user");
      else toast.warning("Approved, but the email could not be sent");
      const { data: fresh } = await refetch();
      // Resolving the last item on the last page empties it; clamp to the new last page.
      if (fresh && fresh.reviews.length === 0 && page > 1) {
        setPage(Math.max(1, Math.ceil(fresh.total / fresh.pageSize)));
      }
    },
    onError: (mutationError) => toast.error(mutationError.message),
  });

  const totalPages = data ? Math.ceil(data.total / data.pageSize) : 0;

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-foreground">
          Safety Reviews
        </h1>
        <p className="mt-1 text-[13px] text-neutral-400 dark:text-muted-foreground">
          Destinations the phishing filter refused that users asked us to look at again
        </p>
      </div>

      {/* Filter tabs */}
      <div className="mb-6 inline-flex gap-1 rounded-lg bg-neutral-100 p-1 dark:bg-muted">
        {statusTabs.map((tab) => (
          <button
            type="button"
            key={tab.label}
            onClick={() => {
              setStatusFilter(tab.value);
              setPage(1);
            }}
            className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              statusFilter === tab.value
                ? "bg-white text-neutral-900 shadow-sm dark:bg-card dark:text-foreground"
                : "text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading && (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg bg-neutral-100 dark:bg-muted" />
          ))}
        </div>
      )}

      {error && (
        <p className="text-[13px] text-red-600 dark:text-red-400">
          Couldn&apos;t load safety reviews: {error.message}
        </p>
      )}

      {data && data.reviews.length === 0 && (
        <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50/50 px-4 py-12 text-center dark:border-border dark:bg-accent/50">
          {statusFilter === "pending" ? (
            <>
              <IconShieldCheck size={32} stroke={1.5} className="mx-auto mb-3 text-green-400" />
              <p className="text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
                No pending reviews
              </p>
              <p className="mt-1 text-[12px] text-neutral-400 dark:text-muted-foreground">
                Every review request has been answered
              </p>
            </>
          ) : (
            <>
              <IconShieldQuestion
                size={32}
                stroke={1.5}
                className="mx-auto mb-3 text-neutral-300 dark:text-neutral-600"
              />
              <p className="text-[13px] font-medium text-neutral-500 dark:text-neutral-400">
                No safety reviews found
              </p>
            </>
          )}
        </div>
      )}

      {data && data.reviews.length > 0 && (
        <>
          <p className="mb-3 text-[12px] text-neutral-400 dark:text-muted-foreground">
            {data.total.toLocaleString()} {data.total === 1 ? "result" : "results"}
          </p>

          <div className="space-y-2">
            {data.reviews.map((review) => (
              <div
                key={review.id}
                className="rounded-lg border border-neutral-200 bg-white p-4 dark:border-border dark:bg-card"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-[13px] font-medium text-neutral-800 dark:text-neutral-200">
                        {hostOf(review.url)}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          review.status === "pending"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
                            : review.status === "approved"
                              ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
                              : "bg-neutral-100 text-neutral-500 dark:bg-muted dark:text-neutral-400"
                        }`}
                      >
                        {review.status}
                      </span>
                    </div>
                    <p className="mt-0.5 break-all text-[12px] text-neutral-400 dark:text-muted-foreground">
                      {review.url}
                    </p>
                    <p className="mt-2 text-[12px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-neutral-600 dark:text-neutral-400">
                        Outcome:
                      </span>{" "}
                      {review.outcome}
                    </p>
                    <p className="mt-1 break-all text-[12px] text-neutral-500 dark:text-neutral-400">
                      <span className="font-medium text-neutral-600 dark:text-neutral-400">
                        Account:
                      </span>{" "}
                      {review.userEmail ?? review.userId}
                      {review.userCreatedAt && (
                        <>
                          {" "}
                          &middot; {formatDistanceStrict(
                            review.userCreatedAt,
                            review.createdAt,
                          )}{" "}
                          old when asked
                        </>
                      )}
                    </p>
                    <p className="mt-1 text-[11px] text-neutral-400 dark:text-muted-foreground">
                      Requested {formatDate(review.createdAt)}
                      {review.resolvedAt && <> &middot; Resolved {formatDate(review.resolvedAt)}</>}
                    </p>
                  </div>
                  {review.status === "pending" && (
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        className="h-8 bg-blue-600 text-[12px] text-white hover:bg-blue-700"
                        onClick={() =>
                          resolveMutation.mutate({ id: review.id, action: "approved" })
                        }
                        disabled={resolveMutation.isLoading}
                      >
                        <IconCheck size={14} stroke={2} />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 text-[12px]"
                        onClick={() =>
                          resolveMutation.mutate({ id: review.id, action: "rejected" })
                        }
                        disabled={resolveMutation.isLoading}
                      >
                        <IconX size={14} stroke={1.5} />
                        Reject
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[12px] text-neutral-400 dark:text-muted-foreground">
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
    </div>
  );
}
