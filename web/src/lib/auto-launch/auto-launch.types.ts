import { z } from 'zod';

import { normalizeHttpUrlInputIfLikely } from '$lib/utils/normalizeHttpUrlInput';

import type {
	AutoLaunchExtensionConfig,
	AutoLaunchProfileSnapshot,
	BusinessProfileData
} from 'openquok-common';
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
	normalizeBusinessProfileSlug
} from 'openquok-common';

function preprocessProfileSlugInput(value: unknown): unknown {
	if (value === undefined || value === null) return value;
	if (typeof value !== 'string') return value;
	const normalized = normalizeBusinessProfileSlug(value);
	return normalized === '' ? null : normalized;
}

export type { BusinessProfileData };

export type BusinessProfileDto = {
	integrationCustomerId: string | null;
	productProfileId: string | null;
	name: string;
	tagline: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
};

export type AutoLaunchProductProfileKind = 'main' | 'directory_variant';

export type AutoLaunchProductProfileDto = {
	id: string;
	organizationId: string;
	integrationCustomerId: string | null;
	name: string;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	profileData: BusinessProfileData;
	profileKind: AutoLaunchProductProfileKind;
	parentProfileId: string | null;
	directorySiteKey: string | null;
	similarityToMainPercent: number | null;
	createdAt: string;
	updatedAt: string;
};

export type AutoLaunchDestinationDto = {
	id: string;
	providerSlug: string;
	name: string;
	shortDescription: string | null;
	submissionPath: 'extension' | 'auto';
	startUrl: string;
	sortOrder: number;
	opportunityDescription: string | null;
	opportunityTitle: string | null;
	opportunityDofollow: 'dofollow' | 'nofollow' | 'unknown' | null;
	opportunityCostTier: 'free' | 'freemium' | 'paid' | null;
	opportunityCostNote: string | null;
	siteDomainRating: number | null;
	siteMetricsUpdatedAt: string | null;
	siteTitle: string | null;
	pickerGroupKey: string | null;
	pickerGroupTitle: string | null;
	extensionConfig: AutoLaunchExtensionConfig;
};

export type AutoLaunchAdminDestinationDto = AutoLaunchDestinationDto & {
	linkDirectoryOpportunityId: string | null;
	isPublished: boolean;
	createdAt: string;
	updatedAt: string;
};

export type DirectoryLaunchProviderSummary = {
	identifier: string;
	name: string;
};

export type AutoLaunchUpsertResult = { ok: boolean; data?: AutoLaunchAdminDestinationDto; error?: string };

export type AutoLaunchSubmissionSyncStatus = 'pending' | 'synced' | 'stale';

export type AutoLaunchSubmissionDto = {
	id: string;
	organizationId: string;
	productProfileId: string;
	destinationId: string;
	status: string;
	listingUrl: string | null;
	listingDofollow: boolean;
	authEmail: string | null;
	intentCreatedAt: string | null;
	completedAt: string | null;
	listingSyncedAt: string | null;
	syncStatus: AutoLaunchSubmissionSyncStatus;
	createdAt: string;
	updatedAt: string;
};

export type AutoLaunchSubmissionIntentDto = {
	submissionId: string;
	launchToken: string;
	startUrl: string;
	providerSlug: string;
	profileSnapshot: AutoLaunchProfileSnapshot;
	extensionConfig: AutoLaunchExtensionConfig;
	steps: AutoLaunchExtensionConfig['steps'];
};

/** Form/API may send `null` for empty optional text fields. */
const optionalStringInput = z
	.union([z.string(), z.null(), z.undefined()])
	.transform((value) => (value == null ? '' : value));

const optionalUrlField = optionalStringInput.pipe(
	z
		.string()
		.trim()
		.max(2000)
		.transform((value) => {
			if (!value) return null;
			const normalized = normalizeHttpUrlInputIfLikely(value);
			return normalized.length === 0 ? null : normalized;
		})
		.pipe(z.union([z.string().url('Enter a valid URL (https://…)'), z.null()]))
);

const nullableTrimmedString = (max: number) =>
	optionalStringInput.pipe(
		z
			.string()
			.max(max)
			.trim()
			.optional()
			.transform((value) => {
				if (value === undefined) return undefined;
				const trimmed = value.trim();
				return trimmed.length === 0 ? null : trimmed;
			})
	);

