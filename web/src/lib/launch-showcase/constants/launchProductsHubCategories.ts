export type LaunchProductsHubCategory = {
	slug: string;
	name: string;
	description: string;
	/** Profile tag labels slugified with `slugifyLaunchProductTag`. */
	tagSlugs: string[];
};

/** Curated groups for `/products/categories` — counts use tag intersection on approved listings. */
export const LAUNCH_PRODUCTS_HUB_CATEGORIES: readonly LaunchProductsHubCategory[] = [
	{
		slug: 'saas',
		name: 'SaaS',
		description: 'Subscription and cloud software products listed on the chart.',
		tagSlugs: ['saas', 'b2b-saas', 'cloud']
	},
	{
		slug: 'developer-tools',
		name: 'Developer tools',
		description: 'APIs, SDKs, and tooling built for engineering teams.',
		tagSlugs: ['developer-tools', 'devtools', 'api']
	},
	{
		slug: 'ai',
		name: 'AI',
		description: 'Products that ship AI-assisted workflows or models.',
		tagSlugs: ['ai', 'machine-learning', 'llm']
	},
	{
		slug: 'marketing',
		name: 'Marketing',
		description: 'Growth, analytics, and go-to-market products.',
		tagSlugs: ['marketing', 'seo', 'social-media']
	},
	{
		slug: 'productivity',
		name: 'Productivity',
		description: 'Tools that help teams plan, write, and ship faster.',
		tagSlugs: ['productivity', 'collaboration', 'workflow']
	}
] as const;

export function getLaunchProductsHubCategoryBySlug(
	slug: string
): LaunchProductsHubCategory | undefined {
	const trimmed = slug.trim();
	if (!trimmed) return undefined;
	return LAUNCH_PRODUCTS_HUB_CATEGORIES.find((category) => category.slug === trimmed);
}

/** Member tag slugs for hub/API filters (OR: listing matches any slug in the list). */
export function expandLaunchProductsCategoryTagSlugs(categorySlug: string): string[] | undefined {
	const category = getLaunchProductsHubCategoryBySlug(categorySlug);
	return category?.tagSlugs.length ? [...category.tagSlugs] : undefined;
}