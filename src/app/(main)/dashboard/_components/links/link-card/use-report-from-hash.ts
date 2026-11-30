import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { EMAIL_REPORT_HASH, parseReportHash } from "@/lib/try-this";
import { api } from "@/trpc/react";

import { useHashRequest } from "./use-hash-request";

/**
 * The weekly summary's "Schedule a report" button lands on /dashboard with the link in the
 * fragment (`reportHash`). Hands off to that link's analytics page, which opens the "Email report"
 * dialog. `link.get` is scoped to the workspace, so another account's link id does nothing.
 */
export function useReportFromHash() {
  const router = useRouter();
  const [linkId, setLinkId] = useState<number | null>(null);
  useHashRequest(parseReportHash, setLinkId);
  const { data } = api.link.get.useQuery(
    { id: linkId ?? 0 },
    { enabled: linkId !== null, retry: false },
  );

  useEffect(() => {
    if (!data?.alias) return;
    const query = new URLSearchParams({ domain: data.domain });
    router.replace(
      `/dashboard/analytics/${encodeURIComponent(data.alias)}?${query.toString()}${EMAIL_REPORT_HASH}`,
    );
  }, [data, router]);
}