const optionalHttpUrlField = optionalStringInput.pipe(
	z
		.string()
		.max(2000)
		.trim()
		.optional()
		.transform((value) => {
			if (value === undefined) return undefined;
			const trimmed = value.trim();
			if (trimmed.length === 0) return null;
			const normalized = normalizeHttpUrlInputIfLikely(trimmed);
			return normalized.length === 0 ? null : normalized;
		})
		.pipe(z.union([z.undefined(), z.null(), z.string().url('Enter a valid URL (https://…)')]))
);

const optionalUsdFormField = z
	.union([z.string(), z.number(), z.null()])
	.optional()
	.transform((value) => {
		if (value === undefined) return undefined;
		if (value === '' || value === null) return null;
		const n = typeof value === 'number' ? value : Number(String(value).replace(/,/g, '').trim());
		if (!Number.isFinite(n) || n < 0) return null;
		return n;
	});

const chartProductFaqEntryFormSchema = z.object({
	question: z.string().trim().max(BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX),
	answer: z.string().trim().max(BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX)
});

const chartProductFaqFormField = z
	.union([
		z.array(chartProductFaqEntryFormSchema).max(BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS),
		z.null()
	])
	.optional()
	.transform((value) => {
		if (value === undefined) return undefined;
		if (value === null) return null;
		const normalized = value
			.map((item) => ({
				question: item.question.trim().slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX),
				answer: item.answer.trim().slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX)
			}))
			.filter((item) => item.question.length > 0)
			.slice(0, BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS);
		return normalized.length === 0 ? null : normalized;
	});

