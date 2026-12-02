import { cn } from "@/lib/utils";

/** The iShortn mark (public/brand/mark.svg), drawn in `currentColor`. */
export function ViewfinderMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-1.231 -1.231 34.462 34.462"
      fill="none"
      aria-hidden="true"
      className={cn("h-6 w-6", className)}
    >
      <g stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 14V8a4 4 0 0 1 4-4h6" />
        <path d="M28 18v6a4 4 0 0 1-4 4h-6" />
      </g>
      <rect x="11" y="11" width="10" height="10" rx="3" fill="currentColor" />
    </svg>
  );
}
