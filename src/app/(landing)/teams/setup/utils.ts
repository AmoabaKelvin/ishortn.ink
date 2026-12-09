import { planSignupHref } from "@/lib/billing/pricing";

import type { Attribution } from "@/lib/billing/attribution";

// The inbox that receives replies to product email: EMAIL_REPLY_TO in wrangler.jsonc. Copied here
// because send-email.ts reads server env; utils.test.ts fails if the two drift.
export const TEAM_SETUP_EMAIL = "kelvin@mail.ishortn.ink";
export const TEAM_SETUP_SUBJECT = "Team setup";
export const TEAM_SETUP_BODY = [
  "Organisation:",
  "Website:",
  "What you use now (Bitly, Linktree, a spreadsheet, nothing yet):",
  "Roughly how many links and QR codes:",
  "Your domain for short links, if you have one:",
  "How many people need access:",
  "Anything printed that must keep working:",
].join("\n");

export const TEAM_SETUP_MAILTO = `mailto:${TEAM_SETUP_EMAIL}?subject=${encodeURIComponent(
  TEAM_SETUP_SUBJECT,
)}&body=${encodeURIComponent(TEAM_SETUP_BODY)}`;

export type TeamSetupContactPosition = "hero" | "how-it-works" | "bottom";

const attribution = (content: string): Attribution => ({
  utm_source: "ishortn",
  utm_medium: "landing",
  utm_campaign: "team-setup",
  utm_content: content,
});

export const PRO_SIGNUP_HREF = planSignupHref("pro", "monthly", attribution("plans-pro"));
export const ULTRA_SIGNUP_HREF = planSignupHref("ultra", "monthly", attribution("plans-ultra"));
