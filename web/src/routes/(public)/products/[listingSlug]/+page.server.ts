import type { MetaTagsProps } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { publicCmsSsrFetch } from '$lib/public-cms';
import {
	createLaunchProductDetailSchema,
	resolveLaunchProductSeoDescription
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph } from '$lib/seo/jsonLdSchema';

export const ssr = true;

export async function load({ params, url, fetch, parent }) {
	const { isLoggedIn } = await parent();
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
		description: 'Private owner preview of a chart listing.'
	}) satisfies MetaTagsProps;

	if (ownerPreviewIntent) {
		return {
			listingSlug,
			organizationId: organizationId ?? null,
			productVm: null,
			productReviewsVm: null,
			deferOwnerPreviewLoad: true as const,
			pageMetaTags: previewPageMeta,
			schemaData: null,
			noindex: true,
			isLoggedIn
		};
	}

	const productVm = await launchShowcaseRepository.getProductBySlug(listingSlug, {
		fetch: publicCmsSsrFetch(fetch, false)
	});

	if (!productVm) {
		throw error(404, 'Product not found');
	}

	const productReviewsVm =
		productVm.status === 'approved' && !productVm.isSharePreview
			? await launchShowcaseRepository.getProductReviews(listingSlug, {
					fetch: publicCmsSsrFetch(fetch, false)
				})
			: null;

	const { companyInformationPm, marketingInformationPm } = await parent();
	const companyName = companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

	const customTitle = productVm.profile.name;
	const customDescription = resolveLaunchProductSeoDescription(productVm.profile);

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: `${customTitle} | ${companyName}`,
		customDescription,
		customSlug: `products/${listingSlug}`,
		requestUrl: url
	});

	const canonical = buildCanonicalUrl(url);
	const robots =
		productVm.isOwnerPreview || productVm.status !== 'approved'
			? 'noindex, nofollow'
			: 'index,follow';

	const pageMetaTags = withCanonicalMetaTags(
		{ ...metaTags, robots },
		canonical,
		{
			openGraph: { title: customTitle, description: customDescription },
			twitter: { title: customTitle, description: customDescription }
		}
	) satisfies MetaTagsProps;

	const schemaData = createJsonLdGraph(
		createLaunchProductDetailSchema({
			canonical,
			origin: url.origin,
			companyName,
			pageTitle: customTitle,
			pageDescription: customDescription,
			productVm
		})
	);

	return {
		listingSlug,
		organizationId: organizationId ?? null,
		productVm,
		productReviewsVm,
		deferOwnerPreviewLoad: false as const,
		pageMetaTags,
		schemaData,
		noindex: productVm.isOwnerPreview || productVm.status !== 'approved',
		isLoggedIn
	};
}