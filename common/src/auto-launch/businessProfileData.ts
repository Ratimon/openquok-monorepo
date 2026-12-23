import {
	normalizeBusinessProfilePricingPage,
	type BusinessProfilePricePeriod,
	type BusinessProfilePricingPage,
	type BusinessProfilePricingPlan,
} from './businessProfilePricingPage.js';

/** Max listing tags after derivation from discovery dimensions (directory forms; per-site limits vary). */
export const BUSINESS_PROFILE_MAX_TAGS = 32;

/** Uneed (and similar directories) cap product taglines on listing forms. */
export const BUSINESS_PROFILE_DIRECTORY_TAGLINE_MAX = 80;

const DERIVE_LISTING_TAG_KEYS = [
	'categories',
	'use_cases',
	'target_audiences',
	'platforms',
	'tech_stack',
] as const satisfies readonly (keyof BusinessProfileData)[];

/** Max product categories in `profile_data.categories` (discovery / product type). */
export const BUSINESS_PROFILE_MAX_CATEGORIES = 3;

/** Max use cases in `profile_data.use_cases`. */
export const BUSINESS_PROFILE_MAX_USE_CASES = 3;

/** Max target audiences in `profile_data.target_audiences`. */
export const BUSINESS_PROFILE_MAX_TARGET_AUDIENCES = 3;

/** Max platforms in `profile_data.platforms` (where the product is available). */
export const BUSINESS_PROFILE_MAX_PLATFORMS = 5;

/** Max technologies in `profile_data.tech_stack` (build stack on directory forms such as Open Launch). */
export const BUSINESS_PROFILE_MAX_TECH_STACK = 5;

/** Max similar products in `profile_data.alternatives`. */
export const BUSINESS_PROFILE_MAX_ALTERNATIVES = 5;

/** Max gallery image storage paths in `profile_data.gallery_urls` (OpenQuok profile / web UI). */
export const BUSINESS_PROFILE_MAX_GALLERY_URLS = 10;

/** Max characters per entry in `profile_data.gallery_labels` (parallel to `gallery_urls`). */
export const BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH = 200;

/** Max characters for `profile_data.logo_label`. */
export const BUSINESS_PROFILE_MAX_LOGO_LABEL_LENGTH = 200;

/** Max Q&A rows in `profile_data.chart_product_faq` (public product FAQ tab). */
export const BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS = 12;

/** Max characters per FAQ question in `profile_data.chart_product_faq`. */
export const BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX = 200;

/** Max characters per FAQ answer in `profile_data.chart_product_faq`. */
export const BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX = 8_000;

/** Minimum characters for `profile_data.selling_reason` when provided or when listed for acquisition. */
export const BUSINESS_PROFILE_SELLING_REASON_MIN_LENGTH = 20;

export const BUSINESS_PROFILE_PRICING_TYPES = ['free', 'freemium', 'paid'] as const;
export type BusinessProfilePricingType = (typeof BUSINESS_PROFILE_PRICING_TYPES)[number];

export type { BusinessProfilePricePeriod, BusinessProfilePricingPage, BusinessProfilePricingPlan };
export {
	BUSINESS_PROFILE_PRICE_PERIODS,
	BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX,
	BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT,
	BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES,
	BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX,
	buildDefaultBusinessProfilePricingSummary,
	formatBusinessProfilePlanPriceLabel,
	normalizeBusinessProfilePricingPage,
} from './businessProfilePricingPage.js';

/** Slugs for `profile_data.included_assets` (acquisition listing checkboxes). */
export const BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS = [
	'domain',
	'source_code',
	'social_accounts',
	'customer_list',
	'brand_assets',
	'intellectual_property',
	'contracts',
	'inventory',
] as const;
export type BusinessProfileIncludedAssetSlug = (typeof BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS)[number];

export type BusinessProfileChartProductFaqItem = {
	question: string;
	answer: string;
};

/**
 * JSON shape for `auto_launch_product_profiles.profile_data`.
 * All keys are optional; unset keys are omitted after normalization.
 */
export type BusinessProfileData = {
	slug?: string | null;
	category?: string | null;
	categories?: string[] | null;
	use_cases?: string[] | null;
	target_audiences?: string[] | null;
	platforms?: string[] | null;
	tech_stack?: string[] | null;
	alternatives?: string[] | null;
	pricing_type?: BusinessProfilePricingType | null;
	tags?: string[] | null;
	is_open_source?: boolean | null;
	repository_url?: string | null;
	launch_video_url?: string | null;
	gallery_urls?: string[] | null;
	/** Display names aligned by index with `gallery_urls` (directory compare / Media tab). */
	gallery_labels?: string[] | null;
	/** Display name for `logo_url` when set on the product profile. */
	logo_label?: string | null;
	social_x?: string | null;
	social_github?: string | null;
	social_instagram?: string | null;
	social_linkedin?: string | null;
	social_tiktok?: string | null;
	social_facebook?: string | null;
	social_youtube?: string | null;
	social_bluesky?: string | null;
	acquisition_listed?: boolean | null;
	asking_price_usd?: number | null;
	ttm_revenue_usd?: number | null;
	monthly_revenue_usd?: number | null;
	ttm_profit_usd?: number | null;
	monthly_profit_usd?: number | null;
	selling_reason?: string | null;
	included_assets?: BusinessProfileIncludedAssetSlug[] | null;
	/** Markdown-style updates shown on the public chart product page. */
	chart_changelog?: string | null;
	/** Owner-edited FAQ on the public chart product page (`#product-faq`). */
	chart_product_faq?: BusinessProfileChartProductFaqItem[] | null;
	/** Public `/products/:slug` pricing tab (plans table). */
	pricing_page?: BusinessProfilePricingPage | null;
};

