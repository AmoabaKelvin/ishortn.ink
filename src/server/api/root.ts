import { abuseRouter } from "./routers/abuse/abuse.procedure";
import { accountDeletionRouter } from "./routers/account-deletion/account-deletion.procedure";
import { accountTransferRouter } from "./routers/account-transfer/account-transfer.procedure";
import { adminRouter } from "./routers/admin/admin.procedure";
import { aiRouter } from "./routers/ai/ai.procedure";
import { attributionRouter } from "./routers/attribution/attribution.procedure";
import { audienceFeedbackRouter } from "./routers/audience-feedback/audience-feedback.procedure";
import { billingRouter } from "./routers/billing/billing.procedure";
import { bioPageRouter } from "./routers/bio-page/bio-page.procedure";
import { campaignRouter } from "./routers/campaign/campaign.procedure";
import { changelogRouter } from "./routers/changelog/changelog.procedure";
import { customDomainRouter } from "./routers/domains/domains.procedure";
import { feedbackRouter } from "./routers/feedback/feedback.procedure";
import { folderRouter } from "./routers/folder/folder.procedure";
import { geoRulesRouter } from "./routers/geo-rules/geo-rules.router";
import { lemonsqueezyRouter } from "./routers/lemonsqueezy/lemonsqueezy.procedure";
import { linkMilestoneRouter } from "./routers/link-milestone/link-milestone.procedure";
import { linkRouter } from "./routers/link/link.procedure";
import { planLimitsRouter } from "./routers/plan-limits/plan-limits.procedure";
import { qrCodeRouter } from "./routers/qrcode/qrcode.procedure";
import { scheduledReportRouter } from "./routers/scheduled-report/scheduled-report.procedure";
import { siteSettingsRouter } from "./routers/settings/settings.procedure";
import { statsShareRouter } from "./routers/stats-share/stats-share.procedure";
import { subscriptionsRouter } from "./routers/subscriptions/subscriptions.procedure";
import { tagRouter } from "./routers/tag/tag.router";
import { teamRouter } from "./routers/team/team.procedure";
import { tokenRouter } from "./routers/token/token.procedure";
import { userRouter } from "./routers/user/user.procedure";
import { utmTemplateRouter } from "./routers/utm-template/utm-template.router";
import { webhookRouter } from "./routers/webhook/webhook.procedure";
import { createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  abuse: abuseRouter,
  accountDeletion: accountDeletionRouter,
  accountTransfer: accountTransferRouter,
  admin: adminRouter,
  link: linkRouter,
  statsShare: statsShareRouter,
  scheduledReport: scheduledReportRouter,
  token: tokenRouter,
  lemonsqueezy: lemonsqueezyRouter,
  subscriptions: subscriptionsRouter,
  qrCode: qrCodeRouter,
  customDomain: customDomainRouter,
  feedback: feedbackRouter,
  audienceFeedback: audienceFeedbackRouter,
  billing: billingRouter,
  ai: aiRouter,
  attribution: attributionRouter,
  siteSettings: siteSettingsRouter,
  tag: tagRouter,
  folder: folderRouter,
  utmTemplate: utmTemplateRouter,
  changelog: changelogRouter,
  team: teamRouter,
  user: userRouter,
  geoRules: geoRulesRouter,
  linkMilestone: linkMilestoneRouter,
  bioPage: bioPageRouter,
  campaign: campaignRouter,
  planLimits: planLimitsRouter,
  webhook: webhookRouter,
});

export type AppRouter = typeof appRouter;
