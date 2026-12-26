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
				features: features.length > 0 ? features : null,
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