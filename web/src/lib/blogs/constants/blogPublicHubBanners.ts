import type { CompareRowCtaBannerRow } from '$lib/ui/templates/banners/compareRowCtaBanner.types';

/** Inline hub banners on `/blog` (index list). */

export const BLOG_PUBLIC_HUB_DIAGONAL_BANNER_HEADLINE =
	'Schedule posts, directories, and SEO in one workspace?';

export const BLOG_PUBLIC_HUB_DIAGONAL_BANNER_CTA_LABEL = 'See pricing';

/** More icons + larger stack on the banner than on the pricing table row. */
export const BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROW_ICON_LIMIT = 12;

/** Pricing-style icon rows for the hub diagonal banner (replaces hero image). */
export const BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROWS = [
	{ label: 'Social channels', rowId: 'channels' },
	{ label: 'Agent integrations', rowId: 'agent_integrations' }
] as const satisfies readonly CompareRowCtaBannerRow[];