import { env } from "@/env.mjs";

/**
 * A self-hosted instance without billing (SELF_HOSTED=true): every account resolves to Ultra,
 * and the upgrade, pricing and checkout screens are hidden. Read per call so tests can flip it.
 */
export function isSelfHosted(): boolean {
  return env.SELF_HOSTED === "true";
}
