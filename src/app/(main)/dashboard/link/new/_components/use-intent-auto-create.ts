import { useEffect, useEffectEvent, useRef, useState } from "react";

import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { notifyPlanLimit } from "@/lib/analytics/upgrade-prompt";
import { isPlanLimitError, requiredPlanForLimit } from "@/lib/billing/required-plan";
import { editLinkHash } from "@/lib/link-health";
import { INVALID_URL_MESSAGE, normalizeDestinationUrl } from "@/lib/utils/destination-url";
import { api } from "@/trpc/react";

import { useUpgradeOffer } from "../../../_components/upgrade-offer";
import { revalidateHomepage } from "../../../revalidate-homepage";

import type { CreatedLink } from "../../../_components/links/link-ready-dialog";

const PAGE = "/dashboard/link/new";

type IntentState =
  | { phase: "creating" }
  | { phase: "created" }
  | { phase: "editor"; error: string | null };

/**
 * The post-sign-up shorten intent (`readAutoCreateIntent`): creates the link once on arrival, or
 * hands over to the editor, prefilled, with any error to show at the destination field. The
 * marker leaves the address bar either way, so a refresh or Back doesn't run it again; the server
 * also returns the link a repeat landing already made.
 */
export function useIntentAutoCreate(
  intentUrl: string | null,
  onCreated: (link: CreatedLink, editHref: string) => void,
): IntentState {
  const [state, setState] = useState<IntentState>(
    intentUrl ? { phase: "creating" } : { phase: "editor", error: null },
  );
  const started = useRef(false);
  const upgradeOffer = useUpgradeOffer();

  const toEditor = (error: string | null, failureCode: string | null) => {
    const query = intentUrl ? `?${new URLSearchParams({ url: intentUrl }).toString()}` : "";
    window.history.replaceState(window.history.state, "", `${PAGE}${query}`);
    if (failureCode) {
      trackEvent(POSTHOG_EVENTS.INTENT_AUTO_CREATE_FAILED, {
        source: "intent_auto",
        code: failureCode,
      });
    }
    setState({ phase: "editor", error });
  };

  // Callbacks on the hook, not on `mutate`: React Query drops per-call callbacks when the observer
  // re-subscribes (Strict Mode remounts), and this runs only once.
  const createFromIntent = api.link.createFromIntent.useMutation({
    onSuccess: (result) => {
      if (result.status === "editor") {
        toEditor(null, null);
        return;
      }
      window.history.replaceState(window.history.state, "", PAGE);
      if (result.status === "created") {
        trackEvent(POSTHOG_EVENTS.LINK_QUICK_SHORTENED, {
          domain: result.domain,
          source: "intent_auto",
        });
        void revalidateHomepage();
      }
      setState({ phase: "created" });
      onCreated(
        {
          alias: result.alias,
          domain: result.domain,
          isFirstLink: result.status === "created" && result.isFirstLink,
          askAcquisition: result.status === "created" && result.askAcquisition,
        },
        `/dashboard${editLinkHash(result.id, result.alias)}`,
      );
    },
    onError: (error) => {
      toEditor(error.message, error.data?.code ?? "UNKNOWN");
      if (isPlanLimitError(error)) {
        notifyPlanLimit(
          error.message,
          "link_quick_create",
          requiredPlanForLimit(error.message),
          upgradeOffer,
        );
      }
    },
  });
  const start = useEffectEvent((rawUrl: string) => {
    const url = normalizeDestinationUrl(rawUrl);
    if (url) createFromIntent.mutate({ url });
    else toEditor(INVALID_URL_MESSAGE, "invalid_url");
  });

  useEffect(() => {
    if (!intentUrl || started.current) return;
    started.current = true;
    start(intentUrl);
  }, [intentUrl]);

  return state;
}
