import type { RouterOutputs } from "@/trpc/shared";

type ListedLink = RouterOutputs["link"]["list"]["links"][number];

// Folder pages render the same card from `folder.get`, which carries no creator info or held
// click counts.
export type LinkCardLink = Omit<ListedLink, "createdBy" | "heldClicks"> &
  Partial<Pick<ListedLink, "createdBy" | "heldClicks">>;
