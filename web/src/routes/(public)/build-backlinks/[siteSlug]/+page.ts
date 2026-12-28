import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type {
	ListingsHubBreadcrumbKind,
	ListingsHubBreadcrumbVariant
} from '$lib/content/utils/buildPublicLandingBreadcrumbItems';
import type { ListingCommentViewModel } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { LinkDirectorySiteDto } from '$lib/link-directory/index';
import type { BuildBacklinksGuideSectionVm } from '$lib/link-directory/utils/site/buildBuildBacklinksGuideSections';
import type { BuildBacklinksSiteFaqSection } from '$lib/link-directory/utils/site/buildBuildBacklinksSiteFaqSection';
import type { PublicChannelSiblingGridItem } from '$lib/content/utils/buildPublicChannelSiblingGridCopy';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { isLoggedIn: accurateIsLoggedIn, currentUser } = parentData;

	if (browser && data) {
		const serverData = data as {
			pageMetaTags: MetaTagsProps;
			isLoggedIn: boolean;
			commentsVm: ListingCommentViewModel[];
			siteVm: LinkDirectorySiteDto;
			guideSections: BuildBacklinksGuideSectionVm[];
			siteFaqSection: BuildBacklinksSiteFaqSection;
			schemaData: unknown;
			heroTitle: string;
			metaTitle: string;
			metaDescription: string;
			listingsBreadcrumb: {
				kind: ListingsHubBreadcrumbKind;
				variant: ListingsHubBreadcrumbVariant;
				siteLabel?: string | null;
			};
			categorySiblingGridItems: PublicChannelSiblingGridItem[];
			categorySiblingGridCategoryName: string | null;
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			commentsVm: serverData.commentsVm,
			siteVm: serverData.siteVm,
			guideSections: serverData.guideSections,
			siteFaqSection: serverData.siteFaqSection,
			schemaData: serverData.schemaData,
			heroTitle: serverData.heroTitle,
			metaTitle: serverData.metaTitle,
			metaDescription: serverData.metaDescription,
			listingsBreadcrumb: serverData.listingsBreadcrumb,
			categorySiblingGridItems: serverData.categorySiblingGridItems,
			categorySiblingGridCategoryName: serverData.categorySiblingGridCategoryName
		};
	}

	return {
		...data,
		isLoggedIn: accurateIsLoggedIn,
		currentUser
	};
};
