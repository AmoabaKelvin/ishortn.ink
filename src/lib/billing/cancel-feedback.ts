/** Shortest written reason accepted with "Other reason"; shorter entries carried no reason at all. */
export const OTHER_REASON_MIN_LENGTH = 3;

/**
 * Whether the cancel/pause form can be sent: "Other reason" needs a few words of explanation,
 * every listed reason leaves the text optional. Shared by the modal and the tRPC inputs.
 */
export function isCancelFeedbackValid(reason: string | undefined, feedback: string | undefined) {
  if (reason !== "other") return true;
  return (feedback?.trim().length ?? 0) >= OTHER_REASON_MIN_LENGTH;
}

export const OTHER_REASON_FEEDBACK_MESSAGE = `Tell us in at least ${OTHER_REASON_MIN_LENGTH} characters what made you cancel`;