const INCLUDED_ASSET_SET = new Set<string>(BUSINESS_PROFILE_INCLUDED_ASSET_SLUGS);

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Shallow merge for PATCH: patch keys overlay stored `profile_data`. */
export function mergeBusinessProfileData(
	existing: Record<string, unknown> | BusinessProfileData | null | undefined,
	patch: Record<string, unknown> | BusinessProfileData
): BusinessProfileData {
	const base = isPlainObject(existing) ? { ...existing } : {};
	const next = { ...base, ...patch };
	return normalizeBusinessProfileData(next);
}

/**
 * Drop unknown keys and coerce empty strings to null for stable API storage.
 * Does not enforce business limits (use API Zod validation before persisting).
 */
export function normalizeBusinessProfileData(
	value: Record<string, unknown> | BusinessProfileData
): BusinessProfileData {
	const out: BusinessProfileData = {};

	const slug = trimToNull(value.slug);
	if (slug !== undefined) out.slug = slug;

	const category = trimToNull(value.category);
	if (category !== undefined) out.category = category;

	if (value.categories !== undefined) {
		out.categories = normalizeStringArray(value.categories);
	}

	if (value.use_cases !== undefined) {
		out.use_cases = normalizeStringArray(value.use_cases);
	}

	if (value.target_audiences !== undefined) {
		out.target_audiences = normalizeStringArray(value.target_audiences);
	}

	if (value.platforms !== undefined) {
		out.platforms = normalizeStringArray(value.platforms);
	}

	if (value.tech_stack !== undefined) {
		out.tech_stack = normalizeStringArray(value.tech_stack);
	}

	if (value.alternatives !== undefined) {
		out.alternatives = normalizeStringArray(value.alternatives);
	}

	if (value.pricing_type !== undefined) {
		const pt = value.pricing_type;
		if (pt === null) out.pricing_type = null;
		else if (typeof pt === 'string' && (BUSINESS_PROFILE_PRICING_TYPES as readonly string[]).includes(pt)) {
			out.pricing_type = pt as BusinessProfilePricingType;
		}
	}

	if (value.tags !== undefined) {
		out.tags = normalizeStringArray(value.tags);
	}

	if (value.is_open_source !== undefined) {
		out.is_open_source = value.is_open_source === null ? null : Boolean(value.is_open_source);
	}

	const repositoryUrl = trimToNull(value.repository_url);
	if (repositoryUrl !== undefined) out.repository_url = repositoryUrl;

	const launchVideoUrl = trimToNull(value.launch_video_url);
	if (launchVideoUrl !== undefined) out.launch_video_url = launchVideoUrl;

	if (value.gallery_urls !== undefined) {
		const urls = normalizeStringArray(value.gallery_urls);
		out.gallery_urls =
			urls === null
				? null
				: urls.slice(0, BUSINESS_PROFILE_MAX_GALLERY_URLS);
	}

	if (value.gallery_labels !== undefined) {
		let labels = normalizeGalleryLabelEntries(value.gallery_labels);
		if (out.gallery_urls !== undefined && out.gallery_urls !== null) {
			labels = alignGalleryLabelsToUrlCount(out.gallery_urls, labels);
		}
		if (labels !== null) {
			out.gallery_labels = labels;
		}
	}

	if (value.logo_label !== undefined) {
		const logoLabel = trimToNull(value.logo_label);
		if (logoLabel === undefined) {
			/* non-string ignored */
		} else if (logoLabel === null) {
			out.logo_label = null;
		} else {
			out.logo_label = logoLabel.slice(0, BUSINESS_PROFILE_MAX_LOGO_LABEL_LENGTH);
		}
	}

	for (const key of [
		'social_x',
		'social_github',
		'social_instagram',
		'social_linkedin',
		'social_tiktok',
		'social_facebook',
		'social_youtube',
		'social_bluesky',
	] as const) {
		if (value[key] !== undefined) {
			out[key] = trimToNull(value[key]) ?? null;
		}
	}

	if (value.acquisition_listed !== undefined) {
		out.acquisition_listed =
			value.acquisition_listed === null ? null : Boolean(value.acquisition_listed);
	}

	for (const key of [
		'asking_price_usd',
		'ttm_revenue_usd',
		'monthly_revenue_usd',
		'ttm_profit_usd',
		'monthly_profit_usd',
	] as const) {
		if (value[key] !== undefined) {
			out[key] = normalizeUsdAmount(value[key]);
		}
	}

	const sellingReason = trimToNull(value.selling_reason);
	if (sellingReason !== undefined) out.selling_reason = sellingReason;

	const chartChangelog = trimToNull(value.chart_changelog);
	if (chartChangelog !== undefined) out.chart_changelog = chartChangelog;

	if (value.chart_product_faq !== undefined) {
		out.chart_product_faq = normalizeChartProductFaq(value.chart_product_faq);
	}

	if (value.included_assets !== undefined) {
		out.included_assets = normalizeIncludedAssets(value.included_assets);
	}

	if (value.pricing_page !== undefined) {
		out.pricing_page = normalizeBusinessProfilePricingPage(value.pricing_page) ?? null;
	}

	return out;
}

