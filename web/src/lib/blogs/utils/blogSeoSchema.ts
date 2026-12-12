import { base } from '$app/paths';

import type {
	Blog,
	CollectionPage,
	FAQPage,
	HowTo,
	ImageObject,
	ItemList,
	Offer,
	Person,
	Product,
	ProfilePage,
	Question,
	SoftwareSourceCode,
	Table,
	Thing,
	WebPageElement
} from 'schema-dts';

import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';

import {
	getRootPathPublicBlog,
	getRootPathPublicBlogAuthor,
	getRootPathPublicBlogPost
} from '$lib/area-public/constants/getRootPathPublicBlog';
import type {
	BlogAuthorPublicViewModel,
	BlogPostBySlugPublicViewModel,
	BlogPostCommentViewModel,
	BlogPostPublicViewModel,
	BlogTopicOverviewPublicViewModel
} from '$lib/blogs/GetBlog.presenter.svelte';
import type { BlogSeoFaqItem, BlogSeoHowtoStep, BlogSeoProduct } from '$lib/blogs/blog.types';
import { buildBlogPostAudienceSchema } from '$lib/blogs/utils/blogPostAudienceSchema';
import {
	blogPostHasProductSeoBlock,
	isBlogTopicEligibleForGuide,
	isBlogTopicEligibleForHowTo,
	isBlogTopicEligibleForProduct
} from '$lib/blogs/constants/blogSeoSchemaTopics';
import { PUBLIC_OPENQUOK_TESTIMONIALS } from '$lib/content/constants/testimonials/publicOpenQuokTestimonials';
import {
	attachReviewsToProductNode,
	createPublicTestimonialsSEOSchema
} from '$lib/content/utils/createPublicTestimonialsSEOSchema';
import { prepareBlogRichTextForDisplay } from '$lib/blogs/utils/blogContent';
import { createBlogChildPageBreadcrumbListSchema } from '$lib/blogs/utils/buildBlogBreadcrumbItems';
import { getBlogAuthorProfilePath } from '$lib/blogs/utils/blogAuthorPaths';
import {
	blogCodeEncodingFormat,
	parseBlogCodeBlocksFromHtml
} from '$lib/blogs/utils/blogCodeHighlight';
import {
	blogPostPromptAnchorId,
	blogPostPromptNodeId,
	parseBlogPromptBlockquotesFromHtml
} from '$lib/blogs/utils/blogPromptBlockquotes';
import {
	blogPostTableAnchorId,
	blogPostTableNodeId,
	parseBlogHtmlTablesFromHtml
} from '$lib/blogs/utils/blogTables';
import {
	buildBlogInlineImageSrc,
	extractBlogInlineImagesFromHtml,
	resolveBlogImageStorageKey
} from '$lib/blogs/utils/blogImages';
import {
	blogPostSidebarCtaSignUpAbsoluteUrl,
	createBlogPostSidebarCtaSchemaNode
} from '$lib/blogs/utils/createBlogPostSidebarCtaSchema';
import { createHowToSEOSchema } from '$lib/seo/createHowToSEOSchema';
import { createOpenQuokMerchantReturnPolicy } from '$lib/seo/createMerchantReturnPolicySEOSchema';
import { guessImageMimeFromFilename } from '$lib/seo/guessImageMimeFromFilename';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes, type JsonLdGraphSchema } from '$lib/seo/jsonLdSchema';

export { guessImageMimeFromFilename };

function absoluteAppUrl(origin: string, pathname: string): string {
	const b = base === '/' ? '' : base.replace(/\/$/, '');
	const p = pathname.startsWith('/') ? pathname : `/${pathname}`;
	return `${origin}${b}${p}`;
}

function collectionPageNode(params: {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	mainEntityId?: string;
	/** Additional `@id` refs surfaced on this hub (e.g. featured post list). */
	supplementaryPartIds?: string[];
}): CollectionPage {
	const { canonicalUrl, origin, companyName, name, description, mainEntityId, supplementaryPartIds } =
		params;

	const hasPart =
		supplementaryPartIds && supplementaryPartIds.length > 0
			? supplementaryPartIds.map((id) => ({ '@id': id }))
			: undefined;

	return {
		'@type': 'CollectionPage',
		'@id': `${canonicalUrl}#webpage`,
		name,
		description,
		url: canonicalUrl,
		...(mainEntityId ? { mainEntity: { '@id': mainEntityId } } : {}),
		...(hasPart ? { hasPart } : {}),
		isPartOf: {
			'@type': 'WebSite',
			name: companyName,
			url: origin
		}
	};
}

