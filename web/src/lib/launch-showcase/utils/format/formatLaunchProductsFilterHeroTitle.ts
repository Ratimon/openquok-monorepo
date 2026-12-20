import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
import { formatHubFilterHeroTitle } from '$lib/content/utils/formatHubFilterHeroTitle';

export function formatLaunchProductsFilterHeroTitle(...subjectParts: string[]): string {
	return formatHubFilterHeroTitle(
		PUBLIC_LAUNCH_PRODUCTS_HUB.filterPageTitleSuffix,
		...subjectParts
	);
}