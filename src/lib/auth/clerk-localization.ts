// Clerk's sign-up/sign-in emails come from these senders (Clerk dashboard → Emails).
export const CLERK_VERIFICATION_SENDER = "notifications@ishortn.ink";
export const CLERK_PASSWORD_RESET_SENDER = "noreply@ishortn.ink";

// Delivery is healthy, so a missing email is usually in Spam or Promotions; say so on the screen.
const deliveryHint = (subject: string, sender: string) =>
  `${subject} comes from ${sender} and usually arrives within a minute. Not there? Check Spam or Promotions.`;

const codeHint = deliveryHint("The code", CLERK_VERIFICATION_SENDER);

// Clerk's card copy. The start steps are shared with the server-rendered form placeholders on the
// auth pages, which show the same header until Clerk replaces them. The verification strings keep
// Clerk's enUS default (@clerk/ui 1.44.3) and append the hint. Keys are the ones the cards
// actually render: the email-link card shows formSubtitle (not subtitle), and the sign-up code
// card uses formSubtitle as the input label, so only its subtitle changes.
export const clerkLocalization = {
  signIn: {
    start: { title: "Welcome back", subtitle: "Sign in to continue" },
    emailCode: { subtitle: `to continue to {{applicationName}}. ${codeHint}` },
    // Second factor and new-device check (/auth/sign-in/factor-two); newDeviceVerificationNotice
    // keeps its default and renders as a separate notice.
    emailCodeMfa: { subtitle: `to continue to {{applicationName}}. ${codeHint}` },
    forgotPassword: {
      subtitle_email: `First, enter the code sent to your email address. ${deliveryHint("The code", CLERK_PASSWORD_RESET_SENDER)}`,
    },
  },
  signUp: {
    start: { title: "Create your account", subtitle: "Start shortening in seconds" },
    emailLink: {
      formSubtitle: `Use the verification link sent to your email address. ${deliveryHint("It", CLERK_VERIFICATION_SENDER)}`,
    },
    emailCode: { subtitle: `Enter the verification code sent to your email. ${codeHint}` },
  },
};