function blogPostingListItemRef(origin: string, post: BlogPostPublicViewModel) {
	return {
		'@type': 'BlogPosting' as const,
		headline: post.title,
		description: post.description?.trim() || undefined,
		url: absoluteAppUrl(origin, `/${getRootPathPublicBlogPost(post.slug)}`),
		datePublished: post.createdAt ? new Date(post.createdAt).toISOString() : undefined
	};
}

function blogPostItemListNode(params: {
	canonicalUrl: string;
	origin: string;
	listName: string;
	listDescription: string;
	posts: BlogPostPublicViewModel[];
	/** URL fragment for `@id` (default `posts-list`). */
	listFragmentId?: string;
	totalCount?: number;
	listOffset?: number;
}): ItemList {
	const {
		canonicalUrl,
		origin,
		listName,
		listDescription,
		posts,
		listFragmentId = 'posts-list',
		totalCount,
		listOffset = 0
	} = params;

	return {
		'@type': 'ItemList',
		'@id': `${canonicalUrl}#${listFragmentId}`,
		name: listName,
		description: listDescription,
		url: canonicalUrl,
		numberOfItems: totalCount ?? posts.length,
		itemListElement: posts.map((post, index) => ({
			'@type': 'ListItem',
			position: listOffset + index + 1,
			item: blogPostingListItemRef(origin, post)
		}))
	};
}

export type CreateBlogIndexSEOSchemaParams = {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	/** Paginated published posts on the current page (includes featured by publish date). */
	posts: BlogPostPublicViewModel[];
	featuredPosts?: BlogPostPublicViewModel[];
	/** Total published posts across pagination (includes featured). */
	latestTotalCount: number;
	latestListOffset?: number;
};

const BLOG_INDEX_FEATURED_LIST_FRAGMENT = 'featured-posts-list';
const BLOG_INDEX_LATEST_LIST_FRAGMENT = 'latest-posts-list';

/** JSON-LD for `/blog` — `Blog` hub + featured/latest `ItemList` nodes. */
export function createBlogIndexSEOSchema(params: CreateBlogIndexSEOSchemaParams): JsonLdGraphSchema {
	const {
		canonicalUrl,
		origin,
		companyName,
		name,
		description,
		posts,
		featuredPosts = [],
		latestTotalCount,
		latestListOffset = 0
	} = params;
	const blogIndexUrl = absoluteAppUrl(origin, `/${getRootPathPublicBlog()}`);

	const seenBlogPostIds = new Set<string>();
	const postsForBlogNode = [...featuredPosts, ...posts].filter((post) => {
		if (seenBlogPostIds.has(post.id)) return false;
		seenBlogPostIds.add(post.id);
		return true;
	});

	const blogNode: Blog = {
		'@type': 'Blog',
		'@id': `${blogIndexUrl}#blog`,
		name: `${companyName} Blog`,
		description,
		url: blogIndexUrl,
		blogPost: postsForBlogNode.map((post) => ({
			'@type': 'BlogPosting',
			headline: post.title,
			url: absoluteAppUrl(origin, `/${getRootPathPublicBlogPost(post.slug)}`)
		}))
	};

	const graphNodes: Thing[] = [
		blogNode,
		blogPostItemListNode({
			canonicalUrl,
			origin,
			listName: 'Latest Blog',
			listDescription: description,
			posts,
			listFragmentId: BLOG_INDEX_LATEST_LIST_FRAGMENT,
			totalCount: latestTotalCount,
			listOffset: latestListOffset
		})
	];

	const featuredListId = `${canonicalUrl}#${BLOG_INDEX_FEATURED_LIST_FRAGMENT}`;
	if (featuredPosts.length > 0) {
		graphNodes.push(
			blogPostItemListNode({
				canonicalUrl,
				origin,
				listName: 'Featured Blog',
				listDescription: `Featured articles on ${companyName} Blog`,
				posts: featuredPosts,
				listFragmentId: BLOG_INDEX_FEATURED_LIST_FRAGMENT,
				totalCount: featuredPosts.length,
				listOffset: 0
			})
		);
	}

	const latestListId = `${canonicalUrl}#${BLOG_INDEX_LATEST_LIST_FRAGMENT}`;

	return createJsonLdGraph([
		collectionPageNode({
			canonicalUrl,
			origin,
			companyName,
			name,
			description,
			mainEntityId: latestListId,
			supplementaryPartIds: featuredPosts.length > 0 ? [featuredListId] : undefined
		}),
		...graphNodes
	]);
}

