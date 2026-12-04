import { SignIn } from "@clerk/nextjs";
import { cookies } from "next/headers";

import { env } from "@/env.mjs";
import { readPlanIntent } from "@/lib/auth/plan-intent";
import {
  SHORTEN_INTENT_COOKIE,
  getPostAuthUrl,
  readShortenIntent,
  toSameOriginPath,
} from "@/lib/auth/shorten-intent";
import { formatShortenIntentForDisplay } from "@/lib/auth/shorten-intent-display";
import { getActivePromo } from "@/lib/billing/promo";

import { siteClerkAppearance } from "../../_shared/clerk-appearance";
import { ClerkFormPlaceholder } from "../../_shared/clerk-form-placeholder";
import { PlanIntentChargeNote, PlanIntentHeading } from "../../_shared/plan-intent-notice";
import { ShortenIntentNotice } from "../../_shared/shorten-intent-notice";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ "sign-in"?: string[] }>;
  searchParams: Promise<{ next?: string; redirect_url?: string }>;
}) {
  const [{ "sign-in": step }, { next, redirect_url: redirectUrl }, cookieStore] = await Promise.all(
    [params, searchParams, cookies()],
  );
  const intent = cookieStore.get(SHORTEN_INTENT_COOKIE)?.value;
  const afterSignInUrl = getPostAuthUrl({
    next,
    redirectUrl,
    intent,
    appUrl: env.NEXT_PUBLIC_APP_URL,
  });
  // The placeholder's footer link to the other auth page keeps the destination until Clerk mounts.
  const footerNext = next ?? toSameOriginPath(redirectUrl, env.NEXT_PUBLIC_APP_URL) ?? undefined;
  // A paid plan's checkout is where sign-in leads, so it wins over a shorten intent.
  const planIntent = readPlanIntent(afterSignInUrl);
  const intentLabel = planIntent ? null : formatShortenIntentForDisplay(intent);
  const intentTarget = readShortenIntent(intent)?.target ?? "link";
  const isStart = !step?.length;
  const planHeading = isStart && !!planIntent;

  return (
    // data-own-heading swaps Clerk's start-step header for ours (src/styles/site-auth.css)
    <div data-own-heading={planHeading ? "" : undefined}>
      {planHeading && planIntent && (
        <PlanIntentHeading intent={planIntent} promo={getActivePromo()} page="sign-in" />
      )}
      {intentLabel && <ShortenIntentNotice target={intentTarget} url={intentLabel} />}
      <SignIn
        path="/auth/sign-in"
        appearance={siteClerkAppearance}
        // The placeholder is the start step; later steps (factor-one, sso-callback, verify-…)
        // render a different card, so they get no stand-in.
        fallback={
          isStart ? (
            <ClerkFormPlaceholder
              variant="signIn"
              next={footerNext}
              hideHeader={planHeading}
              planIntent={planIntent}
            />
          ) : undefined
        }
        forceRedirectUrl={afterSignInUrl}
        signUpForceRedirectUrl={afterSignInUrl}
      />
      {planHeading && <PlanIntentChargeNote />}
    </div>
  );
}
