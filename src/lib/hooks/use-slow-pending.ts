import { useEffect, useState } from "react";

/** True once `pending` has stayed true for `delayMs`; resets as soon as it turns false. */
export function useSlowPending(pending: boolean, delayMs: number) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), delayMs);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending, delayMs]);

  return pending && slow;
}