export type CreateBlogTopicsIndexSEOSchemaParams = {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	topics: BlogTopicOverviewPublicViewModel[];
};

/** JSON-LD for `/blog/topic` — topic directory `ItemList`. */
export function createBlogTopicsIndexSEOSchema(
	params: CreateBlogTopicsIndexSEOSchemaParams
): JsonLdGraphSchema {
	const { canonicalUrl, origin, companyName, name, description, topics } = params;

	const topicsList: ItemList = {
		'@type': 'ItemList',
		'@id': `${canonicalUrl}#topics-list`,
		name,
		description,
		url: canonicalUrl,
		numberOfItems: topics.length,
		itemListElement: topics.map((topic, index) => ({
			'@type': 'ListItem',
			position: index + 1,
			name: topic.name,
			description: topic.description?.trim() || undefined,
			url: absoluteAppUrl(origin, `/${getRootPathPublicBlog()}/topic/${topic.slug}`)
		}))
	};

	return createJsonLdGraph([
		collectionPageNode({
			canonicalUrl,
			origin,
			companyName,
			name,
			description,
			mainEntityId: `${canonicalUrl}#topics-list`
		}),
		topicsList
	]);
}

export type CreateBlogTopicSEOSchemaParams = {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	topic: BlogTopicOverviewPublicViewModel;
	posts: BlogPostPublicViewModel[];
	totalCount?: number;
	listOffset?: number;
};

/** JSON-LD for `/blog/topic/{slug}` — filtered post list + breadcrumbs. */
export function createBlogTopicSEOSchema(params: CreateBlogTopicSEOSchemaParams): JsonLdGraphSchema {
	const { canonicalUrl, origin, companyName, topic, posts, totalCount, listOffset } = params;
	const name = topic.name;
	const description = topic.description?.trim() || `Blog posts about ${topic.name}`;

	const postsList = blogPostItemListNode({
		canonicalUrl,
		origin,
		listName: `${topic.name} posts`,
		listDescription: description,
		posts,
		totalCount,
		listOffset
	});

	const breadcrumbList = createBlogChildPageBreadcrumbListSchema(topic.name, origin);

	return createJsonLdGraph([
		collectionPageNode({
			canonicalUrl,
			origin,
			companyName,
			name,
			description,
			mainEntityId: `${canonicalUrl}#posts-list`
		}),
		postsList,
		breadcrumbList
	]);
}

export type CreateBlogAuthorsIndexSEOSchemaParams = {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	name: string;
	description: string;
	authors: BlogAuthorPublicViewModel[];
};

function authorProfileUrl(origin: string, author: BlogAuthorPublicViewModel): string {
	const identifier = author.username?.trim() || author.id;
	return absoluteAppUrl(origin, `/${getRootPathPublicBlogAuthor(identifier)}`);
}

/** JSON-LD for `/blog/author` — author directory `ItemList`. */
export function createBlogAuthorsIndexSEOSchema(
	params: CreateBlogAuthorsIndexSEOSchemaParams
): JsonLdGraphSchema {
	const { canonicalUrl, origin, companyName, name, description, authors } = params;

	const authorsList: ItemList = {
		'@type': 'ItemList',
		'@id': `${canonicalUrl}#authors-list`,
		name,
		description,
		url: canonicalUrl,
		numberOfItems: authors.length,
		itemListElement: authors.map((author, index) => {
			const displayName = author.fullName?.trim() || author.username?.trim() || 'Anonymous';
			return {
				'@type': 'ListItem',
				position: index + 1,
				item: {
					'@type': 'Person',
					name: displayName,
					description: author.tagLine?.trim() || undefined,
					url: authorProfileUrl(origin, author),
					image: author.avatarUrl?.trim() || undefined
				}
			};
		})
	};

	return createJsonLdGraph([
		collectionPageNode({
			canonicalUrl,
			origin,
			companyName,
			name,
			description,
			mainEntityId: `${canonicalUrl}#authors-list`
		}),
		authorsList
	]);
}

