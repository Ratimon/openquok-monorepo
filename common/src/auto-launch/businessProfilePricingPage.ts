import type { BusinessProfilePricingType } from './businessProfileData.js';

export const BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT = 8;
export const BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES = 12;
export const BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX = 80;
export const BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX = 4_000;

export const BUSINESS_PROFILE_PRICE_PERIODS = [
	'month',
	'year',
	'one_time',
	'free',
	'custom',
] as const;
export type BusinessProfilePricePeriod = (typeof BUSINESS_PROFILE_PRICE_PERIODS)[number];

export type BusinessProfilePricingPlan = {
	name: string;
	price_amount?: number | null;
	price_currency?: string | null;
	price_period?: BusinessProfilePricePeriod | null;
	price_display?: string | null;
	description?: string | null;
	features?: string[] | null;
	highlighted?: boolean | null;
	sort_order?: number | null;
};

export type BusinessProfilePricingPage = {
	summary?: string | null;
	source_url?: string | null;
	verified_at?: string | null;
	plans?: BusinessProfilePricingPlan[] | null;
};

function trimToNull(value: unknown): string | null | undefined {
	if (value === undefined) return undefined;
	if (value === null) return null;
	if (typeof value !== 'string') return undefined;
	const trimmed = value.trim();
	return trimmed.length === 0 ? null : trimmed;
}

function normalizeUsdAmount(value: unknown): number | null {
	if (value === null) return null;
	if (typeof value !== 'number' || !Number.isFinite(value)) return null;
	if (value < 0) return null;
	return value;
}

function normalizeFeatures(value: unknown): string[] | null {
	if (value === null) return null;
	if (!Array.isArray(value)) return [];
	const out: string[] = [];
	for (const item of value) {
		if (typeof item !== 'string') continue;
		const trimmed = item.trim();
		if (!trimmed) continue;
		out.push(trimmed.slice(0, 200));
		if (out.length >= BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES) break;
	}
	return out.length > 0 ? out : null;
}

function normalizePlan(value: unknown, index: number): BusinessProfilePricingPlan | null {
	if (!value || typeof value !== 'object') return null;
	const row = value as Record<string, unknown>;
	const name = trimToNull(row.name);
	if (name === undefined || name === null) return null;

	const periodRaw = trimToNull(row.price_period);
	let price_period: BusinessProfilePricePeriod | null = null;
	if (periodRaw && (BUSINESS_PROFILE_PRICE_PERIODS as readonly string[]).includes(periodRaw)) {
		price_period = periodRaw as BusinessProfilePricePeriod;
	}

	const plan: BusinessProfilePricingPlan = {
		name: name.slice(0, BUSINESS_PROFILE_PRICING_PLAN_NAME_MAX),
	};

	const price_amount = row.price_amount === undefined ? undefined : normalizeUsdAmount(row.price_amount);
	if (price_amount !== undefined) plan.price_amount = price_amount;

	const currency = trimToNull(row.price_currency);
	if (currency !== undefined) {
		plan.price_currency = currency === null ? null : currency.slice(0, 8).toUpperCase();
	}

	if (periodRaw !== undefined) plan.price_period = price_period;

	const price_display = trimToNull(row.price_display);
	if (price_display !== undefined) {
		plan.price_display = price_display === null ? null : price_display.slice(0, 80);
	}

	const description = trimToNull(row.description);
	if (description !== undefined) {
		plan.description = description === null ? null : description.slice(0, 500);
	}

	if (row.features !== undefined) {
		plan.features = normalizeFeatures(row.features);
	}

	if (row.highlighted !== undefined) {
		plan.highlighted = row.highlighted === null ? null : Boolean(row.highlighted);
	}

	if (row.sort_order !== undefined) {
		const sort = row.sort_order;
		if (sort === null) plan.sort_order = null;
		else if (typeof sort === 'number' && Number.isFinite(sort)) plan.sort_order = Math.floor(sort);
		else plan.sort_order = index;
	} else {
		plan.sort_order = index;
	}

	return plan;
}

