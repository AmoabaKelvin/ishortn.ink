"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconChevronDown,
  IconChevronUp,
  IconLoader2,
  IconSparkles,
  IconX,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "framer-motion";
import { useTransitionRouter } from "next-view-transitions";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useDebounce } from "use-debounce";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UpgradeCta } from "@/components/upgrade-cta";
import { POSTHOG_EVENTS, trackEvent } from "@/lib/analytics/events";
import { notifyPlanLimit } from "@/lib/analytics/upgrade-prompt";
import { readAutoCreateIntent } from "@/lib/auth/shorten-intent";
import { requiredPlanForLimit } from "@/lib/billing/required-plan";
import {
  DEFAULT_PLATFORM_DOMAIN,
  isPlatformDomain,
  PLATFORM_DOMAINS,
} from "@/lib/constants/domains";
import { clientLogger } from "@/lib/logger/client";
import { normalizeDestinationUrl } from "@/lib/utils/destination-url";
import { fetchMetadataInfo } from "@/lib/utils/fetch-link-metadata";
import {
  createLinkSchema,
  LINK_ALIAS_MAX_LENGTH,
  LINK_NAME_MAX_LENGTH,
  LINK_NOTE_MAX_LENGTH,
} from "@/server/api/routers/link/link.input";
import { normalizeTagName } from "@/server/api/routers/tag/utils";
import { api } from "@/trpc/react";

const log = clientLogger.child({ component: "create-link-page" });

// Lazy load GeoRulesForm to reduce initial bundle size (includes framer-motion)
const GeoRulesForm = dynamic(
  () => import("../../_components/geo-rules-form").then((mod) => mod.GeoRulesForm),
  { ssr: false },
);
import { DateTimePicker } from "../../_components/date-time-picker";
import { checkIframeable } from "../../_components/links/check-iframeable";
import { LinkExpirationDatePicker } from "../../_components/links/link-card/update-modal";
import { LinkReadyDialog } from "../../_components/links/link-ready-dialog";
import {
  SafetyReviewRequest,
  safetyRejectionOutcome,
  trackLinkCreateFailed,
  type SafetyRejection,
} from "../../_components/safety-review-request";
import { PlanBadge, SectionToggle } from "../../_components/section-toggle";
import { SlowCreateHint } from "../../_components/slow-create-hint";
import { useUpgradeOffer } from "../../_components/upgrade-offer";
import { UtmParamsForm } from "../../_components/utm-params-form";
import { UtmTemplateSelector } from "../../_components/utm-template-selector";
import { revalidateHomepage } from "../../revalidate-homepage";
import { IntentCreating } from "./_components/intent-creating";
import { LinkPreviewComponent } from "./_components/link-preview";
import { OgImageUploader } from "./_components/og-image-uploader";
import { UpgradeAliasPopover } from "./_components/upgrade-alias-popover";
import { useIntentAutoCreate } from "./_components/use-intent-auto-create";
import { canReplaceAlias, nextAliasIndex } from "./alias-suggestion";
import { showCreatedThenRevalidate } from "./show-created";

import type { CreatedLink } from "../../_components/links/link-ready-dialog";
import type { z } from "zod";

export default function CreateLinkPage() {
  const router = useTransitionRouter();
  const searchParams = useSearchParams();
  // Read once: the hook takes the marker out of the address bar.
  const [intentUrl] = useState(() => readAutoCreateIntent(searchParams));
  const [created, setCreated] = useState<{
    link: CreatedLink;
    returnTo: string;
    editHref?: string;
    /** Settles once `/dashboard` has been revalidated for the new link. */
    revalidated?: Promise<void>;
  } | null>(null);
  // Bumping the key remounts the form, clearing every field and section in one step.
  const [formKey, setFormKey] = useState(0);
  const intent = useIntentAutoCreate(intentUrl, (link, editHref) =>
    setCreated({ link, returnTo: "/dashboard", editHref }),
  );

  return (
    <>
      {intent.phase === "creating" && intentUrl ? (
        <IntentCreating url={intentUrl} />
      ) : (
        <CreateLinkForm
          key={formKey}
          ignoreUrlParam={formKey > 0 || intent.phase === "created"}
          urlError={formKey === 0 && intent.phase === "editor" ? intent.error : null}
          intentSafetyRejection={
            formKey === 0 && intent.phase === "editor" ? intent.safetyRejection : null
          }
          onCreated={(link, returnTo, revalidated) => setCreated({ link, returnTo, revalidated })}
        />
      )}
      <LinkReadyDialog
        link={created?.link ?? null}
        editHref={created?.editHref}
        onDone={() => {
          if (!created) return;
          const { returnTo, revalidated } = created;
          void Promise.resolve(revalidated).then(() => router.push(returnTo));
        }}
        onCreateAnother={() => {
          setCreated(null);
          setFormKey((key) => key + 1);
        }}
      />
    </>
  );
}