export type CreateBlogAuthorSEOSchemaParams = {
	canonicalUrl: string;
	origin: string;
	companyName: string;
	author: BlogAuthorPublicViewModel;
	identifier: string;
	posts: BlogPostPublicViewModel[];
	totalCount?: number;
	listOffset?: number;
};

/** JSON-LD for `/blog/author/{identifier}` — `ProfilePage` + `Person` + post list. */
export function createBlogAuthorSEOSchema(params: CreateBlogAuthorSEOSchemaParams): JsonLdGraphSchema {
	const { canonicalUrl, origin, companyName, author, identifier, posts, totalCount, listOffset } =
		params;
	const displayName = author.fullName?.trim() || author.username?.trim() || 'Anonymous';
	const description = author.tagLine?.trim() || `Blog posts by ${displayName}`;
	const authorUrl = absoluteAppUrl(origin, `/${getRootPathPublicBlogAuthor(identifier)}`);
	const authorImage = author.avatarUrl?.trim() || undefined;
	const authorHandle = author.username?.trim() ? `@${author.username.trim()}` : undefined;

	const postsList = blogPostItemListNode({
		canonicalUrl,
		origin,
		listName: `Posts by ${displayName}`,
		listDescription: description,
		posts,
		totalCount,
		listOffset
	});

	const breadcrumbList = createBlogChildPageBreadcrumbListSchema(displayName, origin);

	return createJsonLdGraph([
		{
			'@type': 'ProfilePage',
			'@id': `${canonicalUrl}#webpage`,
			name: displayName,
			description,
			url: canonicalUrl,
			mainEntity: {
				'@id': `${canonicalUrl}#person`
			},
			isPartOf: {
				'@type': 'WebSite',
				name: companyName,
				url: origin
			}
		} satisfies ProfilePage,
		{
			'@type': 'Person',
			'@id': `${canonicalUrl}#person`,
			name: displayName,
			description,
			url: authorUrl,
			image: authorImage,
			alternateName: authorHandle,
			sameAs: author.website?.trim() ? [author.website.trim()] : undefined,
			mainEntityOfPage: {
				'@id': `${canonicalUrl}#webpage`
			}
		} satisfies Person,
		postsList,
		breadcrumbList
	]);
}

function createBlogPostFaqPageNode(params: {
	canonicalUrl: string;
	postTitle: string;
	items: BlogSeoFaqItem[];
}): FAQPage | Record<string, never> {
	const { canonicalUrl, postTitle, items } = params;
	if (items.length === 0) return {};

	return {
		'@type': 'FAQPage',
		'@id': `${canonicalUrl}#faq`,
		name: `${postTitle} FAQ`,
		url: canonicalUrl,
		mainEntity: items.map(
			(item) =>
				({
					'@type': 'Question',
					name: item.question,
					acceptedAnswer: {
						'@type': 'Answer',
						text: stripHtmlToPlainText(prepareBlogRichTextForDisplay(item.answer))
					}
				}) as Question
		)
	};
}

function createBlogPostHowToNode(params: {
	canonicalUrl: string;
	howToName: string;
	description: string;
	steps: BlogSeoHowtoStep[];
}): HowTo | Record<string, never> {
	const { canonicalUrl, howToName, description, steps } = params;
	if (steps.length === 0) return {};

	return createHowToSEOSchema({
		canonicalUrl,
		name: howToName,
		description,
		steps: steps.map((step) => ({
			name: step.name,
			text: stripHtmlToPlainText(prepareBlogRichTextForDisplay(step.text))
		}))
	});
}

function createBlogPostProductNode(params: {
	canonicalUrl: string;
	companyName: string;
	companySiteUrl: string;
	heroImageUrl: string;
	origin: string;
	product: BlogSeoProduct;
}): Product | Record<string, never> {
	const { canonicalUrl, companyName, companySiteUrl, heroImageUrl, origin, product } = params;
	if (!product.name?.trim() || !product.description?.trim()) return {};

	const brandName = product.brand?.trim() || companyName;
	const productUrl = product.url?.trim() || companySiteUrl;

	const offers = {
		'@type': 'Offer',
		price: '0',
		priceCurrency: 'USD',
		availability: 'https://schema.org/InStock',
		url: productUrl,
		hasMerchantReturnPolicy: createOpenQuokMerchantReturnPolicy({ origin })
	} satisfies Offer;

	const baseProduct = {
		'@type': 'Product',
		'@id': `${canonicalUrl}#product`,
		name: product.name.trim(),
		description: product.description.trim(),
		url: productUrl,
		brand: {
			'@type': 'Brand',
			name: brandName
		},
		offers,
		...(heroImageUrl ? { image: heroImageUrl } : {})
	} satisfies Product;

	return attachReviewsToProductNode(
		baseProduct,
		PUBLIC_OPENQUOK_TESTIMONIALS,
		canonicalUrl
	) satisfies Product;
}

