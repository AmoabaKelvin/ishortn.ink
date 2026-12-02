import { useEffect, useEffectEvent } from "react";

/**
 * Acts once on what `parse` reads from the URL fragment an email button added (the weekly
 * summary's "Try this" links, `src/lib/try-this.ts`). The fragment is cleared first so a reload or
 * a later navigation doesn't act on it again; any other fragment is left alone.
 */
export function useHashRequest<T>(
  parse: (hash: string) => T | null,
  onRequest: (request: T) => void,
) {
  const read = useEffectEvent(parse);
  const handle = useEffectEvent(onRequest);

  useEffect(() => {
    const request = read(window.location.hash);
    if (request === null) return;
    const { pathname, search } = window.location;
    window.history.replaceState(window.history.state, "", pathname + search);
    handle(request);
  }, []);
}
