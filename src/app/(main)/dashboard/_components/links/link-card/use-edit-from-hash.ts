import { useEffect, useEffectEvent } from "react";

import { parseEditLinkHash } from "@/lib/link-health";

/**
 * Opens a link's edit view when the page was reached through an email's "Fix destination" button,
 * which carries the link in the fragment (`editLinkHash`). The fragment is cleared first so a
 * reload or a later navigation doesn't reopen it.
 */
export function useEditFromHash(linkId: number | undefined, openEdit: () => void) {
  const open = useEffectEvent(openEdit);

  useEffect(() => {
    if (linkId === undefined || parseEditLinkHash(window.location.hash)?.linkId !== linkId) return;
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search);
    open();
  }, [linkId]);
}