function normalizeBlogImageStoragePath(path: string): string {
	return resolveBlogImageStorageKey(path) ?? path.replace(/^\/+/, '').trim();
}

function blogPostFeaturedImageId(canonicalUrl: string): string {
	return `${canonicalUrl}#featured-image`;
}

function blogPostInlineImageId(canonicalUrl: string, index: number): string {
	return `${canonicalUrl}#inline-image-${index + 1}`;
}

function blogPostCodeBlockId(canonicalUrl: string, index: number): string {
	return `${canonicalUrl}#code-block-${index + 1}`;
}

function blogPostingNodeId(canonicalUrl: string): string {
	return `${canonicalUrl}#blogposting`;
}

function jsonLdNodeRef(id: string): { '@id': string } {
	return { '@id': id };
}

function jsonLdNodeRefs(ids: string[]): { '@id': string } | { '@id': string }[] {
	return ids.length === 1 ? jsonLdNodeRef(ids[0]) : ids.map((id) => jsonLdNodeRef(id));
}

type BlogImageObjectContext = {
	canonicalUrl: string;
	blogPostingId: string;
	author: Person;
	publishedAt?: string | null;
};

function createBlogHeroImageObjectNode(params: {
	context: BlogImageObjectContext;
	postTitle: string;
	heroUrl: string;
	heroFilename: string;
}): ImageObject {
	const { context, postTitle, heroUrl, heroFilename } = params;
	const heroCaption = postTitle.trim();
	const publishedIso = context.publishedAt ? new Date(context.publishedAt).toISOString() : undefined;

	return {
		'@type': 'ImageObject',
		'@id': blogPostFeaturedImageId(context.canonicalUrl),
		url: heroUrl,
		contentUrl: heroUrl,
		name: `Featured image for blog post: ${postTitle}`,
		...(heroCaption ? { caption: heroCaption } : {}),
		width: '1200',
		height: '630',
		encodingFormat: guessImageMimeFromFilename(heroFilename),
		representativeOfPage: true,
		...(publishedIso ? { datePublished: publishedIso } : {}),
		author: context.author,
		isPartOf: jsonLdNodeRef(context.blogPostingId)
	} satisfies ImageObject;
}

function createBlogSoftwareSourceCodeNodes(params: {
	html: string;
	canonicalUrl: string;
	blogPostingId: string;
	author: Person;
}): SoftwareSourceCode[] {
	const { html, canonicalUrl, blogPostingId, author } = params;

	return parseBlogCodeBlocksFromHtml(html).map((block) => {
		const encodingFormat =
			block.programmingLanguageLabel != null
				? blogCodeEncodingFormat(block.highlightLanguage)
				: undefined;

		return {
			'@type': 'SoftwareSourceCode',
			'@id': blogPostCodeBlockId(canonicalUrl, block.index),
			name: block.name,
			url: blogPostCodeBlockId(canonicalUrl, block.index),
			text: block.text,
			codeSampleType: 'code snippet',
			...(block.programmingLanguageLabel
				? { programmingLanguage: block.programmingLanguageLabel }
				: {}),
			...(encodingFormat ? { encodingFormat } : {}),
			author,
			isPartOf: jsonLdNodeRef(blogPostingId)
		} satisfies SoftwareSourceCode;
	});
}

function createBlogPromptBlockquoteNodes(params: {
	html: string;
	canonicalUrl: string;
	blogPostingId: string;
	author: Person;
}): WebPageElement[] {
	const { html, canonicalUrl, blogPostingId, author } = params;

	return parseBlogPromptBlockquotesFromHtml(html).map((block) => {
		const nodeId = blogPostPromptNodeId(canonicalUrl, block.index);
		const cssSelector = `#${blogPostPromptAnchorId(block.index)}`;

		return {
			'@type': 'WebPageElement',
			'@id': nodeId,
			name: block.name,
			text: block.text,
			url: nodeId,
			encodingFormat: 'text/plain',
			learningResourceType: 'agent prompt',
			cssSelector,
			author,
			isPartOf: jsonLdNodeRef(blogPostingId)
		} satisfies WebPageElement;
	});
}

