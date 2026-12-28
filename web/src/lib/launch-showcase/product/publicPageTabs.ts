export const PUBLIC_LAUNCH_PRODUCT_PAGE_TABS = [
	{ id: 'overview', label: 'Overview' },
	{ id: 'posts', label: 'All Posts' },
	{ id: 'pricing', label: 'Pricing' },
	{ id: 'reviews', label: 'Reviews' },
	{ id: 'updates', label: 'Updates' },
	{ id: 'faq', label: 'FAQ' },
	{ id: 'sell', label: 'Sell' }
] as const;

export type PublicLaunchProductPageTabId =
	(typeof PUBLIC_LAUNCH_PRODUCT_PAGE_TABS)[number]['id'];