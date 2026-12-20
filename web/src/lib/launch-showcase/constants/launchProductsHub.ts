/** pSEO copy for `/products` and filter index pages (categories, tags). */
export const PUBLIC_LAUNCH_PRODUCTS_HUB = {
	subtitle: 'All products',
	title: 'Business profiles on the social chart',
	filterPageTitleSuffix: 'Chart profiles',
	description:
		'Every live product on the OpenQuok chart, newest first. Browse indie SaaS, AI tools, and apps ranked by real view gain on Reels, Shorts, and TikTok.',
	seoKeywords: [
		'product launch directory',
		'new product launches',
		'indie saas directory',
		'startup product catalog',
		'live product launches',
		'social chart products'
	],
	/** Footer CTA on `/products/:slug` → `/submit`. */
	productDetailSubmitCtaLinkLabel: 'Submit your launch',
	productDetailSubmitCtaSuffix: 'to get listed in the live product launch directory.'
} as const;