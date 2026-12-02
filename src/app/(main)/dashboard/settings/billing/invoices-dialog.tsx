"use client";

import { IconDownload, IconFileInvoice } from "@tabler/icons-react";
import { format } from "date-fns";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

import type { RouterOutputs } from "@/trpc/shared";

type Invoice = RouterOutputs["lemonsqueezy"]["subscriptionInvoices"]["invoices"][number];

const STATUS_CLASSES = {
  paid: "text-emerald-600 dark:text-emerald-400",
  pending: "text-amber-700 dark:text-amber-400",
  void: "text-neutral-500 dark:text-neutral-400",
  refunded: "text-neutral-500 dark:text-neutral-400",
} satisfies Record<Invoice["status"], string>;

export function InvoicesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Invoices</DialogTitle>
          <DialogDescription>Download the invoice for any payment on your plan.</DialogDescription>
        </DialogHeader>
        <DialogBody>{open && <InvoiceList />}</DialogBody>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceList() {
  const query = api.lemonsqueezy.subscriptionInvoices.useInfiniteQuery(
    {},
    { getNextPageParam: (page) => page.nextCursor ?? undefined, retry: 1 },
  );

  if (query.isLoading) {
    return (
      <div aria-busy="true" className="divide-y divide-neutral-300/60 dark:divide-border">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center justify-between gap-3 py-3">
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="h-4 w-28" />
          </div>
        ))}
      </div>
    );
  }

  if (!query.data) {
    return (
      <LoadError
        message="Couldn't load invoices"
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const invoices = query.data.pages.flatMap((page) => page.invoices);

  if (invoices.length === 0) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neutral-100 dark:bg-muted">
          <IconFileInvoice
            size={24}
            stroke={1.5}
            className="text-neutral-400 dark:text-muted-foreground"
          />
        </div>
        <p className="mt-4 text-[14px] font-medium text-neutral-900 dark:text-foreground">
          No invoices yet
        </p>
        <p className="mt-1 max-w-xs text-[13px] text-neutral-500 dark:text-neutral-400">
          Invoices appear here after your first payment.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="max-h-96 divide-y divide-neutral-300/60 overflow-y-auto dark:divide-border">
        {invoices.map((invoice) => (
          <InvoiceRow key={invoice.id} invoice={invoice} />
        ))}
      </ul>

      {/* With pages already loaded, an error can only come from loading the next one. */}
      {query.isError ? (
        <LoadError
          message="Couldn't load more invoices"
          onRetry={() => void query.fetchNextPage()}
          retrying={query.isFetchingNextPage}
        />
      ) : (
        query.hasNextPage && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
            className="h-8 w-full border-neutral-200 text-[12px] dark:border-border"
          >
            {query.isFetchingNextPage ? "Loading..." : "Load more"}
          </Button>
        )
      )}
    </div>
  );
}

function InvoiceRow({ invoice }: { invoice: Invoice }) {
  const date = format(new Date(invoice.createdAt), "MMM d, yyyy");

  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-neutral-900 dark:text-foreground">{date}</p>
        <p className={cn("text-[12px]", STATUS_CLASSES[invoice.status])}>{invoice.statusLabel}</p>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span className="text-[13px] tabular-nums text-neutral-700 dark:text-neutral-300">
          {invoice.total}
        </span>
        {invoice.invoiceUrl ? (
          <a
            href={invoice.invoiceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Download invoice from ${date}`}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            <IconDownload size={14} stroke={1.5} />
            Download
          </a>
        ) : (
          <span className="text-[12px] text-neutral-400 dark:text-muted-foreground">
            Unavailable
          </span>
        )}
      </div>
    </li>
  );
}

function LoadError({
  message,
  onRetry,
  retrying,
}: {
  message: string;
  onRetry: () => void;
  retrying: boolean;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-2 rounded-lg bg-red-50 px-3 py-2 dark:bg-red-500/10 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-[12px] text-red-600 dark:text-red-400">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="inline-flex shrink-0 items-center text-[12px] font-medium text-blue-600 hover:text-blue-700 disabled:opacity-50 dark:text-blue-400"
      >
        {retrying ? "Retrying..." : "Try again"}
      </button>
    </div>
  );
}
