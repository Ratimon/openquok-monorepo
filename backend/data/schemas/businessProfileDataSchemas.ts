import {
    BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX,
    BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX,
    BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS,
    BUSINESS_PROFILE_MAX_ALTERNATIVES,
    BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS,
    BUSINESS_PROFILE_MAX_CATEGORIES,
    BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH,
    BUSINESS_PROFILE_MAX_GALLERY_URLS,
    BUSINESS_PROFILE_MAX_LOGO_LABEL_LENGTH,
    BUSINESS_PROFILE_MAX_PLATFORMS,
    BUSINESS_PROFILE_MAX_TECH_STACK,
    BUSINESS_PROFILE_MAX_TAGS,
    BUSINESS_PROFILE_MAX_TARGET_AUDIENCES,
    BUSINESS_PROFILE_MAX_USE_CASES,
    BUSINESS_PROFILE_PRICE_PERIODS,
    BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT,
    BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES,
    BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX,
    BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX,
    BUSINESS_PROFILE_PRICING_TYPES,
    BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH,
    type BusinessProfileData,
    normalizeBusinessProfileSlug,
} from "openquok-common";
import { z } from "zod";

const nullableTrimmedString = (max: number) =>
    z
        .union([z.string().max(max).trim(), z.null()])
        .optional()
        .transform((value) => {
            if (value === undefined) return undefined;
            if (value === null) return null;
            const trimmed = value.trim();
            return trimmed.length === 0 ? null : trimmed;
        });

const optionalHttpUrl = z
    .union([z.string().max(2000).trim(), z.null()])
    .optional()
    .transform((value) => {
        if (value === undefined) return undefined;
        if (value === null) return null;
        const trimmed = value.trim();
        if (trimmed.length === 0) return null;
        return trimmed;
    })
    .pipe(
        z.union([
            z.undefined(),
            z.null(),
            z.string().url("Must be a valid URL"),
        ])
    );

const optionalUsdAmount = z
    .union([z.number().nonnegative().finite(), z.null()])
    .optional();

const chartProductFaqEntrySchema = z.object({
    question: z.string().trim().max(BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX),
    answer: z.string().trim().max(BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX),
});

const chartProductFaqField = z
    .union([
        z.array(chartProductFaqEntrySchema).max(BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS),
        z.null(),
    ])
    .optional()
    .transform((value) => {
        if (value === undefined) return undefined;
        if (value === null) return null;
        const normalized = value
            .map((item) => ({
                question: item.question.trim().slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX),
                answer: item.answer.trim().slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX),
            }))
            .filter((item) => item.question.length > 0)
            .slice(0, BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS);
        return normalized.length === 0 ? null : normalized;
    });

function preprocessProfileSlugInput(value: unknown): unknown {
    if (value === undefined || value === null) return value;
    if (typeof value !== "string") return value;
    const normalized = normalizeBusinessProfileSlug(value);
    return normalized === "" ? null : normalized;
}

const slugField = z.preprocess(
    preprocessProfileSlugInput,
    nullableTrimmedString(120).pipe(
        z.union([
            z.undefined(),
            z.null(),
            z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
        ])
    )
);

export const businessProfileDataSchema = z
    .object({
        slug: slugField,
        category: nullableTrimmedString(200),
        categories: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_CATEGORIES)
            .nullable()
            .optional(),
        use_cases: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_USE_CASES)
            .nullable()
            .optional(),
        target_audiences: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_TARGET_AUDIENCES)
            .nullable()
            .optional(),
        platforms: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_PLATFORMS)
            .nullable()
            .optional(),
        tech_stack: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_TECH_STACK)
            .nullable()
            .optional(),
        alternatives: z
            .array(z.string().trim().min(1).max(200))
            .max(BUSINESS_PROFILE_MAX_ALTERNATIVES)
            .nullable()
            .optional(),
        pricing_type: z.enum(BUSINESS_PROFILE_PRICING_TYPES).nullable().optional(),
        tags: z
            .array(z.string().trim().min(1).max(80))
            .max(BUSINESS_PROFILE_MAX_TAGS)
            .nullable()
            .optional(),
        is_open_source: z.boolean().nullable().optional(),
        repository_url: optionalHttpUrl,
        launch_video_url: optionalHttpUrl,
        gallery_urls: z
            .array(z.string().max(2000).trim().min(1))
            .max(BUSINESS_PROFILE_MAX_GALLERY_URLS)
            .nullable()
            .optional(),
        gallery_labels: z
            .array(z.string().trim().max(BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH))
            .max(BUSINESS_PROFILE_MAX_GALLERY_URLS)
            .nullable()
            .optional(),
        logo_label: nullableTrimmedString(BUSINESS_PROFILE_MAX_LOGO_LABEL_LENGTH),
        social_x: optionalHttpUrl,
        social_github: optionalHttpUrl,
        social_instagram: optionalHttpUrl,
        social_linkedin: optionalHttpUrl,
        social_tiktok: optionalHttpUrl,
        social_facebook: optionalHttpUrl,
        social_youtube: optionalHttpUrl,
        social_bluesky: optionalHttpUrl,
        acquisition_listed: z.boolean().nullable().optional(),
        asking_price_usd: optionalUsdAmount,
        ttm_revenue_usd: optionalUsdAmount,
        monthly_revenue_usd: optionalUsdAmount,
        ttm_profit_usd: optionalUsdAmount,
        monthly_profit_usd: optionalUsdAmount,
        selling_reason: nullableTrimmedString(10_000),
        included_assets: z
            .array(z.enum(BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS))
            .nullable()
            .optional(),
        chart_changelog: nullableTrimmedString(20_000),
        chart_product_faq: chartProductFaqField,
        pricing_page: z
            .object({
                summary: nullableTrimmedString(BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX),
                source_url: optionalHttpUrl,
                verified_at: nullableTrimmedString(40),
                plans: z
                    .array(
                        z.object({
                            name: z.string().trim().min(1).max(BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX),
                            price_amount: optionalUsdAmount,
                            price_currency: nullableTrimmedString(8),
                            price_period: z.enum(BUSINESS_PROFILE_PRICE_PERIODS).nullable().optional(),
                            price_display: nullableTrimmedString(80),
                            description: nullableTrimmedString(500),
                            features: z
                                .array(z.string().trim().min(1).max(200))
                                .max(BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES)
                                .nullable()
                                .optional(),
                            highlighted: z.boolean().nullable().optional(),
                            sort_order: z.number().int().nullable().optional(),
                        })
                    )
                    .max(BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT)
                    .nullable()
                    .optional(),
            })
            .nullable()
            .optional(),
    })
    .strict()
    .superRefine((data, ctx) => {
        const reason = data.selling_reason?.trim() ?? "";
        const listed = Boolean(data.acquisition_listed);
        if (reason.length > 0 && reason.length < BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `Selling reason must be at least ${BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH} characters`,
                path: ["selling_reason"],
            });
        }
        if (listed && reason.length < BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `Selling reason is required (${BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH}+ characters) when listed for acquisition`,
                path: ["selling_reason"],
            });
        }
    });

export type ParsedBusinessProfileData = z.infer<typeof businessProfileDataSchema>;

export function parseBusinessProfileDataInput(
    value: Record<string, unknown> | undefined
): BusinessProfileData {
    const parsed = businessProfileDataSchema.parse(value ?? {});
    return parsed as BusinessProfileData;
}

export function parseBusinessProfileDataPatch(
    value: Record<string, unknown>
): BusinessProfileData {
    const parsed = businessProfileDataSchema.parse(value);
    return parsed as BusinessProfileData;
}
