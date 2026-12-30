import { z } from "zod";
import {
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MAX_LENGTH,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MIN_LENGTH,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_LENGTH,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_LENGTH,
    LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
} from "openquok-common";

const launchShowcaseChartTabSchema = z.enum([
    "top",
    "rising",
    "new",
    "video",
    "text",
    "images",
    "useful_insights",
]);

const launchShowcasePlatformFilterSchema = z.enum([
    "x",
    "facebook",
    "instagram",
    "threads",
    "tiktok",
    "youtube",
]);

export const launchShowcaseChartQuerySchema = z.object({
    windowDays: z.coerce
        .number()
        .int()
        .catch(7)
        .refine((n) => n === 7 || n === 30 || n === 90, {
            message: "windowDays must be 7, 30, or 90",
        }),
    tab: launchShowcaseChartTabSchema.optional().default("top"),
    platform: launchShowcasePlatformFilterSchema.optional(),
    search: z
        .string()
        .trim()
        .max(200)
        .optional()
        .transform((v) => (v && v.length > 0 ? v : undefined)),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).max(10_000).optional().default(0),
});

export type LaunchShowcaseChartQuerySchemaType = z.infer<typeof launchShowcaseChartQuerySchema>;

const launchSkuSchema = z.enum(["free", "standard", "premium"]);

const launchShowcaseProductCatalogSortSchema = z.enum(["newest", "name"]);

const launchShowcaseProductTagSlugSchema = z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message: "Tag slug must be lowercase letters, numbers, and single hyphens",
    });

export const launchShowcaseProductCatalogQuerySchema = z.object({
    q: z
        .string()
        .trim()
        .max(200)
        .optional()
        .transform((v) => (v && v.length > 0 ? v : undefined)),
    tag: launchShowcaseProductTagSlugSchema.optional(),
    tags: z
        .string()
        .trim()
        .max(2000)
        .optional()
        .transform((v) => {
            if (!v) return undefined;
            const parts = v
                .split(",")
                .map((s) => s.trim().toLowerCase())
                .filter((s) => s.length > 0);
            return parts.length > 0 ? parts : undefined;
        }),
    sort: launchShowcaseProductCatalogSortSchema.optional().default("newest"),
    launchSku: launchSkuSchema.optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    offset: z.coerce.number().int().min(0).max(10_000).optional().default(0),
});

export type LaunchShowcaseProductCatalogQuerySchemaType = z.infer<
    typeof launchShowcaseProductCatalogQuerySchema
>;

export const launchShowcaseProductTagsQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(500).optional().default(200),
});

export type LaunchShowcaseProductTagsQuerySchemaType = z.infer<
    typeof launchShowcaseProductTagsQuerySchema
>;

const listingSlugSchema = z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
        message: "Slug must be lowercase letters, numbers, and single hyphens",
    });

export const launchShowcaseSlugParamSchema = z.object({
    slug: listingSlugSchema,
});

export const launchShowcaseSlugAvailabilityQuerySchema = z.object({
    slug: listingSlugSchema,
    excludeEntryId: z.string().uuid().optional(),
});

export const launchShowcaseEntryIdParamSchema = z.object({
    entryId: z.string().uuid(),
});

export const launchShowcaseUpsertEntryBodySchema = z.object({
    productProfileId: z.string().uuid(),
    slug: listingSlugSchema,
    /** Maker-selected launch plan (persisted on the listing). */
    targetLaunchSku: launchSkuSchema.optional(),
    integrationIds: z.array(z.string().uuid()).max(32).default([]),
    postUrls: z.array(z.string().url().max(2000)).max(20).default([]),
});

export const launchShowcaseQueueEntryBodySchema = z.object({
    launchSku: launchSkuSchema.optional(),
});

export const launchShowcaseImportPostBodySchema = z.object({
    postUrl: z.string().url().max(2000),
    integrationId: z.string().uuid(),
});

export const launchShowcasePreviewOwnedPostBodySchema = launchShowcaseImportPostBodySchema;

export const launchShowcaseAdminReviewBodySchema = z.object({
    status: z.enum(["approved", "rejected"]),
    rejectionReason: z.string().trim().max(2000).optional(),
});

