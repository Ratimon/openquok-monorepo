import type { MetaTagsProps } from 'svelte-meta-tags';

import { error } from '@sveltejs/kit';

import { prepareBlogRichTextForDisplay } from '$lib/blogs/utils/blogContent';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import {
	buildLaunchProductFaqIntroDescription,
	buildLaunchProductFaqSectionTitle,
	launchProductFaqItemsToPublicFaqItems,
	resolveLaunchProductPageFaqItems
} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';
import {
	createLaunchProductDetailSchema,
	resolveLaunchProductSeoDescription
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
import { publicCmsSsrFetch } from '$lib/public-cms';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';
import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';

export const ssr = true;

export async function load({ params, url, fetch, parent, cookies }) {
	const { isLoggedIn } = await parent();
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

	const productVm = await launchShowcaseRepository.getProductBySlug(listingSlug, {
		fetch: cmsFetch
	});

	if (!productVm) {
		throw error(404, 'Product not found');
	}

	const productReviewsVm =
		productVm.status === 'approved' && !productVm.isSharePreview
			? await launchShowcaseRepository.getProductReviews(listingSlug, {
					fetch: cmsFetch
				})
			: null;

	const productUpdatesVm =
		productVm.status === 'approved' && !productVm.isSharePreview
			? await launchShowcaseRepository.getProductUpdates(listingSlug, {
					fetch: cmsFetch,
					limit: 1,
					offset: 0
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

	const showProductFaqJsonLd =
		productVm.status === 'approved' && !productVm.isSharePreview;

	const reviewsSchemaInput =
		productReviewsVm?.summary?.reviewCount && productReviewsVm.summary.reviewCount > 0
			? {
					summary: {
						reviewCount: productReviewsVm.summary.reviewCount,
						averageRating: productReviewsVm.summary.averageRating
					},
					reviews: productReviewsVm.reviews.map((row) => ({
						id: row.id,
						rating: row.rating,
						body: row.body,
						createdAt: row.createdAt,
						author: {
							fullName: row.author.fullName,
							username: row.author.username
						}
					}))
				}
			: null;

	const productFaqJsonLd = showProductFaqJsonLd
		? (() => {
				const { profile } = productVm;
				const reviewsSummary =
					productReviewsVm?.summary?.reviewCount
						? {
								reviewCount: productReviewsVm.summary.reviewCount,
								averageRating: productReviewsVm.summary.averageRating
							}
						: null;
				const faqItems = resolveLaunchProductPageFaqItems({
					productName: profile.name,
					slug: productVm.slug,
					approvedAt: productVm.approvedAt,
					websiteFollow: productVm.websiteFollow,
					profile,
					reviewsSummary,
					savedFaqs: profile.productPageFaq
				});
				const introHtml = buildLaunchProductFaqIntroDescription({
					productName: profile.name,
					profile
				});

				return createPublicFaqSEOSchema({
					pageUrl: `${canonical}#product-faq`,
					name: buildLaunchProductFaqSectionTitle(profile.name),
					description: stripHtmlToPlainText(
						prepareBlogRichTextForDisplay(introHtml)
					),
					items: launchProductFaqItemsToPublicFaqItems(faqItems)
				});
			})()
		: {};

	const schemaData = createJsonLdGraph(
		filterNonEmptyJsonLdNodes([
			...createLaunchProductDetailSchema({
				canonical,
				origin: url.origin,
				companyName,
				pageTitle: customTitle,
				pageDescription: customDescription,
				productVm,
				reviewsInput: reviewsSchemaInput,
				hasFaqSection: showProductFaqJsonLd
			}),
			productFaqJsonLd
		])
	);

	return {
		listingSlug,
		organizationId: organizationId ?? null,
		productVm,
		productReviewsVm,
		productUpdatesVm,
		deferOwnerPreviewLoad: false as const,
		pageMetaTags,
		schemaData,
		noindex: productVm.isOwnerPreview || productVm.status !== 'approved',
		isLoggedIn
	};
}