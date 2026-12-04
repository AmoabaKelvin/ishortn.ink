import { env } from "@/env.mjs";
import { formatAccountDeletionLabel } from "@/lib/account-deletion/labels";
import { formatAudienceFeedbackLabel } from "@/lib/audience-feedback/labels";
import { logger } from "@/lib/logger";

import type { Feedback } from "@/server/db/schema";

const log = logger.child({ notification: "discord" });

export type DiscordEmbedField = {
  name: string;
  value: string;
  inline?: boolean;
};

export type DiscordEmbed = {
  title?: string;
  description?: string;
  color?: number;
  fields?: DiscordEmbedField[];
  timestamp?: string;
  footer?: {
    text: string;
  };
};

export type DiscordNotificationPayload = {
  content?: string;
  embeds?: DiscordEmbed[];
};

export const DISCORD_COLORS = {
  success: 0x22c55e,
  warning: 0xf59e0b,
  error: 0xef4444,
  info: 0x3b82f6,
  downgrade: 0xf97316,
} as const;

export async function sendDiscordNotification(
  payload: DiscordNotificationPayload,
): Promise<boolean> {
  const webhookUrl = env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    log.warn("DISCORD_WEBHOOK_URL not set; skipping notification");
    return false;
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      log.error(
        { status: response.status, statusText: response.statusText },
        "discord webhook returned non-ok status",
      );
      return false;
    }

    return true;
  } catch (error) {
    log.error({ err: error }, "failed to send discord notification");
    return false;
  }
}

const FEEDBACK_TYPE_LABELS = {
  bug: "Bug Report",
  feature: "Feature Request",
  question: "General Question",
} satisfies Record<Feedback["type"], string>;

const FEEDBACK_TYPE_COLORS = {
  bug: DISCORD_COLORS.error,
  feature: DISCORD_COLORS.info,
  question: DISCORD_COLORS.warning,
} satisfies Record<Feedback["type"], number>;

export async function sendFeedbackNotification(params: {
  userEmail: string;
  userName?: string | null;
  feedbackType: Feedback["type"];
  message: string;
  imageUrls?: string[];
}): Promise<boolean> {
  const { userEmail, userName, feedbackType, message, imageUrls } = params;

  const embed: DiscordEmbed = {
    title: FEEDBACK_TYPE_LABELS[feedbackType],
    color: FEEDBACK_TYPE_COLORS[feedbackType],
    fields: [
      {
        name: "From",
        value: userName ? `${userName} (${userEmail})` : userEmail,
        inline: true,
      },
      {
        name: "Type",
        value: FEEDBACK_TYPE_LABELS[feedbackType],
        inline: true,
      },
      {
        name: "Message",
        value: message.length > 1024 ? `${message.slice(0, 1021)}...` : message,
        inline: false,
      },
    ],
    timestamp: new Date().toISOString(),
    footer: {
      text: "iShortn Feedback",
    },
  };

  if (imageUrls && imageUrls.length > 0) {
    embed.fields!.push({
      name: "Attachments",
      value: imageUrls.map((url, i) => `[Image ${i + 1}](${url})`).join(" | "),
      inline: false,
    });
  }

  return sendDiscordNotification({ embeds: [embed] });
}

export async function sendDowngradeFeedbackNotification(params: {
  userEmail: string;
  userName?: string | null;
  fromPlan: string;
  toPlan: string;
  reason: string;
  additionalFeedback?: string;
}): Promise<boolean> {
  const { userEmail, userName, fromPlan, toPlan, reason, additionalFeedback } = params;

  const embed: DiscordEmbed = {
    title: "Subscription Downgrade",
    color: DISCORD_COLORS.downgrade,
    fields: [
      {
        name: "User",
        value: userName ? `${userName} (${userEmail})` : userEmail,
        inline: true,
      },
      {
        name: "Plan Change",
        value: `${fromPlan} → ${toPlan}`,
        inline: true,
      },
      {
        name: "Reason",
        value: reason,
        inline: false,
      },
    ],
    timestamp: new Date().toISOString(),
    footer: {
      text: "iShortn Feedback",
    },
  };

  if (additionalFeedback) {
    embed.fields!.push({
      name: "Additional Feedback",
      value: additionalFeedback,
      inline: false,
    });
  }

  return sendDiscordNotification({ embeds: [embed] });
}

function truncateDiscordField(value: string): string {
  return value.length > 1024 ? `${value.slice(0, 1021)}...` : value;
}

function formatOptionalDiscordValue(value?: string | null): string {
  if (!value) return "—";
  return truncateDiscordField(value);
}

export async function sendAbuseReportNotification(params: {
  shortUrl: string;
  destinationUrl?: string | null;
  category: string;
  reporterEmail?: string | null;
  details?: string | null;
}): Promise<boolean> {
  const embed: DiscordEmbed = {
    title: "Abuse Report",
    color: DISCORD_COLORS.error,
    fields: [
      { name: "Short Link", value: truncateDiscordField(params.shortUrl), inline: true },
      { name: "Category", value: params.category, inline: true },
      {
        name: "Destination",
        value: formatOptionalDiscordValue(params.destinationUrl),
        inline: false,
      },
      {
        name: "Reporter Email",
        value: formatOptionalDiscordValue(params.reporterEmail),
        inline: true,
      },
      {
        name: "Details",
        value: formatOptionalDiscordValue(params.details),
        inline: false,
      },
    ],
    timestamp: new Date().toISOString(),
    footer: {
      text: "iShortn Abuse Report",
    },
  };

  return sendDiscordNotification({ embeds: [embed] });
}