function trimToNull(value: unknown): string | null | undefined {
	if (value === undefined) return undefined;
	if (value === null) return null;
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length === 0 ? null : trimmed;
}

function normalizeStringArray(value: unknown): string[] | null {
	if (value === null) return null;
	if (!Array.isArray(value)) return [];
	return value
		.filter((item): item is string => typeof item === 'string')
		.map((item) => item.trim())
		.filter((item) => item.length > 0);
}

function normalizeChartProductFaq(value: unknown): BusinessProfileChartProductFaqItem[] | null {
	if (value === null) return null;
	if (!Array.isArray(value)) return null;
	const out: BusinessProfileChartProductFaqItem[] = [];
	for (const item of value) {
		if (out.length >= BUSINESS_PROFILE_MAX_CHART_PRODUCT_FAQ_ITEMS) break;
		if (!isPlainObject(item)) continue;
		const question = trimToNull(item.question);
		if (question === undefined || question === null) continue;
		const answerRaw = item.answer;
		const answer =
			typeof answerRaw === 'string'
				? answerRaw.trim().slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_ANSWER_MAX)
				: '';
		out.push({
			question: question.slice(0, BUSINESS_PROFILE_CHART_PRODUCT_FAQ_QUESTION_MAX),
			answer,
		});
	}
	return out.length === 0 ? null : out;
}

function normalizeGalleryLabelEntries(value: unknown): string[] | null {
	if (value === null) return null;
	if (!Array.isArray(value)) return [];
	const out: string[] = [];
	for (const item of value) {
		if (out.length >= BUSINESS_PROFILE_MAX_GALLERY_URLS) break;
		if (typeof item !== 'string') {
			out.push('');
			continue;
		}
		const trimmed = item.trim();
		out.push(
			trimmed.length > 0
				? trimmed.slice(0, BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH)
				: ''
		);
	}
	return out;
}

/** Pad or truncate `gallery_labels` so its length matches `gallery_urls` (index-stable). */
export function alignGalleryLabelsToUrlCount(
	urls: string[],
	labels: string[] | null | undefined
): string[] | null {
	if (urls.length === 0) {
		const normalized = labels ?? null;
		if (!normalized || normalized.length === 0) return null;
		return normalized.every((entry) => entry.length === 0) ? null : normalized;
	}

	const aligned = urls.map((_, index) => {
		const entry = labels?.[index];
		if (typeof entry !== 'string') return '';
		const trimmed = entry.trim();
		return trimmed.length > 0
			? trimmed.slice(0, BUSINESS_PROFILE_MAX_GALLERY_LABEL_LENGTH)
			: '';
	});

	return aligned.some((entry) => entry.length > 0) ? aligned : null;
}

function normalizeUsdAmount(value: unknown): number | null {
	if (value === null) return null;
	if (typeof value !== 'number' || !Number.isFinite(value)) return null;
	if (value < 0) return null;
	return value;
}

function normalizeIncludedAssets(value: unknown): BusinessProfileIncludedAssetSlug[] | null {
	if (value === null) return null;
	if (!Array.isArray(value)) return [];
	const slugs: BusinessProfileIncludedAssetSlug[] = [];
	for (const item of value) {
		if (typeof item !== 'string') continue;
		const slug = item.trim();
		if (!INCLUDED_ASSET_SET.has(slug)) continue;
		if (!slugs.includes(slug as BusinessProfileIncludedAssetSlug)) {
			slugs.push(slug as BusinessProfileIncludedAssetSlug);
		}
	}
	return slugs;
}

/**
 * Build directory listing tags from discovery dimensions (derive-only; not stored on save).
 * Order: categories → use_cases → target_audiences → platforms → tech_stack; deduped, capped.
 */
export function deriveListingTags(
	profileData: BusinessProfileData | Record<string, unknown> | null | undefined
): string[] {
	if (!profileData || typeof profileData !== 'object') return [];

	const seen = new Set<string>();
	const out: string[] = [];

	for (const key of DERIVE_LISTING_TAG_KEYS) {
		const items = normalizeStringArray((profileData as Record<string, unknown>)[key]);
		if (!items || items.length === 0) continue;
		for (const item of items) {
			if (seen.has(item)) continue;
			seen.add(item);
			out.push(item);
			if (out.length >= BUSINESS_PROFILE_MAX_TAGS) return out;
		}
	}

	return out;
}

export const EMPTY_BUSINESS_PROFILE_DATA: BusinessProfileData = {};
