import type { PublicPricingCompareRowDefinition } from '$lib/billing/constants/publicPricingCatalog';

/** Product-line filter for pricing marketing (compare table + plan cards). */
export type PublicPricingProductLine = 'all' | 'social' | 'directory' | 'launchpad';

/** Shown on `/pricing` when a subscription product-line filter is active. */
export const PUBLIC_PRICING_FILTERED_PRODUCT_LINE_FOOTNOTE =
	'All paid plans include Social scheduling and Directory launch on the same workspace.';

/** Shown on Launchpad / one-time cadence — scheduler stays a separate monthly product. */
export const PUBLIC_PRICING_LAUNCHPAD_PRODUCT_LINE_FOOTNOTE =
	'Launchpad deals are one-time per listing (weekly caps vary by tier). Social scheduler, calendar publish, and auto-submit stay on the monthly subscription — use Monthly or Yearly for workspace pricing.';

/** Launchpad tab on Monthly/Yearly — bundled launch ships with paid subscription tiers. */
export const PUBLIC_PRICING_LAUNCHPAD_SUBSCRIPTION_FOOTNOTE =
	'Solo and Team include one Standard Launch; Ultimate and Max include one Premium Launch after your first paid invoice. Launch benefits are unavailable during the scheduler trial.';

/** Hub cadence “All” — subscriptions plus per-listing launch SKUs on one page. */
export const PUBLIC_PRICING_COMBINED_CADENCE_FOOTNOTE =
	'Workspace subscriptions bill monthly or yearly and include social scheduling plus leaderboard post lists. One-time launch deals are priced per product listing.';

/** Which product line a compare row or card bullet belongs to. `shared` rows appear in every filter mode. */
export type PublicPricingFeatureLine = 'social' | 'directory' | 'shared' | 'launchpad';

export type PublicPricingCardFeatureDefinition = {
	label: string;
	line: PublicPricingFeatureLine;
};

export function featureLineVisibleForProductLine(
	line: PublicPricingFeatureLine,
	productLine: PublicPricingProductLine
): boolean {
	if (productLine === 'launchpad') return line === 'launchpad' || line === 'shared';
	if (productLine === 'all') return true;
	if (line === 'shared') return true;
	return line === productLine;
}

/** Subscription-backed Launchpad tab: chart posts need scheduler limits, not full social matrix. */
const LAUNCHPAD_SUBSCRIPTION_COMPARE_ROW_IDS = new Set<PublicPricingCompareRowDefinition['id']>([
	'workspaces',
	'posts_per_month',
	'launchpad_posts_listed_per_week',
	'launchpad_community_note_insights',
	'channels',
	'team_members',
	'subscription_bundled_launch',
	'calendar_views',
	'multi_channel_publishing'
]);

export function filterCompareRowsByProductLine(
	rows: readonly PublicPricingCompareRowDefinition[],
	productLine: PublicPricingProductLine
): PublicPricingCompareRowDefinition[] {
	if (productLine === 'launchpad') {
		return rows.filter(
			(row) =>
				featureLineVisibleForProductLine(row.line, productLine) ||
				LAUNCHPAD_SUBSCRIPTION_COMPARE_ROW_IDS.has(row.id)
		);
	}
	return rows.filter((row) => featureLineVisibleForProductLine(row.line, productLine));
}

export function publicPricingCardFeatureLabels(
	definitions: readonly PublicPricingCardFeatureDefinition[],
	productLine: PublicPricingProductLine = 'all'
): string[] {
	return definitions
		.filter((feature) => featureLineVisibleForProductLine(feature.line, productLine))
		.map((feature) => feature.label);
}

export function cardFeatureDefinitionsForLine(
	definitions: readonly PublicPricingCardFeatureDefinition[],
	line: PublicPricingFeatureLine
): readonly PublicPricingCardFeatureDefinition[] {
	return definitions.filter((feature) => feature.line === line);
}

/**
 * Landing home tab: show the union of what `/social-media-management` and
 * `/directory-submission-tool` each surface in their pricing detail cards.
 */
export function mergeLandingTabFeaturesForAllProductLines(
	socialFeatures: readonly string[],
	directoryFeatures: readonly string[],
	perLineLimit: number,
	combinedLimit: number
): string[] {
	const seen = new Set<string>();
	const merged: string[] = [];
	const socialSlice = socialFeatures.slice(0, perLineLimit);
	const directorySlice = directoryFeatures.slice(0, perLineLimit);
	let socialIdx = 0;
	let directoryIdx = 0;

	while (merged.length < combinedLimit && (socialIdx < socialSlice.length || directoryIdx < directorySlice.length)) {
		if (directoryIdx < directorySlice.length) {
			const feature = directorySlice[directoryIdx++];
			const key = feature.toLowerCase();
			if (!seen.has(key)) {
				seen.add(key);
				merged.push(feature);
			}
		}
		if (merged.length >= combinedLimit) break;

		if (socialIdx < socialSlice.length) {
			const feature = socialSlice[socialIdx++];
			const key = feature.toLowerCase();
			if (!seen.has(key)) {
				seen.add(key);
				merged.push(feature);
			}
		}
	}

	return merged;
}
