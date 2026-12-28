import type { Component, Snippet } from 'svelte';

import type { ExtensionDetailViewModel } from '$lib/extensions-hub/index';
import type { CreatorListingHeroVm } from '$lib/extensions-hub/utils/buildCreatorExtensionsHubHeroVm';

export type BuildingBlockBookmarkToggleResult =
	| { ok: true; bookmarked: boolean }
	| { ok: false; error: string };

export type BuildingBlockRatingMutationResult = { ok: true } | { ok: false; error: string };

export type BuildingBlockDetailComponentProps = {
	/** Listing VM; prop name kept until listings VM rename. */
	extensionVm: ExtensionDetailViewModel;
	displayLikes: number;
	onLike: () => void | Promise<void>;
	onExternalClick?: () => void | Promise<void>;
	likeDisabled?: boolean;
	isBookmarked?: boolean;
	isLoggedIn?: boolean;
	onToggleBookmark?: (
		listingId: string,
		nextBookmarked: boolean
	) => Promise<BuildingBlockBookmarkToggleResult>;
	communityEnabled?: boolean;
	submitRating?: (listingId: string, rating: number) => Promise<BuildingBlockRatingMutationResult>;
	submittingRating?: boolean;
	onRatingSignInRequired?: () => void;
	onRatingUpgradeRequired?: () => void;
	/** OpenQuok pairing band — rendered after tags, above Install. */
	openQuokHeroVm?: CreatorListingHeroVm | null;
	/** SEO H1; falls back to `extensionVm.title` when omitted. */
	heroTitle?: string;
	/** When true, bookmark, category, rating, and actions render in the page sidebar. */
	useDetailSidebar?: boolean;
	detailSidebar?: Snippet;
};

export type BuildingBlockDetailComponent = Component<BuildingBlockDetailComponentProps>;

export function loadBuildingBlockDetailComponent(
	extensionType: ExtensionDetailViewModel['extensionType']
): Promise<{ default: BuildingBlockDetailComponent }> {
	if (extensionType === 'mcp') {
		return import('$lib/ui/templates/building-blocks/McpBuildingBlockDetail.svelte');
	}
	if (extensionType === 'both') {
		return import('$lib/ui/templates/building-blocks/BothBuildingBlockDetail.svelte');
	}
	return import('$lib/ui/templates/building-blocks/SkillBuildingBlockDetail.svelte');
}
