// A signed-in visitor who opens sign-up or sign-in (the public pricing page's plan
// buttons always link to sign-up, because marketing pages don't load Clerk) would
// otherwise wait for Clerk's UI to load before it follows `next`. Middleware sends
// them on with a 307 to the same destination the auth page would use.
// Edge-safe: imported by src/middleware.ts.

import { NextResponse } from "next/server";

import { SHORTEN_INTENT_COOKIE, getPostAuthUrl } from "./shorten-intent";

import type { NextRequest } from "next/server";

// Only the start step: later steps (sso-callback, verify-…, factor-two) are Clerk's
// own flow and must finish in the browser.
const AUTH_START_PAGE = /^\/auth\/sign-(?:up|in)\/?$/;

/** For a signed-in request to an auth start page, the redirect to its post-auth URL. */
export function signedInAuthRedirect(req: NextRequest): NextResponse | null {
  const url = req.nextUrl;
  if (!AUTH_START_PAGE.test(url.pathname)) return null;
  const path = getPostAuthUrl({
    next: url.searchParams.get("next") ?? undefined,
    redirectUrl: url.searchParams.get("redirect_url") ?? undefined,
    intent: req.cookies.get(SHORTEN_INTENT_COOKIE)?.value,
    appUrl: url.origin,
  });
  const target = new URL(path, url);
  // getPostAuthUrl only returns same-origin paths; checked again because this is a redirect.
  const safe = target.origin === url.origin ? target : new URL("/dashboard", url);
  return NextResponse.redirect(safe, 307);
}
