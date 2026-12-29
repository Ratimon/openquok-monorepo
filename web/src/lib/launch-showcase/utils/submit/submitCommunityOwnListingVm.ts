import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';

export type SubmitCommunityOwnListingVm = {
	businessName: string;
	listingSlug: string;
	leadPost: LaunchShowcaseChartPostViewModel | null;
	postGroupId: string | null;
};