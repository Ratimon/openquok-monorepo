import type { MetaTagsProps } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import { publicLaunchProductBySlugPagePresenter } from '$lib/area-public/index';
import { publicCmsSsrFetch } from '$lib/public-cms';

export const ssr = true;

export async function load({ params, url, fetch, parent, cookies }) {
	const { isLoggedIn, companyInformationPm, marketingInformationPm } = await parent();
	const accessToken = cookies.get('access_token');
	const ssrLoggedIn = Boolean(accessToken?.trim());
	const cmsFetch = publicCmsSsrFetch(fetch, isLoggedIn || ssrLoggedIn, accessToken);
	const listingSlug =
		typeof params.listingSlug === 'string' ? params.listingSlug.trim().toLowerCase() : '';
	if (!listingSlug) {
		throw error(404, 'Product not found');
	}

	const organizationId = url.searchParams.get('organizationId')?.trim() || undefined;
	// Defer private owner preview to the client (Bearer from access_token). Public listings SSR for all
	// visitors including signed-in users; only ?organizationId= defers draft preview loading.
	const ownerPreviewIntent = Boolean(organizationId);

	// Owner preview needs the browser access token (Bearer). SSR refresh would rotate cookies and
	// can blank the page after hydration — load draft listings on the client instead.
	const previewPageMeta = Object.freeze({
		robots: 'noindex, nofollow',
		title: 'Listing preview',
		description: 'Private owner preview of a product listing.'
	}) satisfies MetaTagsProps;

	if (ownerPreviewIntent) {
		return {
			listingSlug,
			organizationId: organizationId ?? null,
			productVm: null,
			productReviewsVm: null,
			productUpdatesVm: null,
			deferOwnerPreviewLoad: true as const,
			pageMetaTags: previewPageMeta,
			schemaData: null,
			noindex: true,
			isLoggedIn
		};
	}

	const publicDetail = await publicLaunchProductBySlugPagePresenter.loadPublicProductDetailStateless({
		listingSlug,
		fetch: cmsFetch,
		requestUrl: url,
		companyInformationPm: companyInformationPm ?? null,
		marketingInformationPm: marketingInformationPm ?? null
	});

	if (!publicDetail) {
		throw error(404, 'Product not found');
	}

	return {
		listingSlug,
		organizationId: organizationId ?? null,
		...publicDetail,
		isLoggedIn
	};
}