export function normalizeBusinessProfilePricingPage(
	value: unknown
): BusinessProfilePricingPage | undefined {
	if (value === undefined) return undefined;
	if (value === null) return { plans: null };

	if (!value || typeof value !== 'object') return { plans: null };
	const raw = value as Record<string, unknown>;
	const out: BusinessProfilePricingPage = {};

	const summary = trimToNull(raw.summary);
	if (summary !== undefined) {
		out.summary =
			summary === null ? null : summary.slice(0, BUSINESS_PROFILE_PRICING_PAGE_SUMMARY_MAX);
	}

	const source_url = trimToNull(raw.source_url);
	if (source_url !== undefined) out.source_url = source_url;

	const verified_at = trimToNull(raw.verified_at);
	if (verified_at !== undefined) out.verified_at = verified_at;

	if (raw.plans !== undefined) {
		if (raw.plans === null) {
			out.plans = null;
		} else if (Array.isArray(raw.plans)) {
			const plans: BusinessProfilePricingPlan[] = [];
			for (let i = 0; i < raw.plans.length; i++) {
				if (plans.length >= BUSINESS_PROFILE_PRICING_PLAN_MAX_COUNT) break;
				const plan = normalizePlan(raw.plans[i], i);
				if (plan) plans.push(plan);
			}
			plans.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
			out.plans = plans.length > 0 ? plans : null;
		}
	}

	return out;
}

export function formatBusinessProfilePlanPriceLabel(plan: BusinessProfilePricingPlan): string {
	if (plan.price_display?.trim()) return plan.price_display.trim();

	const currency = plan.price_currency?.trim() || 'USD';
	const amount = plan.price_amount;
	const period = plan.price_period ?? 'custom';

	if (period === 'free' || amount === 0) return 'Free';

	if (amount == null) {
		return period === 'custom' ? 'Custom' : 'Contact';
	}

	try {
		const formatted = new Intl.NumberFormat('en-US', {
			style: 'currency',
			currency,
			maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
		}).format(amount);
		if (period === 'month') return `${formatted}/mo`;
		if (period === 'year') return `${formatted}/yr`;
		if (period === 'one_time') return `${formatted} once`;
		return formatted;
	} catch {
		return `${amount} ${currency}`;
	}
}

const PRICING_TYPE_PHRASE: Record<BusinessProfilePricingType, string> = {
	free: 'a free product',
	freemium: 'a freemium model',
	paid: 'paid plans',
};

export function buildDefaultBusinessProfilePricingSummary(params: {
	productName: string;
	pricingType?: BusinessProfilePricingType | null;
	plans?: BusinessProfilePricingPlan[] | null;
	sourceUrl?: string | null;
	verifiedAt?: string | null;
}): string | null {
	const { productName, pricingType, plans, sourceUrl, verifiedAt } = params;
	const name = productName.trim() || 'This product';

	const sortedPlans = [...(plans ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
	const paidPlans = sortedPlans.filter(
		(plan) =>
			plan.price_period !== 'free' &&
			(plan.price_amount == null || plan.price_amount > 0) &&
			plan.price_period !== 'custom'
	);
	const lowestPaid = paidPlans[0] ?? sortedPlans.find((plan) => plan.price_amount != null);

	let sentence = name;
	if (pricingType) {
		sentence += ` has ${PRICING_TYPE_PHRASE[pricingType]}`;
	} else if (sortedPlans.length > 0) {
		sentence += ' offers multiple plans';
	} else {
		return null;
	}

	if (lowestPaid) {
		sentence += `. Paid options start at ${formatBusinessProfilePlanPriceLabel(lowestPaid)}`;
	}

	if (sourceUrl?.trim()) {
		const host = sourceUrl.replace(/^https?:\/\//i, '').replace(/\/$/, '');
		sentence += ` according to ${host}`;
	}

	if (verifiedAt?.trim()) {
		const date = new Date(verifiedAt);
		if (!Number.isNaN(date.getTime())) {
			sentence += `, verified on ${date.toLocaleDateString('en-US', {
				month: 'long',
				day: 'numeric',
				year: 'numeric',
			})}`;
		}
	}

	sentence += '.';
	return sentence;
}