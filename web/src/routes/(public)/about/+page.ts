import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type { PublicLandingHeroStatBadge } from '$lib/content/constants/marketing/publicLandingHeroStatBadges';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const { isLoggedIn: accurateIsLoggedIn } = await parent();

	if (browser && data) {
		const serverData = data as {
			companyName: string;
			companyUrl: string;
			supportEmail: string;
			supportPhone: string;
			companyAddress: string;
			responsiblePerson: string;
			pageMetaTags: MetaTagsProps;
			schemaData: unknown;
			isLoggedIn: boolean;
			companyInformationPm: unknown;
			aboutIntro: string;
			aboutStatBadges: readonly PublicLandingHeroStatBadge[];
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			schemaData: serverData.schemaData,
			isLoggedIn: accurateIsLoggedIn,
			companyInformationPm: serverData.companyInformationPm,
			companyName: serverData.companyName,
			companyUrl: serverData.companyUrl,
			supportEmail: serverData.supportEmail,
			supportPhone: serverData.supportPhone,
			companyAddress: serverData.companyAddress,
			responsiblePerson: serverData.responsiblePerson,
			aboutIntro: serverData.aboutIntro,
			aboutStatBadges: serverData.aboutStatBadges
		};
	}

	return {
		...data,
		isLoggedIn: accurateIsLoggedIn
	};
}
