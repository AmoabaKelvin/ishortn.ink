import { SignUp } from "@clerk/nextjs";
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
import { PendingLinkCard, ShortenIntentHeading } from "../../_shared/shorten-intent-notice";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ "sign-up"?: string[] }>;
  searchParams: Promise<{ next?: string; redirect_url?: string }>;
}) {
  const [{ "sign-up": step }, { next, redirect_url: redirectUrl }, cookieStore] = await Promise.all(
    [params, searchParams, cookies()],
  );
  const intent = cookieStore.get(SHORTEN_INTENT_COOKIE)?.value;
  const afterSignUpUrl = getPostAuthUrl({
    next,
    redirectUrl,
    intent,
    appUrl: env.NEXT_PUBLIC_APP_URL,
  });
  // The placeholder's footer link to the other auth page keeps the destination until Clerk mounts.
  const footerNext = next ?? toSameOriginPath(redirectUrl, env.NEXT_PUBLIC_APP_URL) ?? undefined;
  // A paid plan's checkout is where sign-up leads, so it wins over a shorten intent.
  const planIntent = readPlanIntent(afterSignUpUrl);
  const intentLabel = planIntent ? null : formatShortenIntentForDisplay(intent);
  const intentTarget = readShortenIntent(intent)?.target ?? "link";
  const isStart = !step?.length;
  const ownHeading = isStart && (!!planIntent || !!intentLabel);
  const isVerifyEmailStep = step?.[0] === "verify-email-address";

  return (
    // data-own-heading swaps Clerk's start-step header for ours (src/styles/site-auth.css)
    <div data-own-heading={ownHeading ? "" : undefined}>
      {isStart && planIntent && (
        <PlanIntentHeading intent={planIntent} promo={getActivePromo()} page="sign-up" />
      )}
      {intentLabel && isStart && <ShortenIntentHeading target={intentTarget} />}
      {intentLabel && (
        <PendingLinkCard target={intentTarget} url={intentLabel} showNote={isStart} />
      )}
      <SignUp
        path="/auth/sign-up"
        appearance={siteClerkAppearance}
        // The placeholder is the start step; later steps (factor-one, sso-callback, verify-…)
        // render a different card, so they get no stand-in.
        fallback={
          isStart ? (
            <ClerkFormPlaceholder
              variant="signUp"
              next={footerNext}
              hideHeader={ownHeading}
              planIntent={planIntent}
            />
          ) : undefined
        }
        forceRedirectUrl={afterSignUpUrl}
        signInForceRedirectUrl={afterSignUpUrl}
      />
      {isStart && planIntent && <PlanIntentChargeNote />}
      {/* The email link opens a new tab, and this one can sit on a blank card for a while.
          Rendered on every step: Clerk reaches verify-… by pushState, so the server only sees
          that step on a reload; site-auth.css shows the line on the email link card. */}
      <p
        data-email-link-hint={isVerifyEmailStep ? "verify" : ""}
        className="mt-4 text-pretty text-center text-base text-neutral-500 sm:text-sm"
      >
        Clicked the link in your email?{" "}
        <a
          href={afterSignUpUrl}
          className="whitespace-nowrap font-medium text-neutral-900 hover:underline"
        >
          Open your dashboard
        </a>
      </p>
    </div>
  );
}
