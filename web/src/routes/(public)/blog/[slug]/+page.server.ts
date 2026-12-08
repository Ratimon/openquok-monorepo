import type { MetaTagsProps } from 'svelte-meta-tags';
import type { BlogPostCommentViewModel } from '$lib/blogs/GetBlog.presenter.svelte';

import { error } from '@sveltejs/kit';

import { publicCmsSsrFetch, throwPublicCmsLoadError } from '$lib/public-cms';

import {
	buildBlogInlineImageSrc,
	createBlogPostSEOSchema,
	guessImageMimeFromFilename,
	highlightBlogCodeBlocksInHtml,
	normalizeBlogInlineImagesInHtml,
	prepareBlogContentForDisplay
} from '$lib/blogs/utils';
import { publicBlogBySlugPagePresenter } from '$lib/area-public/index';
import { getRootPathPublicBlog, getRootPathPublicBlogPost } from '$lib/area-public/constants/getRootPathPublicBlog';
import { blogPostHasProductSeoBlock } from '$lib/blogs/constants/blogSeoSchemaTopics';
import {
	loadPublicMarketingTestimonialsSection,
	type PublicTestimonialsSectionPageVm
} from '$lib/content/server/loadPublicMarketingTestimonialsSection.server';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';

export const ssr = true;

export async function load({ url, params, fetch, cookies, parent }) {
	const { slug } = params;

	// Guard against Next.js-like edge case: user hitting `/blog/<file>.jpg`.
	if (typeof slug !== 'string' || slug.trim().length === 0) throw error(404, 'Blog post not found');
	if (/\.(jpg|jpeg|png|gif|webp)$/i.test(slug)) throw error(404, 'Blog post not found');

	const accessToken = cookies.get('access_token');
	const isLoggedIn = !!accessToken;

	const { companyInformationPm, marketingInformationPm } = await parent();

	const rootBlog = getRootPathPublicBlog();

	// Configurable related posts count (kept here for easy tuning per route).
	const relatedPostsLimit = 2;

	let currentPostVm;
	let otherPostsVm;
	try {
		({ currentPostVm, otherPostsVm } = await publicBlogBySlugPagePresenter.loadDataForBlogPostBySlugStateless({
			slug,
			fetch: publicCmsSsrFetch(fetch, isLoggedIn),
			relatedLimit: relatedPostsLimit
		}));
	} catch (err) {
		throwPublicCmsLoadError(err);
	}

	if (!currentPostVm) {
		throw error(404, 'Blog post not found');
	}

	const comments: BlogPostCommentViewModel[] =
		await publicBlogBySlugPagePresenter.loadPostComments({ postId: currentPostVm.id, fetch });

	const { CONFIG_SCHEMA_COMPANY } = await import('$lib/config/constants/config');
	const companyConfig = companyInformationPm?.config as Record<string, string> | undefined;
	const companyName = String(companyConfig?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default);
	const companySiteUrl = companyConfig?.URL?.trim() || null;
	const companyLogoUrl =
		companyConfig?.LOGO_URL?.trim() || companyConfig?.LOGO?.trim() || null;

	const authorName =
		currentPostVm.author?.fullName ?? currentPostVm.author?.username ?? 'Anonymous';
	const topicName = currentPostVm.topic?.name ?? 'Blog';

	const publishedAt = currentPostVm.publishedAt ?? currentPostVm.createdAt;
	const updatedAt = currentPostVm.updatedAt ?? currentPostVm.createdAt;

	const minutes = currentPostVm.readingTimeMinutes ?? 0;
	const minutesLabel = minutes ? `${minutes} minute${minutes === 1 ? '' : 's'}` : `5 minutes`;

	const description =
		currentPostVm.description ??
		`Read ${currentPostVm.title} by ${authorName}. ${
			minutes ? `${minutes} minute read.` : ''
		}`.trim();

	const keywords = [
		'OpenQuok blog',
		topicName,
		authorName,
		`${topicName} social media scheduling`
	].filter((keyword) => typeof keyword === 'string' && keyword.trim().length > 0);

	let ogImageUrl = '';
	if (currentPostVm.heroImageFilename) {
		ogImageUrl = buildBlogInlineImageSrc(currentPostVm.heroImageFilename.trim());
	}

	const customImages = ogImageUrl
		? [
				{
					url: ogImageUrl,
					alt: `Featured image for ${currentPostVm.title}`,
					type: guessImageMimeFromFilename(currentPostVm.heroImageFilename ?? ''),
					width: 1200,
					height: 630
				}
			]
		: undefined;

	const twitterExtras = ogImageUrl
		? ([{ name: 'twitter:card', content: 'summary_large_image' }] as const)
		: [];

	const metaTags = await createMetaData({
		companyInformation: companyInformationPm,
		marketingInformation: marketingInformationPm,
		customTitle: currentPostVm.title || `${slug} Blog Post`,
		customDescription: description || `${slug} Blog Post`,
		customTags: keywords,
		customImages,
		customSlug: getRootPathPublicBlogPost(slug),
		openGraphType: 'article',
		customMetaTags: [
			{ property: 'article:published_time', content: publishedAt },
			{ property: 'article:modified_time', content: updatedAt },
			{ property: 'article:author', content: authorName },
			{ property: 'article:section', content: topicName },
			{ name: 'twitter:label1', content: 'Written by' },
			{ name: 'twitter:data1', content: authorName },
			{ name: 'twitter:label2', content: 'Reading time' },
			{ name: 'twitter:data2', content: minutesLabel },
			...twitterExtras
		],
		requestUrl: url
	}) satisfies MetaTagsProps;

	const canonical = buildCanonicalUrl(url);
	const pageMetaTags = withCanonicalMetaTags(metaTags, canonical);

	const canonicalHref = canonical;

	const schemaData = createBlogPostSEOSchema({
		post: currentPostVm,
		comments,
		canonicalUrl: canonicalHref,
		companyName,
		companySiteUrl,
		companyLogoUrl,
		requestUrl: url
	});

	const preparedContentHtml = normalizeBlogInlineImagesInHtml(
		prepareBlogContentForDisplay(currentPostVm.content ?? '')
	);
	const highlightedContentHtml = await highlightBlogCodeBlocksInHtml(preparedContentHtml);

	const publicTestimonialsSectionVm: PublicTestimonialsSectionPageVm | null =
		blogPostHasProductSeoBlock({
			topicSlug: currentPostVm.topic?.slug ?? null,
			topicId: currentPostVm.topic?.id ?? null,
			productName: currentPostVm.product?.name,
			productDescription: currentPostVm.product?.description
		})
			? loadPublicMarketingTestimonialsSection()
			: null;

	return {
		pageMetaTags,
		isLoggedIn,
		companyInformationPm,
		marketingInformationPm,
		rootBlog,
		slug,
		currentPostVm,
		otherPostsVm,
		comments,
		schemaData,
		highlightedContentHtml,
		publicTestimonialsSectionVm
	};
}
