import { IconLoader2 } from "@tabler/icons-react";

/** Stands in for the editor while the link from the sign-up intent is created. */
export function IntentCreating({ url }: { url: string }) {
  return (
    <output aria-live="polite" className="flex flex-col items-center py-12 text-center sm:py-20">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-neutral-100 dark:bg-muted">
        <IconLoader2
          size={24}
          stroke={1.5}
          aria-hidden
          className="animate-spin text-neutral-400 dark:text-muted-foreground"
        />
      </div>
      <p className="mt-6 text-[14px] font-medium text-neutral-900 dark:text-foreground">
        Creating your short link…
      </p>
      <p className="mt-1 line-clamp-2 w-full max-w-md break-all text-[13px] text-neutral-500 dark:text-neutral-400">
        {url}
      </p>
      <p className="mt-3 max-w-xs text-[12px] text-neutral-400 dark:text-muted-foreground">
        We check every new link for safety first. This can take a few seconds.
      </p>
    </output>
  );
}
