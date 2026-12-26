import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';
import type { SubscriptionPeriod } from 'openquok-common';

import type { CatalogMcpServerDeps, CatalogToolResult } from './catalogToolTypes';

function parseSubscriptionPeriod(value: string | undefined): SubscriptionPeriod {
	const key = value?.trim().toUpperCase();
	if (key === 'YEARLY' || key === 'MONTHLY') return key;
	return 'MONTHLY';
}

function parseProductLine(value: string | undefined): PublicPricingProductLine {
	const key = value?.trim().toLowerCase();
	if (key === 'social' || key === 'directory' || key === 'all' || key === 'launchpad') return key;
	return 'all';
}

export function executeGetPricingSummary(
	input: { period?: string; productLine?: string },
	deps: CatalogMcpServerDeps
): CatalogToolResult<{
	period: SubscriptionPeriod;
	productLine: PublicPricingProductLine;
	plans: Array<{
		tier: string;
		name: string;
		tagline: string;
		displayPrice: number;
		periodLabel: string;
		isFeatured: boolean;
		features: string[];
	}>;
	compareRowCount: number;
}> {
	const period = parseSubscriptionPeriod(input.period);
	const productLine = parseProductLine(input.productLine);
	const pageVm = deps.pricing.buildPageVm(period, productLine);

	return {
		ok: true,
		data: {
			period,
			productLine,
			plans: pageVm.plans.map((plan) => ({
				tier: plan.tier,
				name: plan.name,
				tagline: plan.tagline,
				displayPrice: plan.displayPrice,
				periodLabel: plan.periodLabel,
				isFeatured: plan.isFeatured,
				features: plan.features
			})),
			compareRowCount: pageVm.compareRows.length
		}
	};
}