import {
	buildDefaultBusinessProfilePricingSummary,
	formatBusinessProfilePlanPriceLabel,
	type BusinessProfilePricingType,
} from 'openquok-common';

import type {
	LaunchShowcaseProductPricingPageViewModel,
	LaunchShowcaseProductPricingPlanViewModel,
	LaunchShowcaseProductPublicProfileViewModel,
} from '$lib/launch-showcase/launch-showcase.types';

const EMPTY_PRICING_PAGE: LaunchShowcaseProductPricingPageViewModel = {
	summary: null,
	sourceUrl: null,
	verifiedAt: null,
	plans: [],
};

export function emptyLaunchProductPricingPageVm(): LaunchShowcaseProductPricingPageViewModel {
	return { ...EMPTY_PRICING_PAGE, plans: [] };
}

export function launchProductHasPublicPricingSection(
	profile: Pick<LaunchShowcaseProductPublicProfileViewModel, 'pricingPage' | 'pricingType'>
): boolean {
	const page = profile.pricingPage ?? EMPTY_PRICING_PAGE;
	if (page.plans.length > 0) return true;
	if (page.summary?.trim()) return true;
	if (page.sourceUrl?.trim()) return true;
	return profile.pricingType != null;
}

export function resolveLaunchProductPricingSummary(
	productName: string,
	profile: Pick<LaunchShowcaseProductPublicProfileViewModel, 'pricingPage' | 'pricingType'>
): string | null {
	const page = profile.pricingPage ?? EMPTY_PRICING_PAGE;
	if (page.summary?.trim()) return page.summary.trim();
	return buildDefaultBusinessProfilePricingSummary({
		productName,
		pricingType: profile.pricingType as BusinessProfilePricingType | null,
		plans: page.plans.map(planVmToCommonPlan),
		sourceUrl: page.sourceUrl,
		verifiedAt: page.verifiedAt,
	});
}

export function formatLaunchProductPlanPrice(plan: LaunchShowcaseProductPricingPlanViewModel): string {
	return formatBusinessProfilePlanPriceLabel(planVmToCommonPlan(plan));
}

function planVmToCommonPlan(plan: LaunchShowcaseProductPricingPlanViewModel) {
	return {
		name: plan.name,
		price_amount: plan.priceAmount,
		price_currency: plan.priceCurrency,
		price_period: plan.pricePeriod,
		price_display: plan.priceDisplay,
	};
}