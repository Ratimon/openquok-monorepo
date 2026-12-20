import type { PublicPricingCompareRowId } from '$lib/billing/constants/publicPricingCatalog';

/** Pricing compare rows plus banner-only rows (e.g. directory launch catalog). */
export type CompareRowCtaBannerRowId = PublicPricingCompareRowId | 'directory_channels';

export type CompareRowCtaBannerRow = {
	label: string;
	rowId: CompareRowCtaBannerRowId;
};