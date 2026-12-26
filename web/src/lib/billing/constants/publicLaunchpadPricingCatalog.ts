import type { PublicPricingCompareCellViewModel } from '$lib/billing/GetPublicPricing.presenter.svelte';

export type PublicPricingLaunchSku = 'free' | 'standard' | 'premium';

export type PublicPricingLaunchCreditSku = 'credit_1' | 'credit_200';

export const PUBLIC_LAUNCHPAD_CREDIT_SKU_ORDER: readonly PublicPricingLaunchCreditSku[] = [
	'credit_1',
	'credit_200'
] as const;

export const PUBLIC_LAUNCHPAD_SKU_ORDER: readonly PublicPricingLaunchSku[] = [
	'free',
	'standard',
	'premium'
] as const;

export const PUBLIC_LAUNCHPAD_FEATURED_SKU: PublicPricingLaunchSku = 'standard';

export const PUBLIC_LAUNCH_FREE_WEEKLY_LISTINGS = 5;
export const PUBLIC_LAUNCH_STANDARD_WEEKLY_LISTINGS = 10;
export const PUBLIC_LAUNCH_PREMIUM_WEEKLY_LISTINGS = 30;

export type PublicLaunchpadPlanMeta = {
	name: string;
	tagline: string;
	priceUsd: number;
	features: readonly string[];
	compareFootnote?: string;
};

export const PUBLIC_LAUNCHPAD_PLAN_META: Record<PublicPricingLaunchSku, PublicLaunchpadPlanMeta> = {
	free: {
		name: 'Free Launch',
		tagline: 'Queue one public product page per workspace.',
		priceUsd: 0,
		compareFootnote: 'One free listing per workspace',
		features: [
			'One free launch per Agent workspace',
			'Up to 5 post lists per week',
			'Public /products/{slug} page after approval',
			'Social scheduler not included — subscribe separately'
		]
	},
	standard: {
		name: 'Standard Launch',
		tagline: 'Faster review and higher weekly listing capacity for one product page.',
		priceUsd: 19,
		compareFootnote: 'Up to 10 post lists per week',
		features: [
			`Up to ${PUBLIC_LAUNCH_STANDARD_WEEKLY_LISTINGS} post lists per week`,
			'Guaranteed published product page for life',
			'Dofollow for 6 months, then while community note rules are met',
			'One-time purchase — no monthly subscription'
		]
	},
	premium: {
		name: 'Premium Launch',
		tagline: 'Higher weekly capacity, lifetime page, and premium dofollow on one listing.',
		priceUsd: 59,
		compareFootnote: 'Up to 30 post lists per week',
		features: [
			`Up to ${PUBLIC_LAUNCH_PREMIUM_WEEKLY_LISTINGS} post lists per week`,
			'Guaranteed published product page for life',
			'Lifetime dofollow on the primary outbound link',
			'Faster admin review than the free queue'
		]
	}
};

export const PUBLIC_LAUNCHPAD_CREDIT_PLAN_META: Record<
	PublicPricingLaunchCreditSku,
	PublicLaunchpadPlanMeta
> = {
	credit_1: {
		name: '1 credit',
		tagline: 'One unit for scheduling over your monthly cap, weekly post lists, or listing a publish on Launchpad.',
		priceUsd: 1,
		features: [
			'One extra scheduled or queued post over your workspace scheduling per month cap, one extra weekly post-list, or one leaderboard listing per channel when a scheduled publish is not included on your plan',
			'Paid scheduler subscribers get unlimited weekly post lists and auto-list on scheduled publishes — credits then cover scheduling overflow only',
			'Same unit as the 200-credit bundle; buy after at least one approved listing'
		]
	},
	credit_200: {
		name: '200 credits',
		tagline: 'Bulk credits for heavy scheduling, listing, and Launchpad leaderboard steps.',
		priceUsd: 100,
		compareFootnote: '$0.50 per credit',
		features: [
			'200 credits on your workspace — scheduling overflow, post-list overflow, or leaderboard listing from publishes when not on a paid scheduler plan',
			'Half the per-credit cost vs buying singles',
			'Does not raise your plan cap — each overflow action still costs one credit'
		]
	}
};

export type PublicLaunchpadCompareRowId =
	| 'weekly_new_listing_cap'
	| 'community_note_insights'
	| 'published_product_page'
	| 'admin_review_speed'
	| 'dofollow_primary_link'
	| 'dofollow_keep_active'
	| 'dofollow_top3_grace'
	| 'credit_packs';

export type PublicLaunchpadCompareRowDefinition = {
	id: PublicLaunchpadCompareRowId;
	label: string;
	tooltip?: string;
};