export const launchShowcasePostGroupIdParamSchema = z.object({
    postGroupId: z.string().uuid(),
});

export const launchShowcaseNoteIdParamSchema = z.object({
    noteId: z.string().uuid(),
});

export const launchShowcaseCreateNoteBodySchema = z.object({
    promptKey: z.enum(LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS),
    questionText: z
        .string()
        .trim()
        .min(LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_LENGTH)
        .max(LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_LENGTH)
        .optional(),
    body: z
        .string()
        .trim()
        .min(LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MIN_LENGTH)
        .max(LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MAX_LENGTH),
    authorProductProfileId: z.string().uuid().nullable().optional(),
});

export const launchShowcaseRateNoteBodySchema = z.object({
    rating: z.enum(["not_helpful", "somewhat_helpful", "helpful"]),
});

export const launchShowcaseClaimIdParamSchema = z.object({
    claimId: z.string().uuid(),
});

export const launchShowcaseClaimPublicQuerySchema = z.object({
    token: z.string().trim().min(16).max(256),
});

const launchShowcasePreviewShareTokenSchema = z.string().trim().min(16).max(256);

export const launchShowcasePreviewShareTokenParamSchema = z.object({
    token: launchShowcasePreviewShareTokenSchema,
});

export const launchShowcaseProductReviewIdParamSchema = z.object({
    reviewId: z.string().uuid(),
});

export const launchShowcaseUpsertProductReviewBodySchema = z.object({
    rating: z.number().int().min(1).max(5),
    body: z.string().trim().max(4_000).nullish(),
});

export const launchShowcaseProductReviewReplyBodySchema = z.object({
    body: z.string().trim().min(1).max(4_000),
});

export const launchShowcaseProductReviewReportBodySchema = z.object({
    reason: z.string().trim().max(500).optional(),
});

export const launchShowcaseProductUpdatesListQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
    offset: z.coerce.number().int().min(0).max(10_000).optional().default(0),
});

export type LaunchShowcaseProductUpdatesListQuerySchemaType = z.infer<
    typeof launchShowcaseProductUpdatesListQuerySchema
>;

export const launchShowcaseProductUpdateIdParamSchema = z.object({
    updateId: z.string().uuid(),
});

export const launchShowcaseProductUpdateCommentIdParamSchema = z.object({
    commentId: z.string().uuid(),
});

export const launchShowcaseCreateProductUpdateBodySchema = z.object({
    title: z.string().trim().max(200).optional(),
    body: z.string().trim().min(1).max(20_000),
    captureMetricsSnapshot: z.boolean().optional().default(true),
});

export const launchShowcasePatchProductUpdateBodySchema = z
    .object({
        title: z.string().trim().max(200).nullish(),
        body: z.string().trim().min(1).max(20_000).optional(),
    })
    .refine((v) => v.title !== undefined || v.body !== undefined, {
        message: "At least one of title or body is required",
    });

export const launchShowcaseProductUpdateCommentBodySchema = z.object({
    body: z.string().trim().min(1).max(20_000),
});

export const launchShowcaseAdminCreateClaimBodySchema = z.object({
    recipientEmail: z.string().trim().email().max(320),
    businessName: z.string().trim().min(1).max(120),
    tagline: z.string().trim().max(200).optional(),
    logoUrl: z.string().trim().url().max(2000).optional(),
    sourceUrl: z.string().trim().url().max(2000).optional(),
    productProfileId: z.string().uuid().optional(),
    expiresAt: z.string().datetime().optional(),
});

export const launchShowcaseEmbedQuerySchema = z.object({
    url: z.string().trim().min(1).max(2048).url({ message: "url must be a valid http(s) permalink" }),
});

export const launchShowcaseShowcasePostIdParamSchema = z.object({
    postId: z.string().uuid(),
});

export const launchShowcaseEntryShowcasePostParamSchema = z.object({
    entryId: z.string().uuid(),
    showcasePostId: z.string().uuid(),
});

export type LaunchShowcaseUpsertEntryBodySchemaType = z.infer<typeof launchShowcaseUpsertEntryBodySchema>;