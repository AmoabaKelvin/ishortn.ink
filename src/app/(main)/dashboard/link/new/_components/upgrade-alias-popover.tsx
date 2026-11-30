import { IconSparkles } from "@tabler/icons-react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UpgradeCta } from "@/components/upgrade-cta";

import { PromoOfferSuffix, useUpgradeOffer } from "../../../_components/upgrade-offer";

/**
 * The generate-alias control for Free accounts: a click (or tap) opens the upgrade prompt. The
 * CTA mounts only while the popover is open, so its `ai_alias` impression counts real opens.
 */
export function UpgradeAliasPopover() {
  const promo = useUpgradeOffer();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Generate alias suggestions (Pro)"
          className="rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-100 hover:text-neutral-600 dark:hover:bg-accent"
        >
          <IconSparkles size={16} stroke={1.5} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-64">
        <p className="text-[14px] font-medium text-neutral-900 dark:text-foreground">
          AI alias suggestions
        </p>
        <p className="mt-1 text-[13px] text-neutral-500 dark:text-neutral-400">
          Pro suggests short, readable aliases from your link&apos;s page.
          <PromoOfferSuffix />
        </p>
        <Button asChild className="mt-3 h-9 w-full bg-blue-600 text-[13px] hover:bg-blue-700">
          <UpgradeCta requiredPlan="pro" source="ai_alias" promo={promo}>
            Upgrade to Pro
          </UpgradeCta>
        </Button>
      </PopoverContent>
    </Popover>
  );
}
