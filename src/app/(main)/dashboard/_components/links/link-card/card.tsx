"use client";

import {
  IconArchive,
  IconCheck,
  IconClock,
  IconCopy,
  IconEye,
  IconFolder,
  IconClick,
} from "@tabler/icons-react";
import { AnimatePresence, motion } from "framer-motion";
import { useTransitionRouter } from "next-view-transitions";
import { useEffect, useState } from "react";

import { cn, daysSinceDate } from "@/lib/utils";
import { copyToClipboard } from "@/lib/utils/clipboard";

import { useSelection } from "../selection-context";
import { LinkActions } from "./actions";
import { DestinationDownBadge } from "./destination-down-badge";
import { LinkNoteTooltip } from "./note-tooltip";
import { LinkTargetingTooltip } from "./targeting-tooltip";

import type { LinkCardLink } from "./types";

type LinkProps = {
  link: LinkCardLink;
  onTagClick?: (tag: string) => void;
};

const Link = ({ link, onTagClick }: LinkProps) => {
  const heldClicks = link.heldClicks ?? 0;
  const router = useTransitionRouter();
  const { isSelectionMode, isSelected, toggleSelection } = useSelection();
  const selected = isSelected(link.id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const shortLink = `${link.domain}/${link.alias}`;
  const hasName = !!link.name && link.name !== "Untitled Link";

  const daysSinceLinkCreation = daysSinceDate(new Date(link.createdAt!));
  const scheduledFor =
    link.activateAt && new Date(link.activateAt) > new Date() ? new Date(link.activateAt) : null;
  const { tags, folder: folderInfo, createdBy } = link;

  const handleCardClick = (e: React.MouseEvent) => {
    if (isSelectionMode) {
      e.preventDefault();
      toggleSelection(link.id);
    }
  };

  return (
    <div
      role="presentation"
      className={cn(
        "group relative px-1 py-4 transition-colors",
        isSelectionMode && "cursor-pointer",
        selected && "bg-neutral-50 dark:bg-accent/50",
      )}
      onClick={handleCardClick}
    >
      <div className="flex items-center gap-3">
        {/* Checkbox */}
        <div
          className={cn(
            "flex shrink-0 items-center transition-all duration-150",
            isSelectionMode
              ? "w-5 opacity-100"
              : "w-0 overflow-hidden opacity-0 group-focus-within:w-5 group-focus-within:opacity-100 group-hover:w-5 group-hover:opacity-100 [@media(hover:none)]:w-5 [@media(hover:none)]:opacity-100",
          )}
        >
          <button
            type="button"
            aria-pressed={selected}
            aria-label={`Select ${shortLink}`}
            onClick={(e) => {
              e.stopPropagation();
              toggleSelection(link.id);
            }}
            className={cn(
              "flex h-[18px] w-[18px] items-center justify-center rounded border-[1.5px] transition-colors",
              selected
                ? "border-blue-600 bg-blue-600"
                : "border-neutral-300 bg-white dark:bg-card hover:border-neutral-400",
            )}
          >
            <AnimatePresence mode="wait">
              {selected && (
                <motion.div
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.1 }}
                >
                  <IconCheck size={11} stroke={3} className="text-white" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>

        {/* Content */}
        <div className="min-w-0 flex-1">
          {/* Title row */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="cursor-pointer truncate text-left text-[14px] font-medium text-neutral-900 dark:text-foreground transition-colors hover:text-neutral-600 dark:hover:text-neutral-400"
              onClick={(e) => {
                if (!isSelectionMode) {
                  e.stopPropagation();
                  router.push(`/dashboard/analytics/${link.alias}?domain=${link.domain}`);
                }
              }}
            >
              {hasName ? link.name : shortLink}
            </button>
            <button
              type="button"
              aria-label={copied ? `Copied ${shortLink}` : `Copy ${shortLink}`}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-600"
              onClick={async (e) => {
                e.stopPropagation();
                await copyToClipboard(`https://${shortLink}`);
                setCopied(true);
              }}
            >
              {copied ? (
                <IconCheck
                  size={14}
                  stroke={1.5}
                  className="text-emerald-600 dark:text-emerald-400"
                />
              ) : (
                <IconCopy size={14} stroke={1.5} />
              )}
            </button>
          </div>

          {/* Short link, shown under named links so it is never hidden behind a page title */}
          {hasName && (
            <p className="mt-0.5 truncate text-[12px] text-neutral-500 dark:text-neutral-400">
              {shortLink}
            </p>
          )}

          {/* Metadata row */}
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px]">
            <span className="text-neutral-400">
              {daysSinceLinkCreation === 0 ? "Today" : `${daysSinceLinkCreation}d`}
            </span>
            <span className="text-neutral-300">&middot;</span>
            <button
              type="button"
              className="max-w-[200px] cursor-pointer truncate text-left text-neutral-500 dark:text-neutral-400 underline-offset-2 transition-colors hover:text-neutral-900 dark:hover:text-foreground hover:underline sm:max-w-[300px]"
              onClick={(e) => {
                if (!isSelectionMode) {
                  e.stopPropagation();
                  window.open(link.url ?? "", "_blank");
                }
              }}
            >
              {link.url && link.url.length > 50 ? `${link.url.substring(0, 50)}...` : link.url}
            </button>

            {folderInfo && (
              <>
                <span className="text-neutral-300">&middot;</span>
                <button
                  className="inline-flex items-center gap-1 rounded-md text-neutral-500 dark:text-neutral-400 transition-colors hover:text-neutral-900 dark:hover:text-foreground"
                  onClick={(e) => {
                    if (!isSelectionMode) {
                      e.stopPropagation();
                      router.push(`/dashboard/folders/${folderInfo.id}`);
                    }
                  }}
                >
                  <IconFolder size={12} stroke={1.5} />
                  <span>{folderInfo.name}</span>
                </button>
              </>
            )}

            {tags.length > 0 && (
              <>
                <span className="text-neutral-300">&middot;</span>
                <span className="inline-flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <button
                      key={tag}
                      className="rounded bg-neutral-100 dark:bg-muted px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400 transition-colors hover:bg-neutral-200 dark:hover:bg-accent hover:text-neutral-700 dark:hover:text-neutral-300"
                      onClick={(e) => {
                        if (!isSelectionMode) {
                          e.stopPropagation();
                          onTagClick?.(tag);
                        }
                      }}
                    >
                      {tag}
                    </button>
                  ))}
                </span>
              </>
            )}

            {createdBy && (
              <>
                <span className="text-neutral-300">&middot;</span>
                <span className="inline-flex items-center gap-1 text-neutral-400">
                  {createdBy.imageUrl ? (
                    // eslint-disable-next-line next/no-img-element -- Clerk avatar URL is external and unsized; next/image would need a remote pattern per host
                    <img
                      src={createdBy.imageUrl}
                      alt={createdBy.name ?? "User"}
                      className="h-3.5 w-3.5 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-neutral-200 dark:bg-accent text-[9px] font-medium text-neutral-600 dark:text-neutral-400">
                      {(createdBy.name ?? "U").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[80px] truncate text-[11px]">
                    {createdBy.name ?? "Unknown"}
                  </span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-2">
          {link.note && <LinkNoteTooltip note={link.note} />}

          <LinkTargetingTooltip types={link.targetingTypes} />

          {link.destinationDown && <DestinationDownBadge down={link.destinationDown} />}

          {link.archived && (
            <span
              className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-border px-2 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
              title="Archived"
            >
              <IconArchive size={12} stroke={1.5} aria-hidden />
              <span className="sr-only sm:not-sr-only">Archived</span>
            </span>
          )}

          {link.cloaking && (
            <span
              className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-border px-2 py-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400"
              title="Link cloaking enabled"
            >
              <IconEye size={12} stroke={1.5} />
              Cloaked
            </span>
          )}

          {scheduledFor && (
            <span
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-500/30 px-2 py-1 text-[11px] font-medium text-blue-600 dark:text-blue-400"
              title={`Goes live ${scheduledFor.toLocaleString()}`}
            >
              <IconClock size={12} stroke={1.5} />
              Scheduled
            </span>
          )}

          <button
            type="button"
            aria-label={`${link.totalClicks.toLocaleString("en-US")} ${link.totalClicks === 1 ? "click" : "clicks"}${heldClicks > 0 ? `, ${heldClicks.toLocaleString("en-US")} more hidden` : ""}, view analytics`}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] tabular-nums text-neutral-500 dark:text-neutral-400 transition-colors hover:bg-neutral-100 dark:hover:bg-accent hover:text-neutral-900 dark:hover:text-foreground"
            onClick={(e) => {
              if (!isSelectionMode) {
                e.stopPropagation();
                router.push(`/dashboard/analytics/${link.alias}?domain=${link.domain}`);
              }
            }}
          >
            <IconClick size={14} stroke={1.5} />
            <span className="font-medium">{link.totalClicks.toLocaleString("en-US")}</span>
            {heldClicks > 0 && (
              <span className="text-neutral-400 dark:text-muted-foreground">
                +{heldClicks.toLocaleString("en-US")} hidden
              </span>
            )}
          </button>

          {!isSelectionMode && <LinkActions link={link} />}
        </div>
      </div>
    </div>
  );
};
export default Link;
