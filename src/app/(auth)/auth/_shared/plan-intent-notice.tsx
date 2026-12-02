import { planIntentName, planIntentPrice } from "@/lib/auth/plan-intent";

import type { PlanIntent } from "@/lib/auth/plan-intent";
import type { Promo } from "@/lib/billing/promo";

// The start step after a paid plan button: our heading in place of Clerk's, swapped the same
// way as ShortenIntentHeading (site-auth.css, [data-own-heading]).
export function PlanIntentHeading({
  intent,
  promo,
  page,
}: {
  intent: PlanIntent;
  promo: Promo | null;
  page: "sign-up" | "sign-in";
}) {
  const name = planIntentName(intent.plan);
  return (
    <div data-start-step-only className="mb-6 flex flex-col gap-1 text-center">
      <h1 className="text-balance font-title text-2xl font-semibold tracking-[-0.035em] text-neutral-900">
        {page === "sign-up" ? `Get iShortn ${name}` : `Sign in to get ${name}`}
      </h1>
      <p className="text-pretty text-base text-neutral-600">
        {page === "sign-up" ? "Create your account first." : "Sign in first."} The {name} checkout (
        <span className="tabular-nums">{planIntentPrice(intent, promo)}</span>) opens next.
      </p>
    </div>
  );
}

export function PlanIntentChargeNote() {
  return (
    <p
      data-start-step-only
      className="mt-4 text-pretty text-center text-base text-neutral-500 sm:text-sm"
    >
      Nothing is charged until you pay on the checkout page.
    </p>
  );
}
