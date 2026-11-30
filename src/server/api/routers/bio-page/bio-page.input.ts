import { z } from "zod";

import { emailCaptureSettingsSchema } from "@/components/bio/email-capture";
import { whatsappDetailsSchema } from "@/components/bio/whatsapp";

// "whatsapp" isn't a stored type: it's saved as a link block (see components/bio/whatsapp.ts).
export const bioBlockTypeSchema = z.enum([
  "link",
  "heading",
  "text",
  "social",
  "divider",
  "email",
  "whatsapp",
  "embed",
  "image",
  "email_capture",
]);

export const bioThemeSchema = z.object({
  preset: z.string().max(50).optional(),
  accentColor: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid color")
    .optional(),
  buttonStyle: z.enum(["rounded", "pill", "sharp", "outline"]).optional(),
  background: z
    .object({
      type: z.enum(["solid", "gradient"]),
      color: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
    })
    .optional(),
  font: z.string().max(50).optional(),
});

export const bioSocialLinkSchema = z.object({
  platform: z.string().min(1).max(50),
  // Accept a handle, email, bare domain, or full URL; the service canonicalizes
  // it into a real href via normalizeSocialUrl, so don't force .url() here.
  url: z.string().trim().min(1).max(2048),
});

export const bioSlugSchema = z
  .string()
  .min(3, "Handle must be at least 3 characters")
  .max(100)
  .regex(/^[a-z0-9_-]+$/, "Use lowercase letters, numbers, dashes, and underscores only");

export const createBioPageSchema = z.object({
  slug: bioSlugSchema,
  title: z.string().max(255).optional(),
  description: z.string().max(1000).optional(),
});

export const updateBioPageSchema = z.object({
  id: z.number(),
  slug: bioSlugSchema.optional(),
  title: z.string().max(255).nullish(),
  description: z.string().max(1000).nullish(),
  avatarUrl: z.string().nullish(), // base64 data URL or existing https URL; null clears it
  theme: bioThemeSchema.nullish(),
  socialImageUrl: z.string().nullish(),
  seoTitle: z.string().max(255).nullish(),
  seoDescription: z.string().max(500).nullish(),
  customDomain: z.string().max(255).nullish(),
  removeBranding: z.boolean().optional(),
});

export const bioPageIdSchema = z.object({ id: z.number() });

export const togglePublishedSchema = z.object({
  id: z.number(),
  isPublished: z.boolean(),
});

export const getPublicBioPageSchema = z.object({ slug: z.string() });
export const getPublicBioPageByDomainSchema = z.object({ domain: z.string() });

export const getBioPageAnalyticsSchema = z.object({
  id: z.number(),
  range: z.enum(["7d", "30d", "90d", "all"]).default("7d"),
});

// Block payload shared by add/update. The service interprets fields by block type.
const blockFieldsSchema = {
  title: z.string().max(255).nullish(),
  content: z.string().max(5000).nullish(), // text body
  url: z.string().max(2048).nullish(), // link/image destination, email address, embed source URL
  image: z.string().nullish(), // image blocks: base64 data URL (new upload) or the stored URL
  imageWidth: z.number().int().min(1).max(20000).nullish(), // image blocks: intrinsic size of `image`
  imageHeight: z.number().int().min(1).max(20000).nullish(),
  socials: z.array(bioSocialLinkSchema).max(20).optional(), // social blocks
  whatsapp: whatsappDetailsSchema.optional(), // WhatsApp blocks
  emailCapture: emailCaptureSettingsSchema.optional(), // email signup blocks (heading is `title`)
  scheduledAt: z.date().nullish(), // Ultra
  scheduledUntil: z.date().nullish(), // Ultra
};

export const addBioBlockSchema = z.object({
  bioPageId: z.number(),
  type: bioBlockTypeSchema,
  ...blockFieldsSchema,
});

export const updateBioBlockSchema = z.object({
  id: z.number(),
  isVisible: z.boolean().optional(),
  ...blockFieldsSchema,
});

export const blockIdSchema = z.object({ id: z.number() });

export const reorderBlocksSchema = z.object({
  bioPageId: z.number(),
  blockIds: z.array(z.number()),
});

export const listSubscribersSchema = z.object({
  bioPageId: z.number(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
});

export const subscriberIdSchema = z.object({ id: z.number() });

// Public signup form. `company_url_hp` is a honeypot: hidden from people, filled by bots.
export const subscribeSchema = z.object({
  blockId: z.number().int().positive(),
  email: z.string().max(1000),
  consent: z.boolean().optional(),
  company_url_hp: z.string().max(1000).optional(),
});

export type BioEditorBlockType = z.infer<typeof bioBlockTypeSchema>;
export type CreateBioPageInput = z.infer<typeof createBioPageSchema>;
export type UpdateBioPageInput = z.infer<typeof updateBioPageSchema>;
export type AddBioBlockInput = z.infer<typeof addBioBlockSchema>;
export type UpdateBioBlockInput = z.infer<typeof updateBioBlockSchema>;
export type ReorderBlocksInput = z.infer<typeof reorderBlocksSchema>;
export type ListSubscribersInput = z.infer<typeof listSubscribersSchema>;
export type SubscribeInput = z.infer<typeof subscribeSchema>;
export type BioThemeInput = z.infer<typeof bioThemeSchema>;

export const importLinktreeSchema = z.object({ url: z.string().trim().min(1).max(2048) });
export type ImportLinktreeInput = z.infer<typeof importLinktreeSchema>;

// Every link is safety-scanned before the page is saved, so one import takes a bounded number.
export const MAX_IMPORTED_LINKS = 100;

export const createBioPageFromImportSchema = createBioPageSchema.extend({
  avatar: z.string().startsWith("data:image/").nullish(), // the data URL importLinktree returns
  socials: z.array(bioSocialLinkSchema).max(20),
  socialsFirst: z.boolean(),
  links: z
    .array(z.object({ label: z.string().max(255), url: z.string().trim().min(1).max(2048) }))
    .max(MAX_IMPORTED_LINKS),
});
export type CreateBioPageFromImportInput = z.infer<typeof createBioPageFromImportSchema>;
