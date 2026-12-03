import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type { PublicTestimonialsSectionPageVm } from '$lib/content/server/loadPublicMarketingTestimonialsSection.server';
import type { PublicOpportunitiesPreviewVm } from '$lib/opportunities/server/loadAgentOpportunitiesPreview.server';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const { isLoggedIn: accurateIsLoggedIn } = await parent();

	if (browser && data) {
		const serverData = data as {
			pageMetaTags: MetaTagsProps;
			schemaData: unknown;
			isLoggedIn: boolean;
			landingPageConfigVm: Record<string, string>;
			opportunitiesPreviewVm: PublicOpportunitiesPreviewVm;
			publicTestimonialsSectionVm: PublicTestimonialsSectionPageVm;
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			schemaData: serverData.schemaData,
			isLoggedIn: accurateIsLoggedIn,
			landingPageConfigVm: serverData.landingPageConfigVm,
			opportunitiesPreviewVm: serverData.opportunitiesPreviewVm,
			publicTestimonialsSectionVm: serverData.publicTestimonialsSectionVm
		};
	}

	return {
		...data,
		isLoggedIn: accurateIsLoggedIn
	};
};
