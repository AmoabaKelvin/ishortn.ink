import SafetyReviewApprovedEmail from "@/emails/safety-review-approved";
import { getAppUrl } from "@/lib/constants/domains";

import { EMAIL_FROM_SYSTEM, sendEmail } from "./send-email";

/** Tells the user a destination they asked us to review can be shortened. False if not sent. */
export function sendSafetyReviewApprovedEmail(input: {
  reviewId: number;
  userId: string;
  toEmail: string;
  toName?: string | null;
  url: string;
}): Promise<boolean> {
  return sendEmail({
    template: "safety-review-approved",
    from: EMAIL_FROM_SYSTEM,
    recipientId: input.userId,
    to: input.toEmail,
    essential: true,
    subject: "Your link is ready to create",
    react: SafetyReviewApprovedEmail({
      userName: input.toName,
      url: input.url,
      createUrl: getAppUrl(`/dashboard/link/new?url=${encodeURIComponent(input.url)}`),
    }),
    context: { reviewId: input.reviewId },
  });
}