export const PUBLIC_LAUNCHPAD_COMPARE_ROWS: readonly PublicLaunchpadCompareRowDefinition[] = [
	{
		id: 'weekly_new_listing_cap',
		label: 'Post lists per week',
		tooltip:
			'How many new post lists you can add to the Launchpad leaderboard each week. Not the same as social scheduling. Unlimited on paid workspace subscriptions.'
	},
	{
		id: 'community_note_insights',
		label: 'Curated viral idea',
		tooltip:
			'Export the angle from community notes on your listing, then write your own version. Keep the hook and why it worked — rewrite every line in your voice.'
	},
	{
		id: 'published_product_page',
		label: 'Published /products page',
		tooltip:
			'Paid Standard and Premium listings stay published after approval unless you or admin unpublish. Free lists after approval without a time limit.'
	},
	{
		id: 'admin_review_speed',
		label: 'Admin review speed',
		tooltip: 'Paid launches are reviewed ahead of the free queue.'
	},
	{
		id: 'dofollow_primary_link',
		label: 'Dofollow on primary outbound link',
		tooltip:
			'Applies to the main website link on your /products page. Premium stays dofollow for life. Standard is dofollow for six months after approval. Free is not bundled — earn it with the rows below.'
	},
	{
		id: 'dofollow_keep_active',
		label: 'Keep dofollow active',
		tooltip:
			'After the included window, Standard needs a qualifying community note (20+ characters) on another workspace’s approved listing at least once every 30 days. Free can also earn dofollow when your org holds the top community note on a weekly top-3 leaderboard post and the same 30-day outside-note rule is met. Premium needs no ongoing action.'
	},
	{
		id: 'dofollow_top3_grace',
		label: 'Top-3 leaderboard grace',
		tooltip:
			'When your listing’s post is in the weekly top three, dofollow on the primary link can continue for seven days after it drops off the top three — even on Free. Refreshed daily.'
	},
	{
		id: 'credit_packs',
		label: 'Credit packs ($1 / $100)',
		tooltip:
			'One credit = one extra scheduled or queued post over your workspace scheduling per month cap, one extra weekly post-list when over cap, or one OpenQuok scheduled publish onto the leaderboard (per channel on an existing showcased post) when your plan does not include that. Refreshing stats on a post already on the leaderboard is free. Paid workspace subscribers (not on scheduler trial) get leaderboard listing from the calendar without per-channel credits.'
	}
];

function launchCompareCell(
	rowId: PublicLaunchpadCompareRowId,
	sku: PublicPricingLaunchSku
): PublicPricingCompareCellViewModel {
	switch (rowId) {
		case 'weekly_new_listing_cap':
			if (sku === 'free') return { kind: 'text', text: `${PUBLIC_LAUNCH_FREE_WEEKLY_LISTINGS} / week` };
			if (sku === 'standard') {
				return { kind: 'text', text: `${PUBLIC_LAUNCH_STANDARD_WEEKLY_LISTINGS} / week` };
			}
			return { kind: 'text', text: `${PUBLIC_LAUNCH_PREMIUM_WEEKLY_LISTINGS} / week` };
		case 'community_note_insights':
			return { kind: 'included' };
		case 'published_product_page':
			if (sku === 'free') return { kind: 'text', text: 'After approval' };
			return { kind: 'text', text: 'Lifetime' };
		case 'admin_review_speed':
			if (sku === 'free') return { kind: 'text', text: 'Free queue' };
			if (sku === 'standard') return { kind: 'text', text: 'Priority' };
			return { kind: 'text', text: 'Fastest' };
		case 'dofollow_primary_link':
			if (sku === 'free') return { kind: 'text', text: 'Earn only' };
			if (sku === 'standard') return { kind: 'text', text: '6 months after approval' };
			return { kind: 'text', text: 'Lifetime' };
		case 'dofollow_keep_active':
			if (sku === 'free') {
				return { kind: 'text', text: 'Top note on top 3 + outside note / 30 days' };
			}
			if (sku === 'standard') {
				return { kind: 'text', text: 'Outside note every 30 days (after month 6)' };
			}
			return { kind: 'text', text: 'Not required' };
		case 'dofollow_top3_grace':
			if (sku === 'free') return { kind: 'text', text: '7 days after top-3 week' };
			return { kind: 'text', text: '—' };
		case 'credit_packs':
			return sku === 'free' ? { kind: 'excluded' } : { kind: 'included' };
		default:
			return { kind: 'excluded' };
	}
}

export function launchpadCompareCellsForRow(
	rowId: PublicLaunchpadCompareRowId
): Record<PublicPricingLaunchSku, PublicPricingCompareCellViewModel> {
	const cells = {} as Record<PublicPricingLaunchSku, PublicPricingCompareCellViewModel>;
	for (const sku of PUBLIC_LAUNCHPAD_SKU_ORDER) {
		cells[sku] = launchCompareCell(rowId, sku);
	}
	return cells;
}