export async function sendAudienceFeedbackNotification(params: {
  userEmail: string;
  userName?: string | null;
  planSnapshot: string;
  role: string;
  useCase: string;
  monthlyVolume: string;
  acquisitionChannel: string;
  acquisitionDetail?: string | null;
  priorTool: string;
  switchReason?: string | null;
  magicFeature: string;
  upgradeReason?: string | null;
  upgradeBlocker?: string | null;
  improvementWish?: string | null;
}): Promise<boolean> {
  const embed: DiscordEmbed = {
    title: "Audience Feedback Survey",
    color: DISCORD_COLORS.info,
    fields: [
      {
        name: "User",
        value: params.userName ? `${params.userName} (${params.userEmail})` : params.userEmail,
        inline: true,
      },
      { name: "Plan", value: formatAudienceFeedbackLabel(params.planSnapshot), inline: true },
      { name: "Role", value: formatAudienceFeedbackLabel(params.role), inline: true },
      { name: "Use Case", value: formatAudienceFeedbackLabel(params.useCase), inline: true },
      {
        name: "Monthly Volume",
        value: formatAudienceFeedbackLabel(params.monthlyVolume),
        inline: true,
      },
      {
        name: "Acquisition Channel",
        value: formatAudienceFeedbackLabel(params.acquisitionChannel),
        inline: true,
      },
      {
        name: "Acquisition Detail",
        value: formatOptionalDiscordValue(params.acquisitionDetail),
        inline: false,
      },
      { name: "Prior Tool", value: formatAudienceFeedbackLabel(params.priorTool), inline: true },
      {
        name: "Switch Reason",
        value: formatOptionalDiscordValue(params.switchReason),
        inline: false,
      },
      {
        name: "Magic Feature",
        value: formatAudienceFeedbackLabel(params.magicFeature),
        inline: true,
      },
      {
        name: "Upgrade Reason",
        value: formatAudienceFeedbackLabel(params.upgradeReason),
        inline: false,
      },
      {
        name: "Upgrade Blocker",
        value: formatOptionalDiscordValue(params.upgradeBlocker),
        inline: false,
      },
      {
        name: "Improvement Wish",
        value: formatOptionalDiscordValue(params.improvementWish),
        inline: false,
      },
    ],
    timestamp: new Date().toISOString(),
    footer: {
      text: "iShortn Audience Feedback",
    },
  };

  return sendDiscordNotification({ embeds: [embed] });
}

export async function sendAccountDeletionNotification(params: {
  userEmail: string;
  userName?: string | null;
  planSnapshot: string;
  reason: string;
  destination?: string | null;
  improvement?: string | null;
  linksAffected: number;
}): Promise<boolean> {
  const embed: DiscordEmbed = {
    title: "Account Deleted",
    color: DISCORD_COLORS.error,
    fields: [
      {
        name: "User",
        value: params.userName ? `${params.userName} (${params.userEmail})` : params.userEmail,
        inline: true,
      },
      { name: "Plan", value: params.planSnapshot, inline: true },
      { name: "Links Blocked", value: String(params.linksAffected), inline: true },
      { name: "Reason", value: formatAccountDeletionLabel(params.reason), inline: false },
      {
        name: "Moving To",
        value: formatAccountDeletionLabel(params.destination),
        inline: true,
      },
      {
        name: "What We Could Have Done Better",
        value: formatOptionalDiscordValue(params.improvement),
        inline: false,
      },
    ],
    timestamp: new Date().toISOString(),
    footer: {
      text: "iShortn Offboarding",
    },
  };

  return sendDiscordNotification({ embeds: [embed] });
}

const BILLING_PROVIDER_NAMES = { lemonsqueezy: "Lemon Squeezy", paddle: "Paddle" } as const;

/**
 * A customer is billed by more than one live subscription. The account row tracks one of them;
 * the others bill without the app knowing and need to be cancelled or refunded at the provider.
 */
export async function sendDuplicateSubscriptionAlert(params: {
  provider: keyof typeof BILLING_PROVIDER_NAMES;
  userId: string;
  /** The subscription the account row holds, with its status. */
  trackedSubscription: string;
  untrackedSubscriptionIds: string[];
  /** What found it: the webhook event type, or `reconcile`. */
  source: string;
}): Promise<boolean> {
  const providerName = BILLING_PROVIDER_NAMES[params.provider];
  const embed: DiscordEmbed = {
    title: `Second live ${providerName} subscription`,
    description: `A customer has more than one live subscription. The account tracks one; the others are billing untracked and need to be cancelled or refunded in ${providerName}.`,
    color: DISCORD_COLORS.error,
    fields: [
      { name: "User", value: params.userId, inline: false },
      { name: "Tracked subscription", value: params.trackedSubscription, inline: true },
      {
        name: "Untracked subscriptions",
        value: params.untrackedSubscriptionIds.join(", "),
        inline: true,
      },
      { name: "Found by", value: params.source, inline: true },
    ],
    timestamp: new Date().toISOString(),
    footer: { text: "iShortn Billing" },
  };

  return sendDiscordNotification({ embeds: [embed] });
}

/** A user asked us to review a destination the safety check refused. No email address or URL path. */
export function sendSafetyReviewRequestNotification(params: {
  reviewId: number;
  host: string;
  outcome: string;
  accountAge: string;
  plan: string;
}): Promise<boolean> {
  return sendDiscordNotification({
    embeds: [
      {
        title: "Safety review requested",
        color: DISCORD_COLORS.warning,
        fields: [
          { name: "Host", value: truncateDiscordField(params.host), inline: true },
          { name: "Outcome", value: params.outcome, inline: true },
          { name: "Account age", value: params.accountAge, inline: true },
          { name: "Plan", value: params.plan, inline: true },
          { name: "Review", value: `#${params.reviewId}`, inline: true },
        ],
        timestamp: new Date().toISOString(),
        footer: { text: "iShortn Safety Reviews" },
      },
    ],
  });
}