export const businessProfileDataFormSchema = z
	.object({
		slug: z.preprocess(
			preprocessProfileSlugInput,
			nullableTrimmedString(120).pipe(
				z.union([
					z.undefined(),
					z.null(),
					z
						.string()
						.regex(
							/^[a-z0-9]+(?:-[a-z0-9]+)*$/,
							'Slug must use lowercase letters, numbers, and hyphens'
						)
				])
			)
		),
		category: nullableTrimmedString(200),
		categories: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_CATEGORIES)
			.optional()
			.default([]),
		use_cases: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_USE_CASES)
			.optional()
			.default([]),
		target_audiences: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_TARGET_AUDIENCES)
			.optional()
			.default([]),
		platforms: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_PLATFORMS)
			.optional()
			.default([]),
		tech_stack: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_TECH_STACK)
			.optional()
			.default([]),
		alternatives: z
			.array(z.string().trim().min(1).max(200))
			.max(BUSINESS_PROFILE_MAX_ALTERNATIVES)
			.optional()
			.default([]),
		pricing_type: z
			.union([z.enum(BUSINESS_PROFILE_PRICING_TYPES), z.null(), z.literal('')])
			.optional()
			.transform((value) => (value === null || value === '' ? undefined : value)),
		tags: z
			.array(z.string().trim().min(1).max(80))
			.max(BUSINESS_PROFILE_MAX_TAGS)
			.optional()
			.default([]),
		is_open_source: z.boolean().optional().default(false),
		repository_url: optionalHttpUrlField,
		launch_video_url: optionalHttpUrlField,
		gallery_urls: z
			.array(z.string().max(2000).trim().min(1))
			.max(BUSINESS_PROFILE_MAX_GALLERY_URLS)
			.optional()
			.default([]),
		gallery_labels: z
			.array(z.string().trim().max(BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH))
			.max(BUSINESS_PROFILE_MAX_GALLERY_URLS)
			.optional()
			.default([]),
		logo_label: nullableTrimmedString(BUSINESS_PROFILE_MAX_LOGO_LABEL_LENGTH),
		social_x: optionalHttpUrlField,
		social_github: optionalHttpUrlField,
		social_instagram: optionalHttpUrlField,
		social_linkedin: optionalHttpUrlField,
		social_tiktok: optionalHttpUrlField,
		social_facebook: optionalHttpUrlField,
		social_youtube: optionalHttpUrlField,
		social_bluesky: optionalHttpUrlField,
		acquisition_listed: z.boolean().optional().default(false),
		asking_price_usd: optionalUsdFormField,
		ttm_revenue_usd: optionalUsdFormField,
		monthly_revenue_usd: optionalUsdFormField,
		ttm_profit_usd: optionalUsdFormField,
		monthly_profit_usd: optionalUsdFormField,
		selling_reason: nullableTrimmedString(10_000),
		included_assets: z
			.array(z.enum(BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS))
			.optional()
			.default([]),
		chart_changelog: nullableTrimmedString(20_000),
		chart_product_faq: chartProductFaqFormField,
		pricing_page: z
			.object({
				summary: nullableTrimmedString(BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX),
				source_url: optionalHttpUrlField,
				verified_at: nullableTrimmedString(40),
				plans: z
					.union([
						z
							.array(
								z.object({
									name: z.string().trim().min(1).max(BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX),
									price_amount: optionalUsdFormField,
									price_currency: nullableTrimmedString(8),
									price_period: z
										.union([z.enum(BUSINESS_PROFILE_PRICE_PERIODS), z.null(), z.literal('')])
										.optional()
										.transform((value) =>
											value === null || value === '' ? null : value
										),
									price_display: nullableTrimmedString(80),
									description: nullableTrimmedString(500),
									features: z
										.array(z.string().trim().min(1).max(200))
										.max(BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES)
										.optional()
										.default([]),
									highlighted: z.boolean().optional().default(false),
									sort_order: z.number().int().optional()
								})
							)
							.max(BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT),
						z.null()
					])
					.optional()
					.transform((value) => value ?? [])
			})
			.optional()
	})
	.superRefine((data, ctx) => {
		const reason = data.selling_reason?.trim() ?? '';
		const listed = Boolean(data.acquisition_listed);
		if (reason.length > 0 && reason.length < BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: `Selling reason must be at least ${BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH} characters`,
				path: ['selling_reason']
			});
		}
		if (listed && reason.length < BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: `Selling reason is required (${BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH}+ characters) when listed for acquisition`,
				path: ['selling_reason']
			});
		}
		if (data.is_open_source && data.repository_url === null) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: 'Repository URL is required when open source is enabled',
				path: ['repository_url']
			});
		}

		const pricingPlans = data.pricing_page?.plans ?? [];
		for (let i = 0; i < pricingPlans.length; i++) {
			const plan = pricingPlans[i];
			const name = plan.name?.trim() ?? '';
			const period = plan.price_period;
			const displayOverride = plan.price_display?.trim() ?? '';
			const amount = plan.price_amount;
			const rowLooksFilled =
				name.length > 0 ||
				displayOverride.length > 0 ||
				amount != null ||
				(period != null && period !== 'custom');

			if (!rowLooksFilled) continue;

			const needsAmount =
				period === 'month' || period === 'year' || period === 'one_time';
			if (needsAmount && !displayOverride && amount == null) {
				ctx.addIssue({
					code: z.ZodIssueCode.custom,
					message: 'Enter an amount or a display price override',
					path: ['pricing_page', 'plans', i, 'price_amount']
				});
			}
		}
	});

export type BusinessProfileDataFormValues = z.infer<typeof businessProfileDataFormSchema>;
export type BusinessProfileDataFormInput = z.input<typeof businessProfileDataFormSchema>;

/** Parsed business profile form output (explicit — nested `.pipe()` breaks `z.infer`). */
export type AutoLaunchProductProfileFormValues = {
	name: string;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	integrationCustomerId?: string | null;
	profileData: BusinessProfileDataFormValues;
};

export const autoLaunchProductProfileFormSchema: z.ZodType<AutoLaunchProductProfileFormValues> = z.object({
	name: optionalStringInput.pipe(
		z.string().trim().min(1, 'Product name is required').max(200)
	),
	tagline: optionalStringInput.pipe(
		z
			.string()
			.max(80, 'Tagline must be 80 characters or fewer (Uneed and similar directories)')
			.trim()
			.transform((v) => v || null)
	),
	description: optionalStringInput.pipe(
		z
			.string()
			.max(50_000)
			.trim()
			.transform((v) => v || null)
	),
	websiteUrl: optionalUrlField,
	logoUrl: optionalStringInput.pipe(
		z
			.string()
			.max(2000)
			.trim()
			.transform((value) => value || null)
	),
	integrationCustomerId: z.string().uuid().nullable().optional(),
	profileData: businessProfileDataFormSchema.optional().default({})
}) as z.ZodType<AutoLaunchProductProfileFormValues>;
