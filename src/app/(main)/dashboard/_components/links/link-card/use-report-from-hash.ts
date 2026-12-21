import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { EMAIL_REPORT_HASH, parseAnalyticsHash, parseReportHash } from "@/lib/try-this";
import { api } from "@/trpc/react";

import { useHashRequest } from "./use-hash-request";

type AnalyticsRequest = { linkId: number; openReport: boolean };

function parseRequest(hash: string): AnalyticsRequest | null {
  const reportLinkId = parseReportHash(hash);
  if (reportLinkId !== null) return { linkId: reportLinkId, openReport: true };
  const linkId = parseAnalyticsHash(hash);
  return linkId === null ? null : { linkId, openReport: false };
}

/**
 * Email buttons that land on /dashboard with a link in the fragment: the weekly summary's
 * "Schedule a report" (`reportHash`, which also opens the "Email report" dialog) and the
 * first-click email's "See who's clicking" (`analyticsHash`). Hands off to that link's analytics
 * page. `link.get` is scoped to the workspace, so another account's link id does nothing.
 */
export function useReportFromHash() {
  const router = useRouter();
  const [request, setRequest] = useState<AnalyticsRequest | null>(null);
  useHashRequest(parseRequest, setRequest);
  const { data } = api.link.get.useQuery(
    { id: request?.linkId ?? 0 },
    { enabled: request !== null, retry: false },
  );

  useEffect(() => {
    if (!data?.alias) return;
    const query = new URLSearchParams({ domain: data.domain });
    router.replace(
      `/dashboard/analytics/${encodeURIComponent(data.alias)}?${query.toString()}${request?.openReport ? EMAIL_REPORT_HASH : ""}`,
    );
  }, [data, request, router]);
}
