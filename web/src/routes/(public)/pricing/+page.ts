import { browser } from '$app/environment';
import type { MetaTagsProps } from 'svelte-meta-tags';

import type { PublicFaqItem } from '$lib/content/constants/faq';
import type { PublicPricingFaqSection } from '$lib/content/constants/faq/pricing/types';
import type { PublicPricingPageHeroCopy } from '$lib/billing/constants/publicPricingPageSeo';
import type { PublicPricingCadence } from '$lib/billing/constants/publicPricingCadence';
import type { PublicPricingProductLine } from '$lib/billing/constants/publicPricingProductLines';
import type { PublicPricingPageViewModel } from '$lib/billing';
import type { PublicPricingRouteId } from '$lib/billing/constants/publicPricingPageSeo';
import type { SubscriptionPeriod } from 'openquok-common';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, data }) => {
	const parentData = await parent();
	const { isLoggedIn: accurateIsLoggedIn, currentUser } = parentData;

	const roles = currentUser && 'roles' in currentUser ? currentUser.roles : [];
	const isPlatformAdmin = currentUser?.isPlatformAdmin || false;
	const isAdmin = roles?.includes('admin') || false;
	const isEditor = roles?.includes('editor') || false;

	if (browser && data) {
		const serverData = data as {
			pageMetaTags: MetaTagsProps;
			isLoggedIn: boolean;
			pageVmMonthly: PublicPricingPageViewModel;
			pageVmYearly: PublicPricingPageViewModel;
			defaultPeriod: SubscriptionPeriod;
			defaultCadence: PublicPricingCadence;
			publicFaqConfigPm: Record<string, string>;
			publicFaqSectionsVm: readonly PublicPricingFaqSection[];
			publicFaqItemsVm: PublicFaqItem[];
			schemaData: unknown;
			pricingRouteId: PublicPricingRouteId;
			productLine: PublicPricingProductLine;
			pricingHero: PublicPricingPageHeroCopy;
			pricingBreadcrumbLabel: string;
		};

		return {
			pageMetaTags: serverData.pageMetaTags,
			isLoggedIn: accurateIsLoggedIn,
			currentUser,
			isPlatformAdmin,
			isAdmin,
			isEditor,
			pageVmMonthly: serverData.pageVmMonthly,
			pageVmYearly: serverData.pageVmYearly,
			defaultPeriod: serverData.defaultPeriod,
			defaultCadence: serverData.defaultCadence,
			publicFaqConfigPm: serverData.publicFaqConfigPm,
			publicFaqSectionsVm: serverData.publicFaqSectionsVm,
			publicFaqItemsVm: serverData.publicFaqItemsVm,
			schemaData: serverData.schemaData,
			pricingRouteId: serverData.pricingRouteId,
			productLine: serverData.productLine,
			pricingHero: serverData.pricingHero,
			pricingBreadcrumbLabel: serverData.pricingBreadcrumbLabel
		};
	}

	return {
		...data,
		isLoggedIn: accurateIsLoggedIn,
		currentUser,
		isPlatformAdmin,
		isAdmin,
		isEditor
	};
};