function createBlogTableNodes(params: {
	html: string;
	canonicalUrl: string;
	blogPostingId: string;
	author: Person;
}): Table[] {
	const { html, canonicalUrl, blogPostingId, author } = params;

	return parseBlogHtmlTablesFromHtml(html).map((table) => {
		const nodeId = blogPostTableNodeId(canonicalUrl, table.index);
		const cssSelector = `#${blogPostTableAnchorId(table.index)}`;

		return {
			'@type': 'Table',
			'@id': nodeId,
			name: table.name,
			url: nodeId,
			...(table.text ? { text: table.text } : {}),
			encodingFormat: 'text/html',
			cssSelector,
			author,
			isPartOf: jsonLdNodeRef(blogPostingId)
		} satisfies Table;
	});
}

function createBlogInlineImageObjectNodes(params: {
	html: string;
	postTitle: string;
	heroStoragePath?: string | null;
	context: BlogImageObjectContext;
}): ImageObject[] {
	const { html, postTitle, heroStoragePath, context } = params;
	const heroKey = heroStoragePath ? normalizeBlogImageStoragePath(heroStoragePath) : '';
	const publishedIso = context.publishedAt ? new Date(context.publishedAt).toISOString() : undefined;

	return extractBlogInlineImagesFromHtml(html).flatMap((img) => {
		const storagePath = normalizeBlogImageStoragePath(img.storagePath);
		if (!storagePath || (heroKey && storagePath === heroKey)) return [];

		const src = buildBlogInlineImageSrc(storagePath);
		const caption = img.alt.trim();

		const node = {
			'@type': 'ImageObject',
			'@id': blogPostInlineImageId(context.canonicalUrl, img.index),
			url: src,
			contentUrl: src,
			encodingFormat: guessImageMimeFromFilename(storagePath),
			...(caption ? { caption } : { name: `Illustration in ${postTitle}` }),
			...(publishedIso ? { datePublished: publishedIso } : {}),
			author: context.author,
			isPartOf: jsonLdNodeRef(context.blogPostingId)
		} satisfies ImageObject;

		return [node];
	});
}

export type CreateBlogPostSEOSchemaParams = {
	post: BlogPostBySlugPublicViewModel;
	comments?: BlogPostCommentViewModel[];
	/** Full canonical URL of this post page (matches `<link rel="canonical">`). */
	canonicalUrl: string;
	companyName: string;
	/** Primary site URL (e.g. company `URL` config); used for publisher / author fallbacks. */
	companySiteUrl?: string | null;
	/** Optional logo URL for `publisher.logo`. */
	companyLogoUrl?: string | null;
	/** Request URL from `load` (used to build blog index / topic URLs with correct origin + base path). */
	requestUrl: URL;
};

/**
 * JSON-LD for a public blog post: `BlogPosting` + `BreadcrumbList` in a single `@graph`.
 * Sidebar trial CTA (`WebPageElement` + `RegisterAction`), optional `SoftwareSourceCode`, `Table`, and agent-prompt `WebPageElement` (from blockquotes) link from `BlogPosting.hasPart`.
 */
