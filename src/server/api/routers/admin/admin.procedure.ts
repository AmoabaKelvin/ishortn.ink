import { getEntitlementOverview } from "@/server/lib/entitlements/overview";

import { createTRPCRouter, adminProcedure } from "../../trpc";
import * as inputs from "./admin.input";
import * as services from "./admin.service";

export const adminRouter = createTRPCRouter({
  getStats: adminProcedure.query(({ ctx }) => services.getStats(ctx)),

  getEntitlements: adminProcedure.query(({ ctx }) => getEntitlementOverview(ctx.db)),

  getRecentActivity: adminProcedure.query(({ ctx }) => services.getRecentActivity(ctx)),

  getDailyStats: adminProcedure.query(({ ctx }) => services.getDailyStats(ctx)),

  getRecentUsers: adminProcedure.query(({ ctx }) => services.getRecentUsers(ctx)),

  searchLinks: adminProcedure
    .input(inputs.searchLinksSchema)
    .query(({ ctx, input }) => services.searchLinks(ctx, input)),

  blockLink: adminProcedure
    .input(inputs.blockLinkSchema)
    .mutation(({ ctx, input }) => services.blockLink(ctx, input)),

  unblockLink: adminProcedure
    .input(inputs.unblockLinkSchema)
    .mutation(({ ctx, input }) => services.unblockLink(ctx, input)),

  searchBioPages: adminProcedure
    .input(inputs.searchBioPagesSchema)
    .query(({ ctx, input }) => services.searchBioPages(ctx, input)),

  unpublishBioPage: adminProcedure
    .input(inputs.unpublishBioPageSchema)
    .mutation(({ ctx, input }) => services.unpublishBioPage(ctx, input)),

  restoreBioPage: adminProcedure
    .input(inputs.restoreBioPageSchema)
    .mutation(({ ctx, input }) => services.restoreBioPage(ctx, input)),

  searchUsers: adminProcedure
    .input(inputs.searchUsersSchema)
    .query(({ ctx, input }) => services.searchUsers(ctx, input)),

  banUser: adminProcedure
    .input(inputs.banUserSchema)
    .mutation(({ ctx, input }) => services.banUser(ctx, input)),

  unbanUser: adminProcedure
    .input(inputs.unbanUserSchema)
    .mutation(({ ctx, input }) => services.unbanUser(ctx, input)),

  restrictUser: adminProcedure
    .input(inputs.restrictUserSchema)
    .mutation(({ ctx, input }) => services.restrictUser(ctx, input)),

  unrestrictUser: adminProcedure
    .input(inputs.unrestrictUserSchema)
    .mutation(({ ctx, input }) => services.unrestrictUser(ctx, input)),

  getBlockedDomains: adminProcedure.query(({ ctx }) => services.getBlockedDomains(ctx)),

  addBlockedDomain: adminProcedure
    .input(inputs.addBlockedDomainSchema)
    .mutation(({ ctx, input }) => services.addBlockedDomain(ctx, input)),

  removeBlockedDomain: adminProcedure
    .input(inputs.removeBlockedDomainSchema)
    .mutation(({ ctx, input }) => services.removeBlockedDomain(ctx, input)),

  getHeldDomains: adminProcedure.query(({ ctx }) => services.getHeldDomains(ctx)),

  approveHeldDomain: adminProcedure
    .input(inputs.approveHeldDomainSchema)
    .mutation(({ ctx, input }) => services.approveHeldDomain(ctx, input)),

  rejectHeldDomain: adminProcedure
    .input(inputs.rejectHeldDomainSchema)
    .mutation(({ ctx, input }) => services.rejectHeldDomain(ctx, input)),

  getFlaggedLinks: adminProcedure
    .input(inputs.getFlaggedLinksSchema)
    .query(({ ctx, input }) => services.getFlaggedLinks(ctx, input)),

  resolveFlaggedLink: adminProcedure
    .input(inputs.resolveFlaggedLinkSchema)
    .mutation(({ ctx, input }) => services.resolveFlaggedLink(ctx, input)),

  getSafetyReviews: adminProcedure
    .input(inputs.getSafetyReviewsSchema)
    .query(({ ctx, input }) => services.getSafetyReviews(ctx, input)),

  resolveSafetyReview: adminProcedure
    .input(inputs.resolveSafetyReviewSchema)
    .mutation(({ ctx, input }) => services.resolveSafetyReview(ctx, input)),

  // Analytics
  getAnalytics: adminProcedure
    .input(inputs.getAnalyticsSchema)
    .query(({ ctx, input }) => services.getAnalytics(ctx, input)),

  getActivityChart: adminProcedure
    .input(inputs.getActivityChartSchema)
    .query(({ ctx, input }) => services.getActivityChart(ctx, input)),

  getTopUsers: adminProcedure
    .input(inputs.getTopUsersSchema)
    .query(({ ctx, input }) => services.getTopUsers(ctx, input)),

  getTopLinks: adminProcedure
    .input(inputs.getTopLinksSchema)
    .query(({ ctx, input }) => services.getTopLinks(ctx, input)),

  getPeakPeriods: adminProcedure
    .input(inputs.getPeakPeriodsSchema)
    .query(({ ctx, input }) => services.getPeakPeriods(ctx, input)),

  getMonthlyBreakdown: adminProcedure
    .input(inputs.getMonthlyBreakdownSchema)
    .query(({ ctx, input }) => services.getMonthlyBreakdown(ctx, input)),

  getSystemHealth: adminProcedure.query(({ ctx }) => services.getSystemHealth(ctx)),

  getUserBaseSummary: adminProcedure
    .input(inputs.getUserBaseSummarySchema)
    .query(({ ctx, input }) => services.getUserBaseSummary(ctx, input)),

  getSubscriptionTimeline: adminProcedure
    .input(inputs.getSubscriptionTimelineSchema)
    .query(({ ctx, input }) => services.getSubscriptionTimeline(ctx, input)),

  getRecentSubscriptions: adminProcedure
    .input(inputs.getRecentSubscriptionsSchema)
    .query(({ ctx, input }) => services.getRecentSubscriptions(ctx, input)),

  getSignupAttribution: adminProcedure.query(({ ctx }) => services.getSignupAttribution(ctx)),

  getEmailSuppressions: adminProcedure.query(({ ctx }) => services.getEmailSuppressions(ctx)),
});