type CreateLinkFormProps = {
  ignoreUrlParam: boolean;
  /** Shown at the destination field on arrival: why the link couldn't be made from the intent. */
  urlError: string | null;
  /** The phishing filter refused the arrival link: open with the review request at the field. */
  intentSafetyRejection: SafetyRejection | null;
  onCreated: (link: CreatedLink, returnTo: string, revalidated: Promise<void>) => void;
};

function CreateLinkForm({
  ignoreUrlParam,
  urlError,
  intentSafetyRejection,
  onCreated,
}: CreateLinkFormProps) {
  const searchParams = useSearchParams();
  const initialUrl = ignoreUrlParam ? undefined : (searchParams.get("url") ?? undefined);
  const campaignIdParam = Number(searchParams.get("campaignId"));
  const initialCampaignId =
    Number.isInteger(campaignIdParam) && campaignIdParam > 0 ? campaignIdParam : undefined;
  const [destinationURL, setDestinationURL] = useState<string | undefined>(initialUrl);
  const [isCustomMetadataOpen, setIsCustomMetadataOpen] = useState(false);
  const [isUtmParamsOpen, setIsUtmParamsOpen] = useState(false);
  const [isOptionalSettingsOpen, setIsOptionalSettingsOpen] = useState(false);
  const [generatedAliases, setGeneratedAliases] = useState<string[]>([]);
  const [currentAliasIndex, setCurrentAliasIndex] = useState(0);
  const [metaData, setMetaData] = useState({
    title: "",
    description: "",
    image: "",
    favicon: "",
  });
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [isLinkCloakingOpen, setIsLinkCloakingOpen] = useState(false);
  const [isCheckingIframeable, setIsCheckingIframeable] = useState(false);
  const [iframeableResult, setIframeableResult] = useState<boolean | null>(null);
  const [isVerifiedClicksOpen, setIsVerifiedClicksOpen] = useState(false);

  const userSubscription = api.subscriptions.get.useQuery();
  const customDomainsQuery = api.customDomain.list.useQuery();
  const generateAliasMutation = api.ai.generateAlias.useMutation({
    onSuccess: (data) => {
      // Suggestions never overwrite an alias the user typed; the arrows still reach them.
      const replace = canReplaceAlias(form.getValues("alias"), generatedAliases);
      setGeneratedAliases(data.alias);
      setCurrentAliasIndex(replace ? 0 : -1);
      if (replace) form.setValue("alias", data.alias[0]);
    },
  });
  const { data: userTags } = api.tag.list.useQuery();
  const { data: campaigns } = api.campaign.listNames.useQuery();
  const originCampaign = campaigns?.find((campaign) => campaign.id === initialCampaignId);

  const defaultValues: Partial<z.infer<typeof createLinkSchema>> = {
    domain: DEFAULT_PLATFORM_DOMAIN,
  };
  if (initialUrl) {
    defaultValues.url = initialUrl;
  }
  if (initialCampaignId) {
    defaultValues.campaignId = initialCampaignId;
  }

  const form = useForm<z.infer<typeof createLinkSchema>>({
    resolver: zodResolver(createLinkSchema),
    defaultValues,
  });

  useEffect(() => {
    if (urlError)
      form.setError("url", { type: "manual", message: urlError }, { shouldFocus: true });
  }, [urlError]);

  const userDomains = customDomainsQuery.data ?? [];

  const [debouncedUrl] = useDebounce(destinationURL, 500);
  const [debouncedAlias] = useDebounce(form.watch("alias"), 500);
  const selectedDomain = form.watch("domain") ?? DEFAULT_PLATFORM_DOMAIN;

  // Only the regenerate button reports failures; the automatic suggestion after
  // metadata loads fails silently so the alias field just stays editable.
  async function generateAliases(metadata: { title: string; description: string }) {
    generateAliasMutation.mutate(
      {
        url: normalizeDestinationUrl(form.getValues("url")) ?? form.getValues("url"),
        title: metadata.title,
        description: metadata.description,
      },
      { onError: (error) => toast.error(error.message) },
    );
  }

  const cycleAlias = (direction: "up" | "down") => {
    const newIndex = nextAliasIndex(currentAliasIndex, generatedAliases.length, direction);
    setCurrentAliasIndex(newIndex);
    form.setValue("alias", generatedAliases[newIndex]);
  };

  const handleRegenerateClick = async () => {
    setCurrentAliasIndex(0);
    setGeneratedAliases([]);
    form.setValue("alias", "");

    const url = normalizeDestinationUrl(form.getValues("url") ?? "");
    if (!url) {
      toast.error("Please enter a valid URL first");
      return;
    }

    // Get custom metadata from form - these take priority
    const customTitle = form.getValues("metadata.title");
    const customDescription = form.getValues("metadata.description");
    const customImage = form.getValues("metadata.image");

    let currentMetadata = metaData;

    // Only fetch if we don't have any metadata yet (custom or fetched)
    if (
      !currentMetadata.title &&
      !currentMetadata.description &&
      !customTitle &&
      !customDescription
    ) {
      try {
        const fetchedMetadata = await fetchMetadataInfo(url);
        currentMetadata = {
          title: customTitle || fetchedMetadata.title,
          description: customDescription || fetchedMetadata.description,
          image: customImage || fetchedMetadata.image,
          favicon: fetchedMetadata.favicon,
        };
        setMetaData(currentMetadata);
      } catch {
        toast.error("Failed to fetch metadata. Please try again.");
        return;
      }
    } else {
      // Use custom values if available
      currentMetadata = {
        ...currentMetadata,
        title: customTitle || currentMetadata.title,
        description: customDescription || currentMetadata.description,
        image: customImage || currentMetadata.image,
      };
    }

    await generateAliases(currentMetadata);
  };

  const upgradeOffer = useUpgradeOffer();
  const [safetyRejection, setSafetyRejection] = useState<SafetyRejection | null>(
    intentSafetyRejection,
  );
  const formUpdateMutation = api.link.create.useMutation({
    onSuccess: (created) => {
      const returnTo = originCampaign
        ? `/dashboard/campaigns/${originCampaign.slug}`
        : "/dashboard";
      showCreatedThenRevalidate(
        (revalidated) => onCreated(created, returnTo, revalidated),
        revalidateHomepage,
      );
    },
    onError: (error, variables) => {
      trackLinkCreateFailed("editor", error.data);
      const outcome = safetyRejectionOutcome(error.data);
      if (outcome) {
        setSafetyRejection({ url: variables.url, outcome });
      } else if (error.data?.code === "FORBIDDEN" || /upgrade/i.test(error.message)) {
        notifyPlanLimit(
          error.message,
          "link_create",
          requiredPlanForLimit(error.message, userSubscription.data?.plan),
          upgradeOffer,
        );
      } else {
        toast.error(error.message);
      }
    },
  });

  const checkAliasAvailability = api.link.checkAliasAvailability.useQuery(
    { alias: debouncedAlias!, domain: selectedDomain },
    {
      enabled: !!debouncedAlias,
      onSuccess: (data) => {
        if (!data.isAvailable) {
          form.setError("alias", {
            type: "manual",
            // Platform-domain aliases are never reissued once deleted or renamed.
            message: isPlatformDomain(selectedDomain)
              ? "This alias is taken. Aliases that were used before can't be reused."
              : "Alias is already taken",
          });
        } else {
          form.clearErrors("alias");
        }
      },
    },
  );

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && tagInput.trim() !== "") {
      e.preventDefault();
      addTag(tagInput.trim());
    } else if (e.key === "ArrowDown" && userTags && userTags.length > 0) {
      setShowTagDropdown(true);
    }
  };

  const addTag = (rawTag: string) => {
    // Tags are stored lowercase; "Marketing" next to "marketing" is the same tag.
    const tagToAdd = normalizeTagName(rawTag);
    if (tagToAdd && !tags.includes(tagToAdd)) {
      const newTags = [...tags, tagToAdd];
      setTags(newTags);
      form.setValue("tags", newTags);
      setTagInput("");
    }
    setShowTagDropdown(false);
  };

  const removeTag = (tagToRemove: string) => {
    const newTags = tags.filter((tag) => tag !== tagToRemove);
    setTags(newTags);
    form.setValue("tags", newTags);
  };

  const filteredTags = userTags
    ? userTags
        .filter(
          (tag) =>
            (tagInput === "" || tag.name.toLowerCase().includes(tagInput.toLowerCase())) &&
            !tags.includes(normalizeTagName(tag.name)),
        )
        .map((tag) => tag.name)
    : [];

  async function onSubmit(values: z.infer<typeof createLinkSchema>) {
    values.tags = tags;
    await formUpdateMutation.mutateAsync(values);

    // Track events only after successful mutation
    if (values.password) {
      trackEvent(POSTHOG_EVENTS.LINK_CREATED_WITH_PASSWORD);
    }
    trackEvent(POSTHOG_EVENTS.LINK_CREATED, {
      has_custom_alias: !!values.alias,
      has_password: !!values.password,
      has_expiration: !!values.disableLinkAfterDate || !!values.disableLinkAfterClicks,
      domain: values.domain,
    });
    if (values.verifiedClicksEnabled) {
      trackEvent(POSTHOG_EVENTS.VERIFIED_CLICKS_ENABLED, {
        plan: userSubscription?.data?.subscriptions?.plan ?? "free",
        source: "create",
      });
    }
  }

  useEffect(() => {
    if (debouncedAlias) {
      void checkAliasAvailability.refetch();
    } else {
      form.clearErrors("alias");
    }
  }, [debouncedAlias, selectedDomain]);

  useEffect(() => {
    const fetchMetadata = async () => {
      // Get custom metadata from form - these take priority over fetched metadata
      const customTitle = form.getValues("metadata.title");
      const customDescription = form.getValues("metadata.description");
      const customImage = form.getValues("metadata.image");
      // What the preview falls back to; the previous URL's metadata no longer applies.
      const customOnly = {
        title: customTitle ?? "",
        description: customDescription ?? "",
        image: customImage ?? "",
        favicon: "",
      };

      const url = debouncedUrl ? normalizeDestinationUrl(debouncedUrl) : null;
      if (!url) {
        setMetaData(customOnly);
        return;
      }

      // The previous URL's suggestions no longer apply, but an alias the user typed does.
      if (canReplaceAlias(form.getValues("alias"), generatedAliases)) {
        form.setValue("alias", "");
      }
      setGeneratedAliases([]);

      setIsFetchingMetadata(true);
      try {
        const fetchedMetadata = await fetchMetadataInfo(url);

        // Only use fetched values for fields where user hasn't set custom values
        setMetaData({
          title: customTitle || fetchedMetadata.title,
          description: customDescription || fetchedMetadata.description,
          image: customImage || fetchedMetadata.image,
          favicon: fetchedMetadata.favicon,
        });

        if ((userSubscription?.data?.plan ?? "free") !== "free") {
          generateAliasMutation.mutate({
            url,
            title: customTitle || fetchedMetadata.title,
            description: customDescription || fetchedMetadata.description,
          });
        }
      } catch (error) {
        // User-typing races and arbitrary destination URLs routinely fail
        // this fetch — not actionable, so warn-level avoids polluting error
        // dashboards with expected noise.
        log.warn(
          { err: error instanceof Error ? error : String(error), action: "fetch-metadata" },
          "failed to fetch metadata",
        );
        // Don't generate aliases since we don't have valid metadata
        setMetaData(customOnly);
      } finally {
        setIsFetchingMetadata(false);
      }
    };

    void fetchMetadata();
  }, [debouncedUrl]);

  // Check iframe compatibility when cloaking is enabled or URL changes while cloaking is on
  const cloakingEnabled = form.watch("cloaking");
  useEffect(() => {
    const controller = new AbortController();

    const runCheck = async () => {
      const url = debouncedUrl ? normalizeDestinationUrl(debouncedUrl) : null;
      if (!cloakingEnabled || !url) {
        setIframeableResult(null);
        return;
      }

      setIsCheckingIframeable(true);
      try {
        const iframeable = await checkIframeable(url, controller.signal);
        setIframeableResult(iframeable);

        if (!iframeable) {
          toast.error("This website doesn't allow cloaking.");
          form.setValue("cloaking", false);
        }
      } catch (error) {
        // Ignore abort errors (component unmounted or new request started)
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        log.error(
          { err: error instanceof Error ? error : String(error), action: "check-cloaking" },
          "failed to check cloaking compatibility",
        );
        setIframeableResult(false);
        form.setValue("cloaking", false);
        toast.error("Failed to check if URL can be cloaked. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setIsCheckingIframeable(false);
        }
      }
    };

    void runCheck();

    return () => {
      controller.abort();
    };
  }, [cloakingEnabled, debouncedUrl, form]);

  const isProUser = (userSubscription?.data?.plan ?? "free") !== "free";
  const isUltraUser = userSubscription?.data?.plan === "ultra";

  const selectedCampaignId = form.watch("campaignId");
  const selectedCampaign = campaigns?.find((campaign) => campaign.id === selectedCampaignId);

  return (
    <section className="grid grid-cols-1 gap-5 md:grid-cols-11">
      <div className="md:col-span-5">
        <h2 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-foreground">
          Create a new link
        </h2>
        <p className="mt-1 text-[13px] text-neutral-400">
          Create a new link to share with your audience.
        </p>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-5">
            <div className="space-y-4 rounded-lg border border-neutral-200 dark:border-border p-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Destination URL <span className="text-red-500">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="https://site.com"
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                        {...field}
                        onChange={(e) => {
                          setDestinationURL(e.target.value);
                          setSafetyRejection(null);
                          field.onChange(e);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                    {safetyRejection && (
                      <SafetyReviewRequest id="link-url-safety" {...safetyRejection} />
                    )}
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Link Name
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder="My Awesome Link"
                        maxLength={LINK_NAME_MAX_LENGTH}
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      A friendly name to identify your link (optional)
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="alias"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Link Alias
                    </FormLabel>
                    <FormControl>
                      <div className="flex h-9 w-full items-center overflow-hidden rounded-lg border border-neutral-200 dark:border-border bg-white dark:bg-card transition-colors hover:border-neutral-300 dark:hover:border-border focus-within:border-neutral-300 focus-within:ring-1 focus-within:ring-neutral-300">
                        <Select
                          value={selectedDomain}
                          onValueChange={(value) => {
                            form.setValue("domain", value);
                          }}
                        >
                          <SelectTrigger className="h-full w-max shrink-0 gap-1 border-0 bg-transparent px-3 text-[13px] font-medium text-neutral-500 shadow-none ring-0 hover:text-neutral-700 focus:ring-0 dark:text-neutral-400 dark:hover:text-neutral-300">
                            <SelectValue placeholder={DEFAULT_PLATFORM_DOMAIN} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              {PLATFORM_DOMAINS.map((domain) => (
                                <SelectItem key={domain} value={domain}>
                                  {domain}
                                </SelectItem>
                              ))}
                              {userDomains.length > 0 &&
                                userDomains.map((domain) => (
                                  <SelectItem key={domain.id} value={domain.domain!}>
                                    {domain.domain}
                                  </SelectItem>
                                ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        <div className="h-4 w-px bg-neutral-200 dark:bg-border" />
                        <input
                          placeholder="short-link"
                          maxLength={LINK_ALIAS_MAX_LENGTH}
                          className="h-full flex-1 border-0 bg-transparent px-3 text-[13px] font-medium text-neutral-900 dark:text-foreground placeholder:text-neutral-400 focus:outline-none"
                          {...field}
                        />
                        <div className="flex h-full items-center border-l border-neutral-200 dark:border-border px-2">
                          {generateAliasMutation.isLoading ? (
                            <IconLoader2
                              size={16}
                              stroke={1.5}
                              className="animate-spin text-neutral-400"
                            />
                          ) : generatedAliases.length > 0 ? (
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => cycleAlias("up")}
                                aria-label="Previous alias suggestion"
                                className="rounded p-0.5 text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600"
                              >
                                <IconChevronUp size={14} stroke={1.5} />
                              </button>
                              <button
                                type="button"
                                onClick={() => cycleAlias("down")}
                                aria-label="Next alias suggestion"
                                className="rounded p-0.5 text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600"
                              >
                                <IconChevronDown size={14} stroke={1.5} />
                              </button>
                            </div>
                          ) : !isProUser ? (
                            <UpgradeAliasPopover />
                          ) : (
                            <button
                              type="button"
                              onClick={handleRegenerateClick}
                              aria-label="Generate alias suggestions"
                              className="rounded p-1 text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600"
                            >
                              <IconSparkles size={16} stroke={1.5} />
                            </button>
                          )}
                        </div>
                      </div>
                    </FormControl>
                    <AnimatePresence>
                      {generatedAliases.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                        >
                          <FormDescription className="flex justify-between text-[12px] text-neutral-400">
                            <motion.span key={currentAliasIndex}>
                              {currentAliasIndex < 0
                                ? `${generatedAliases.length} ${generatedAliases.length === 1 ? "suggestion" : "suggestions"}`
                                : `Suggestion ${currentAliasIndex + 1} of ${generatedAliases.length}`}
                            </motion.span>
                            <motion.span
                              className="cursor-pointer text-neutral-500 hover:text-neutral-700 dark:text-neutral-400 dark:hover:text-neutral-300"
                              onClick={handleRegenerateClick}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              Regenerate
                            </motion.span>
                          </FormDescription>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Note */}
              <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Note
                    </FormLabel>
                    <FormControl>
                      <Input
                        maxLength={LINK_NOTE_MAX_LENGTH}
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Add a note to your link
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Tags */}
              <FormField
                control={form.control}
                name="tags"
                render={() => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Tags
                    </FormLabel>
                    <FormControl>
                      <div className="relative">
                        <div className="mb-2 flex flex-wrap gap-2">
                          {tags.map((tag) => (
                            <div
                              key={tag}
                              className="flex items-center gap-1 rounded-md bg-neutral-100 dark:bg-muted px-2 py-1 text-[12px] text-neutral-600 dark:text-neutral-400"
                            >
                              <span>{tag}</span>
                              <button
                                type="button"
                                onClick={() => removeTag(tag)}
                                aria-label={`Remove tag ${tag}`}
                                className="text-neutral-400 hover:text-neutral-600"
                              >
                                <IconX size={12} stroke={1.5} />
                              </button>
                            </div>
                          ))}
                        </div>
                        <div className="relative">
                          <Input
                            placeholder="Add tags (press Enter to add)"
                            className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                            value={tagInput}
                            onChange={(e) => {
                              setTagInput(e.target.value);
                              setShowTagDropdown(true);
                            }}
                            onKeyDown={handleTagKeyDown}
                            onBlur={() => {
                              setTimeout(() => setShowTagDropdown(false), 200);
                            }}
                            onFocus={() => {
                              setShowTagDropdown(true);
                            }}
                          />

                          {/* Tag dropdown */}
                          {showTagDropdown && filteredTags.length > 0 && (
                            <div className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-neutral-200 dark:border-border bg-white dark:bg-card shadow-md">
                              {filteredTags.map((tag) => (
                                <button
                                  type="button"
                                  key={tag}
                                  className="block w-full cursor-pointer px-4 py-2 text-left text-[13px] hover:bg-neutral-50 dark:hover:bg-accent/50"
                                  onMouseDown={(e) => {
                                    e.preventDefault(); // Prevent input blur
                                    addTag(tag);
                                  }}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Add tags to categorize your links. Press Enter to add a tag or select from
                      existing tags.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Campaign */}
              <FormField
                control={form.control}
                name="campaignId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Campaign
                    </FormLabel>
                    <Select
                      value={field.value != null ? field.value.toString() : "none"}
                      onValueChange={(value) => {
                        field.onChange(value === "none" ? null : Number(value));
                      }}
                    >
                      <FormControl>
                        <SelectTrigger className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] text-neutral-900 dark:text-foreground">
                          <SelectValue placeholder="No campaign" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No campaign</SelectItem>
                        {campaigns?.map((campaign) => (
                          <SelectItem key={campaign.id} value={campaign.id.toString()}>
                            {campaign.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {isProUser && selectedCampaign ? (
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        Will stamp{" "}
                        <code className="rounded bg-neutral-100 dark:bg-muted px-1 py-0.5 text-[11px]">
                          utm_campaign={selectedCampaign.slug}
                          {selectedCampaign.utmSource &&
                            `, utm_source=${selectedCampaign.utmSource}`}
                          {selectedCampaign.utmMedium &&
                            `, utm_medium=${selectedCampaign.utmMedium}`}
                        </code>{" "}
                        onto this link. Values you enter yourself are kept.
                      </FormDescription>
                    ) : (
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        Group this link into a campaign (optional)
                      </FormDescription>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Submit: right after the essentials so it's reachable without opening the
                advanced sections. It stays pinned to the bottom of the viewport while the
                form is on screen; below md it sits last so it stays pinned all the way down.
                Its pending state stays opaque because it floats over form fields. */}
            <div className="sticky bottom-[max(1rem,env(safe-area-inset-bottom))] z-10 max-md:order-last">
              <Button
                type="submit"
                className="w-full bg-blue-600 text-[13px] hover:bg-blue-700 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:bg-blue-500 disabled:opacity-100"
                disabled={formUpdateMutation.isLoading}
              >
                {formUpdateMutation.isLoading ? "Creating..." : "Create Link"}
              </Button>
              {/* Pinned over scrolling fields, so it needs its own surface. */}
              <SlowCreateHint
                pending={formUpdateMutation.isLoading}
                subject="link"
                className="mt-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 dark:border-border dark:bg-card"
              />
            </div>

            {/* Custom Metadata Section */}
            <SectionToggle
              title="Custom Social Media Previews"
              description="Personalize your link previews with custom metadata settings"
              isOpen={isCustomMetadataOpen}
              onToggle={() => setIsCustomMetadataOpen(!isCustomMetadataOpen)}
              badge={!isProUser ? <PlanBadge plan="Pro" /> : undefined}
            >
              <FormField
                control={form.control}
                name="metadata.title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Custom Title
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Custom title for your link"
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                        onChange={(e) => {
                          field.onChange(e);
                          setMetaData((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }));
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="metadata.description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Custom Description
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Custom description for your link"
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px] placeholder:text-neutral-400"
                        onChange={(e) => {
                          field.onChange(e);
                          setMetaData((prev) => ({
                            ...prev,
                            description: e.target.value,
                          }));
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="metadata.image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Custom Image
                    </FormLabel>
                    <FormControl>
                      <OgImageUploader
                        value={field.value}
                        onChange={(image) => {
                          field.onChange(image);
                          setMetaData((prev) => ({
                            ...prev,
                            image: image || "",
                          }));
                        }}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </SectionToggle>

            {/* UTM Parameters Section */}
            <SectionToggle
              title="UTM Parameters"
              description="Add UTM parameters for campaign tracking"
              isOpen={isUtmParamsOpen}
              onToggle={() => setIsUtmParamsOpen(!isUtmParamsOpen)}
              badge={!isProUser ? <PlanBadge plan="Pro" /> : undefined}
            >
              {isUltraUser && (
                <div className="flex justify-end">
                  <UtmTemplateSelector
                    onSelect={(params) => {
                      form.setValue("utmParams.utm_source", params.utm_source ?? "");
                      form.setValue("utmParams.utm_medium", params.utm_medium ?? "");
                      form.setValue("utmParams.utm_campaign", params.utm_campaign ?? "");
                      form.setValue("utmParams.utm_term", params.utm_term ?? "");
                      form.setValue("utmParams.utm_content", params.utm_content ?? "");
                    }}
                  />
                </div>
              )}
              <UtmParamsForm form={form} disabled={!isProUser} />
            </SectionToggle>

            {/* Link Cloaking Section */}
            <SectionToggle
              title="Link Cloaking"
              description="Keep your short URL visible while showing destination content"
              isOpen={isLinkCloakingOpen}
              onToggle={() => setIsLinkCloakingOpen(!isLinkCloakingOpen)}
              badge={!isUltraUser ? <PlanBadge plan="Ultra" /> : undefined}
              highlighted={!!form.watch("cloaking")}
            >
              <FormField
                control={form.control}
                name="cloaking"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-neutral-200 dark:border-border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                        Enable Link Cloaking
                      </FormLabel>
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        Visitors see your short URL while viewing the destination page.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        {isCheckingIframeable && (
                          <IconLoader2
                            size={14}
                            stroke={1.5}
                            className="animate-spin text-neutral-400"
                          />
                        )}
                        <Switch
                          checked={field.value ?? false}
                          onCheckedChange={field.onChange}
                          disabled={!isUltraUser || !destinationURL || isCheckingIframeable}
                        />
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />

              {!isUltraUser && (
                <p className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                  Link cloaking is an Ultra plan feature.
                </p>
              )}

              {!destinationURL && isUltraUser && (
                <p className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                  Enter a destination URL above to enable link cloaking.
                </p>
              )}

              {iframeableResult === true && cloakingEnabled && (
                <p className="text-[12px] text-green-600 dark:text-emerald-400">
                  This URL can be cloaked successfully.
                </p>
              )}

              {iframeableResult === false && (
                <p className="text-[12px] text-amber-600 dark:text-amber-400">
                  This website doesn&apos;t allow cloaking. Try a different URL.
                </p>
              )}
            </SectionToggle>

            {/* Verified Clicks Section */}
            <SectionToggle
              title="Verified Clicks"
              description="Tell real visitors apart from automated traffic"
              isOpen={isVerifiedClicksOpen}
              onToggle={() => setIsVerifiedClicksOpen(!isVerifiedClicksOpen)}
              badge={!isProUser ? <PlanBadge plan="Pro" /> : undefined}
              highlighted={!!form.watch("verifiedClicksEnabled")}
            >
              <FormField
                control={form.control}
                name="verifiedClicksEnabled"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-neutral-200 dark:border-border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                        Enable Verified Clicks
                      </FormLabel>
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        With this on, your analytics shows which clicks came from real visitors, not
                        automated traffic — so you can tell real engagement apart from noise.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value ?? false}
                        onCheckedChange={field.onChange}
                        disabled={!isProUser}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
              {!isProUser && (
                <p className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                  Verified clicks are available on Pro and Ultra plans.
                </p>
              )}
            </SectionToggle>

            {/* Geotargeting Rules Section */}
            <GeoRulesForm
              form={form}
              disabled={!isProUser}
              maxRules={isUltraUser ? undefined : 3}
              isUnlimited={isUltraUser}
            />

            {/* Optional Settings Section */}
            <SectionToggle
              title="Optional Settings"
              description="Configure additional options for your link"
              isOpen={isOptionalSettingsOpen}
              onToggle={() => setIsOptionalSettingsOpen(!isOptionalSettingsOpen)}
            >
              <FormField
                control={form.control}
                name="activateAt"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Go live at
                    </FormLabel>
                    {!userSubscription.isLoading && !isProUser && (
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        You need to be on a{" "}
                        <UpgradeCta
                          requiredPlan="pro"
                          source="link_schedule"
                          className="font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400"
                        >
                          Pro plan
                        </UpgradeCta>{" "}
                        to schedule links
                      </FormDescription>
                    )}
                    <FormControl>
                      <DateTimePicker
                        value={field.value ?? null}
                        onChange={field.onChange}
                        placeholder="Immediately"
                        disabled={!isProUser}
                        className="h-9 border-neutral-200 dark:border-border text-[13px]"
                      />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Visitors see a &quot;not live yet&quot; page until this time
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="disableLinkAfterClicks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Disable after clicks
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="number"
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px]"
                      />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Deactivate the link after a certain number of clicks. Leave empty to never
                      disable
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="disableLinkAfterDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Disable after date
                    </FormLabel>
                    <FormControl>
                      <LinkExpirationDatePicker setSeletectedDate={field.onChange} />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Deactivate the link after a certain date
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                disabled={!isProUser}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[13px] font-medium text-neutral-700 dark:text-neutral-300">
                      Password
                    </FormLabel>
                    {!userSubscription.isLoading && !isProUser && (
                      <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                        You need to be on a{" "}
                        <UpgradeCta
                          requiredPlan="pro"
                          source="link_password"
                          className="font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400"
                        >
                          Pro plan
                        </UpgradeCta>{" "}
                        to create password protected links
                      </FormDescription>
                    )}
                    <FormControl>
                      <Input
                        {...field}
                        type="password"
                        className="h-9 border-neutral-200 dark:border-border bg-white dark:bg-card text-[13px]"
                      />
                    </FormControl>
                    <FormDescription className="text-[12px] text-neutral-400 dark:text-muted-foreground">
                      Set a password to protect your link
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </SectionToggle>
          </form>
        </Form>
      </div>
      <div className="hidden items-center justify-center md:flex">
        <div className="h-screen border-r border-neutral-200 dark:border-border" />
      </div>
      <div className="mt-4 flex flex-col gap-4 md:col-span-5 md:mt-0">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-neutral-900 dark:text-foreground">
            How users see your link
          </h1>
          <p className="text-[13px] text-neutral-400">
            This is how your link will be displayed to users on social platforms
          </p>
        </div>
        <LinkPreviewComponent
          destinationURL={destinationURL}
          metaTitle={metaData.title}
          metaDescription={metaData.description}
          metaImage={metaData.image}
          favicon={metaData.favicon}
          isLoading={isFetchingMetadata}
        />
      </div>
    </section>
  );
}