export function createBlogPostSEOSchema(params: CreateBlogPostSEOSchemaParams): JsonLdGraphSchema {
	const { post, comments = [], canonicalUrl, companyName, companySiteUrl, companyLogoUrl, requestUrl } = params;

	const origin = requestUrl.origin;
	const blogIndexUrl = absoluteAppUrl(origin, `/${getRootPathPublicBlog()}`);

	const authorName = post.author?.fullName ?? post.author?.username ?? 'Anonymous';
	const topicName = post.topic?.name ?? 'Blog';
	const topicSlug = post.topic?.slug ?? null;
	const topicId = post.topic?.id ?? null;
	const siteFallback = companySiteUrl?.trim() || origin;

	const publishedAt = post.publishedAt ?? post.createdAt;
	const updatedAt = post.updatedAt ?? post.createdAt;
	const minutes = post.readingTimeMinutes ?? 0;

	const description =
		post.description?.trim() ??
		`Read ${post.title} by ${authorName}. ${minutes ? `${minutes} minute read.` : ''}`.trim();

	const heroUrl = post.heroImageFilename ? buildBlogInlineImageSrc(post.heroImageFilename) : '';

	const authorProfileUrl = post.author
		? absoluteAppUrl(origin, `/${getBlogAuthorProfilePath(post.author)}`)
		: siteFallback;

	const author: Person = {
		'@type': 'Person',
		name: authorName,
		url: authorProfileUrl,
		...(post.author?.website?.trim() ? { sameAs: [post.author.website.trim()] } : {}),
		...(post.author?.avatarUrl?.trim() ? { image: post.author.avatarUrl.trim() } : {}),
		...(post.author?.tagLine?.trim() ? { description: post.author.tagLine.trim() } : {})
	};

	const publisher: Record<string, unknown> = {
		'@type': 'Organization',
		name: companyName,
		url: siteFallback
	};
	if (companyLogoUrl?.trim()) {
		publisher.logo = {
			'@type': 'ImageObject',
			url: companyLogoUrl.trim()
		};
	}

	const blogPostingId = blogPostingNodeId(canonicalUrl);
	const imageContext: BlogImageObjectContext = {
		canonicalUrl,
		blogPostingId,
		author,
		publishedAt
	};

	const heroImageNode =
		heroUrl && post.heroImageFilename
			? createBlogHeroImageObjectNode({
					context: imageContext,
					postTitle: post.title,
					heroUrl,
					heroFilename: post.heroImageFilename
				})
			: undefined;

	const inlineImageNodes = createBlogInlineImageObjectNodes({
		html: post.content ?? '',
		postTitle: post.title,
		heroStoragePath: post.heroImageFilename,
		context: imageContext
	});

	const softwareSourceCodeNodes = createBlogSoftwareSourceCodeNodes({
		html: post.content ?? '',
		canonicalUrl,
		blogPostingId,
		author
	});

	const tableNodes = createBlogTableNodes({
		html: post.content ?? '',
		canonicalUrl,
		blogPostingId,
		author
	});

	const promptBlockquoteNodes = createBlogPromptBlockquoteNodes({
		html: post.content ?? '',
		canonicalUrl,
		blogPostingId,
		author
	});

	const interactionStatistic: Record<string, unknown>[] = [];
	if (post.likeCount != null && post.likeCount > 0) {
		interactionStatistic.push({
			'@type': 'InteractionCounter',
			interactionType: 'https://schema.org/LikeAction',
			userInteractionCount: post.likeCount
		});
	}

	const articleBodyPlain = post.content?.trim()
		? stripHtmlToPlainText(prepareBlogRichTextForDisplay(post.content))
		: '';
	const wordCount = articleBodyPlain
		? articleBodyPlain.split(/\s+/).filter(Boolean).length
		: undefined;

	const isGuideTopic = isBlogTopicEligibleForGuide(topicSlug, topicId);

	const blogPosting: Record<string, unknown> = {
		'@type': isGuideTopic ? ['BlogPosting', 'Guide'] : 'BlogPosting',
		'@id': blogPostingId,
		headline: post.title,
		description: description || undefined,
		articleSection: topicName,
		author,
		datePublished: publishedAt ? new Date(publishedAt).toISOString() : undefined,
		dateModified: updatedAt ? new Date(updatedAt).toISOString() : undefined,
		mainEntityOfPage: {
			'@type': 'WebPage',
			'@id': canonicalUrl
		},
		keywords: post.topic?.name || undefined,
		articleBody: articleBodyPlain || undefined,
		wordCount,
		publisher,
		isAccessibleForFree: true,
		inLanguage: 'en',
		genre: 'blog',
		timeRequired: `PT${minutes || 5}M`,
		isPartOf: {
			'@type': 'Blog',
			name: `${companyName} Blog`,
			url: blogIndexUrl
		}
	};

	if (isGuideTopic) {
		blogPosting.about = {
			'@type': 'SoftwareApplication',
			name: companyName
		};
	}

	if (heroImageNode) {
		blogPosting.image = jsonLdNodeRef(String(heroImageNode['@id']));
		if (inlineImageNodes.length > 0) {
			blogPosting.associatedMedia = jsonLdNodeRefs(
				inlineImageNodes.map((node) => String(node['@id']))
			);
		}
	} else if (inlineImageNodes.length > 0) {
		blogPosting.image = jsonLdNodeRefs(inlineImageNodes.map((node) => String(node['@id'])));
	}
	if (interactionStatistic.length) {
		blogPosting.interactionStatistic = interactionStatistic;
	}
	const sidebarCtaNode = createBlogPostSidebarCtaSchemaNode({
		canonicalUrl,
		blogPostingId,
		signUpAbsoluteUrl: blogPostSidebarCtaSignUpAbsoluteUrl(origin, base)
	});

	const faqItems = post.faqItems ?? [];
	const howtoSteps = post.howtoSteps ?? [];
	const product = post.product;

	const emitsProductSeo = blogPostHasProductSeoBlock({
		topicSlug,
		topicId,
		productName: product?.name,
		productDescription: product?.description
	});

	const structuredPartIds: string[] = [];
	if (faqItems.length > 0) {
		structuredPartIds.push(`${canonicalUrl}#faq`);
	}
	if (isBlogTopicEligibleForHowTo(topicSlug, topicId) && howtoSteps.length > 0) {
		structuredPartIds.push(`${canonicalUrl}#howto`);
	}
	if (emitsProductSeo && product?.name?.trim() && product?.description?.trim()) {
		structuredPartIds.push(`${canonicalUrl}#product`);
	}

	const hasPartIds = [
		String(sidebarCtaNode['@id']),
		...structuredPartIds,
		...softwareSourceCodeNodes.map((node) => String(node['@id'])),
		...tableNodes.map((node) => String(node['@id'])),
		...promptBlockquoteNodes.map((node) => String(node['@id']))
	];
	if (hasPartIds.length > 0) {
		blogPosting.hasPart = jsonLdNodeRefs(hasPartIds);
	}

	const commentNodes: Record<string, unknown>[] = [];
	for (const c of comments) {
		if (!c?.id || !c.content) continue;
		const commentId = String(c.id);
		const commentAnchor = `${canonicalUrl}#comment-${encodeURIComponent(commentId)}`;
		const authorNameForComment =
			c.author?.fullName?.trim() || (c.userId ? `User ${String(c.userId).slice(0, 8)}` : 'User');

		commentNodes.push({
			'@type': 'Comment',
			'@id': commentAnchor,
			url: commentAnchor,
			text: c.content,
			dateCreated: c.createdAt ? new Date(c.createdAt).toISOString() : undefined,
			dateModified: c.updatedAt ? new Date(c.updatedAt).toISOString() : undefined,
			author: {
				'@type': 'Person',
				name: authorNameForComment
			}
		});
	}
	if (commentNodes.length > 0) {
		blogPosting.comment = commentNodes.map((n) => ({ '@id': n['@id'] }));
	}

	const blogAudienceSchema = buildBlogPostAudienceSchema(post.audienceCard, canonicalUrl);
	if (blogAudienceSchema.audience.length > 0) {
		blogPosting.audience = blogAudienceSchema.audience;
	}

	const breadcrumbList = createBlogChildPageBreadcrumbListSchema(post.title, origin);

	const productTestimonialReviewNodes = emitsProductSeo
		? createPublicTestimonialsSEOSchema({ canonical: canonicalUrl })
		: [];

	const extraNodes = filterNonEmptyJsonLdNodes([
		blogAudienceSchema.itemList,
		faqItems.length > 0
			? createBlogPostFaqPageNode({
					canonicalUrl,
					postTitle: post.title,
					items: faqItems
				})
			: {},
		isBlogTopicEligibleForHowTo(topicSlug, topicId) && howtoSteps.length > 0
			? createBlogPostHowToNode({
					canonicalUrl,
					howToName: post.howtoName?.trim() || post.title.trim(),
					description,
					steps: howtoSteps
				})
			: {},
		emitsProductSeo && product
			? createBlogPostProductNode({
					canonicalUrl,
					companyName,
					companySiteUrl: siteFallback,
					heroImageUrl: heroUrl,
					origin,
					product
				})
			: {}
	]);

	const imageGraphNodes = filterNonEmptyJsonLdNodes([
		heroImageNode ?? {},
		...inlineImageNodes
	]);

	return createJsonLdGraph([
		blogPosting,
		breadcrumbList,
		sidebarCtaNode,
		...imageGraphNodes,
		...softwareSourceCodeNodes,
		...tableNodes,
		...promptBlockquoteNodes,
		...commentNodes,
		...extraNodes,
		...productTestimonialReviewNodes
	] as Thing[]);
}
