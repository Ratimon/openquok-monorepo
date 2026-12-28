export type LaunchProductsHubStatsViewModel = {
	totalProducts: number;
};

export function toLaunchProductsHubStatsViewModel(totalProducts: number): LaunchProductsHubStatsViewModel {
	return { totalProducts: Math.max(0, totalProducts) };
}

export function formatLaunchProductsHubHeroDescription(stats: LaunchProductsHubStatsViewModel): string {
	const count = stats.totalProducts;
	const noun = count === 1 ? 'listing' : 'listings';
	return `${count.toLocaleString()} approved ${noun} on the OpenQuok chart, newest first.`;
}