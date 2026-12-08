export const MAX_SLUG_LENGTH = 100;
// The server's minimum handle length (bio-page.input.ts).
export const MIN_SLUG_LENGTH = 3;

export const toSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "-");

/** The handle suggested for a page drafted on the multi-link QR code page; "" when too short. */
export const draftHandle = (title: string) => {
  const handle = toSlug(title)
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, "");
  return handle.length >= MIN_SLUG_LENGTH ? handle : "";
};

/** Whether a create failed because of the handle itself (taken or reserved). */
export const isHandleError = (error: { message: string; data?: { code?: string } | null }) =>
  error.data?.code === "CONFLICT" ||
  (error.data?.code === "BAD_REQUEST" && /handle is reserved/i.test(error.message));
