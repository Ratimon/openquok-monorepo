import type { BusinessProfileDataFormInput } from '$lib/auto-launch/auto-launch.types';

import {
	BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES,
	type BusinessProfilePricingPage,
	type BusinessProfilePricePeriod,
} from 'openquok-common';

export type PricingPlanEditorRow = {
	name: string;
	priceAmount: string;
	priceCurrency: string;
	pricePeriod: BusinessProfilePricePeriod | '';
	priceDisplay: string;
	description: string;
	featuresText: string;
	highlighted: boolean;
};

export function newPricingPlanEditorRow(): PricingPlanEditorRow {
	return {
		name: '',
		priceAmount: '',
		priceCurrency: 'USD',
		pricePeriod: 'month',
		priceDisplay: '',
		description: '',
		featuresText: '',
		highlighted: false,
	};
}

export function pricingPageFromEditorState(params: {
	summary: string;
	sourceUrl: string;
	plans: PricingPlanEditorRow[];
}): BusinessProfilePricingPage | undefined {
	const { summary, sourceUrl, plans } = params;
	const parsedPlans = plans
		.map((row, index) => {
			const name = row.name.trim();
			if (!name) return null;

			const amountRaw = row.priceAmount.trim().replace(/,/g, '');
			const price_amount =
				amountRaw === ''
					? null
					: Number.isFinite(Number(amountRaw))
						? Number(amountRaw)
						: null;
			const features = row.featuresText
				.split('\n')
				.map((line) => line.trim())
				.filter(Boolean)
				.slice(0, BUSINESS_PROFILE_PRICING_PLAN_MAX_FEATURES);
			return {
				name,
				price_amount,
				price_currency: row.priceCurrency.trim() || 'USD',
				price_period: row.pricePeriod || null,
				price_display: row.priceDisplay.trim() || null,
				description: row.description.trim() || null,
				features: features.length > 0 ? features : undefined,
				highlighted: row.highlighted,
				sort_order: index,
			};
		})
		.filter((plan): plan is NonNullable<typeof plan> => plan !== null);

	const hasMeta = summary.trim().length > 0 || sourceUrl.trim().length > 0;
	if (!hasMeta && parsedPlans.length === 0) {
		return undefined;
	}

	return {
		summary: summary.trim() || null,
		source_url: sourceUrl.trim() || null,
		plans: parsedPlans,
	};
}

/** Maps editor output to `businessProfileDataFormSchema` input (`features` omits `null`). */
export function pricingPageFormInputFromEditorState(
	params: Parameters<typeof pricingPageFromEditorState>[0]
): BusinessProfileDataFormInput['pricing_page'] {
	const page = pricingPageFromEditorState(params);
	if (!page) return undefined;
	return {
		summary: page.summary,
		source_url: page.source_url,
		verified_at: page.verified_at ?? undefined,
		plans:
			page.plans?.map((plan) => ({
				name: plan.name,
				price_amount: plan.price_amount,
				price_currency: plan.price_currency,
				price_period: plan.price_period ?? undefined,
				price_display: plan.price_display,
				description: plan.description,
				features: plan.features ?? undefined,
				highlighted: plan.highlighted,
				sort_order: plan.sort_order,
			})) ?? undefined,
	};
}

export function editorStateFromPricingPage(page: BusinessProfilePricingPage | null | undefined): {
	summary: string;
	sourceUrl: string;
	plans: PricingPlanEditorRow[];
} {
	if (!page) {
		return { summary: '', sourceUrl: '', plans: [] };
	}
	return {
		summary: page.summary?.trim() ?? '',
		sourceUrl: page.source_url?.trim() ?? '',
		plans: (page.plans ?? []).map((plan) => ({
			name: plan.name,
			priceAmount:
				plan.price_amount != null && Number.isFinite(plan.price_amount)
					? String(plan.price_amount)
					: '',
			priceCurrency: plan.price_currency?.trim() || 'USD',
			pricePeriod: plan.price_period ?? '',
			priceDisplay: plan.price_display?.trim() ?? '',
			description: plan.description?.trim() ?? '',
			featuresText: (plan.features ?? []).join('\n'),
			highlighted: plan.highlighted === true,
		})),
	};
}