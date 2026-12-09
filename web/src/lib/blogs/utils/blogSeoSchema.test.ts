import { describe, expect, it } from 'vitest';

import type { BlogPostBySlugPublicViewModel } from '$lib/blogs/GetBlog.presenter.svelte';
import {
	BLOG_SEO_TOPIC_ID_GUIDE,
	BLOG_SEO_TOPIC_IDS_PRODUCT,
	BLOG_SEO_TOPIC_SLUG_GUIDE,
	isBlogTopicEligibleForGuide,
	isBlogTopicEligibleForHowTo,
	isBlogTopicEligibleForProduct
} from '$lib/blogs/constants/blogSeoSchemaTopics';
import { buildBlogInlineImageSrc } from '$lib/blogs/utils/blogImages';
import type { BlogPostPublicViewModel } from '$lib/blogs/GetBlog.presenter.svelte';
import { createBlogIndexSEOSchema, createBlogPostSEOSchema } from '$lib/blogs/utils/blogSeoSchema';

function productPost(overrides?: Partial<BlogPostBySlugPublicViewModel>): BlogPostBySlugPublicViewModel {
	return {
		id: '11111111-1111-4111-8111-111111111111',
		title: 'Platforms are adding AI labels',
		slug: 'platforms-are-adding-ai-labels',
		description: 'Rewrite a social draft so it reads less machine-written.',
		heroImageFilename: null,
		readingTimeMinutes: 4,
		createdAt: '2026-08-19T00:00:00.000Z',
		publishedAt: '2026-08-19T00:00:00.000Z',
		updatedAt: '2026-08-19T00:00:00.000Z',
		content: '<p>Body</p>',
		isSponsored: false,
		isFeatured: false,
		topic: {
			id: BLOG_SEO_TOPIC_IDS_PRODUCT[0],
			name: 'Product updates',
			slug: 'product-updates'
		},
		author: {
			id: '22222222-2222-4222-8222-222222222222',
			fullName: 'OpenQuok',
			username: 'openquok',
			avatarUrl: null,
			website: null,
			tagLine: null
		},
		likeCount: null,
		faqItems: null,
		howtoName: null,
		howtoSteps: null,
		product: {
			name: 'OpenQuok Humanizer',
			description:
				'A free browser composer that rewrites a social draft so it reads less machine-written.',
			brand: 'OpenQuok',
			url: 'https://www.openquok.com/tools/humanizer'
		},
		audienceCard: null,
		...overrides
	};
}

function isBlogPostingType(type: unknown): boolean {
	if (type === 'BlogPosting') return true;
	return Array.isArray(type) && type.includes('BlogPosting');
}

function findBlogPosting(schema: ReturnType<typeof createBlogPostSEOSchema>): Record<string, unknown> | undefined {
	return schema['@graph'].find(
		(node) =>
			typeof node === 'object' && node !== null && '@type' in node && isBlogPostingType(node['@type'])
	) as Record<string, unknown> | undefined;
}

function findImageObjects(schema: ReturnType<typeof createBlogPostSEOSchema>) {
	return schema['@graph'].filter(
		(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'ImageObject'
	);
}

function graphNodeTypes(schema: ReturnType<typeof createBlogPostSEOSchema>): unknown[] {
	return schema['@graph'].map((node) =>
		typeof node === 'object' && node !== null && '@type' in node ? node['@type'] : undefined
	);
}

const POST_CANONICAL_URL = 'https://www.openquok.com/blog/platforms-are-adding-ai-labels';
const BLOG_SIDEBAR_CTA_PART = { '@id': `${POST_CANONICAL_URL}#blog-sidebar-cta` };
const BLOG_PRODUCT_PART = { '@id': `${POST_CANONICAL_URL}#product` };

function createPostSchema(overrides?: Partial<BlogPostBySlugPublicViewModel>) {
	return createBlogPostSEOSchema({
		post: productPost(overrides),
		canonicalUrl: POST_CANONICAL_URL,
		companyName: 'OpenQuok',
		companySiteUrl: 'https://www.openquok.com',
		requestUrl: new URL(POST_CANONICAL_URL)
	});
}

describe('createBlogPostSEOSchema hero image', () => {
	it('emits a featured ImageObject in the graph with caption matching post title', () => {
		const schema = createPostSchema({
			heroImageFilename: 'blog_images/hero.webp'
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.image).toEqual({
			'@id': `${POST_CANONICAL_URL}#featured-image`
		});

		const heroImage = findImageObjects(schema).find(
			(node) => node['@id'] === `${POST_CANONICAL_URL}#featured-image`
		);
		expect(heroImage).toMatchObject({
			'@type': 'ImageObject',
			name: 'Featured image for blog post: Platforms are adding AI labels',
			caption: 'Platforms are adding AI labels',
			representativeOfPage: true,
			width: '1200',
			height: '630',
			encodingFormat: 'image/webp',
			author: {
				'@type': 'Person',
				name: 'OpenQuok'
			},
			isPartOf: {
				'@id': `${POST_CANONICAL_URL}#blogposting`
			}
		});
	});
});

describe('createBlogPostSEOSchema inline images', () => {
	it('references hero in BlogPosting.image and inline ImageObjects in associatedMedia', () => {
		const storagePath = 'user-1/setup.png';
		const schema = createPostSchema({
			heroImageFilename: 'blog_images/hero.webp',
			content: `<p><img data-storage-path="${storagePath}" alt="Token setup screenshot" /></p>`
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.image).toEqual({
			'@id': `${POST_CANONICAL_URL}#featured-image`
		});
		expect(blogPosting?.associatedMedia).toEqual({
			'@id': `${POST_CANONICAL_URL}#inline-image-1`
		});

		const imageObjects = findImageObjects(schema);
		expect(imageObjects).toHaveLength(2);
		expect(imageObjects[1]).toMatchObject({
			'@type': 'ImageObject',
			'@id': `${POST_CANONICAL_URL}#inline-image-1`,
			caption: 'Token setup screenshot',
			contentUrl: buildBlogInlineImageSrc(storagePath),
			url: buildBlogInlineImageSrc(storagePath),
			encodingFormat: 'image/png',
			author: {
				'@type': 'Person',
				name: 'OpenQuok'
			}
		});
		expect(imageObjects[1]).not.toHaveProperty('name');
		expect(graphNodeTypes(schema).filter((type) => type === 'ImageObject')).toHaveLength(2);
	});

	it('omits BlogPosting.image when there is no hero and no blog inline images', () => {
		const schema = createPostSchema({
			heroImageFilename: null,
			content: '<p>Body</p><img src="https://cdn.example.com/photo.png" alt="External" />'
		});

		expect(findBlogPosting(schema)).not.toHaveProperty('image');
		expect(findBlogPosting(schema)).not.toHaveProperty('associatedMedia');
		expect(findImageObjects(schema)).toHaveLength(0);
	});

	it('skips inline images that duplicate the hero storage path', () => {
		const schema = createPostSchema({
			heroImageFilename: 'blog_images/hero.webp',
			content: [
				'<img data-storage-path="blog_images/hero.webp" alt="Same as hero" />',
				'<img data-storage-path="user-1/chart.png" alt="Chart of results" />'
			].join('')
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.image).toEqual({
			'@id': `${POST_CANONICAL_URL}#featured-image`
		});
		expect(blogPosting?.associatedMedia).toEqual({
			'@id': `${POST_CANONICAL_URL}#inline-image-2`
		});

		const imageObjects = findImageObjects(schema);
		expect(imageObjects).toHaveLength(2);
		expect(imageObjects[1]).toMatchObject({
			'@type': 'ImageObject',
			'@id': `${POST_CANONICAL_URL}#inline-image-2`,
			caption: 'Chart of results',
			contentUrl: buildBlogInlineImageSrc('user-1/chart.png')
		});
	});

	it('keeps a single hero ImageObject when the body only repeats the hero path', () => {
		const schema = createPostSchema({
			heroImageFilename: 'blog_images/hero.webp',
			content: '<img data-storage-path="blog_images/hero.webp" alt="Same as hero" />'
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.image).toEqual({
			'@id': `${POST_CANONICAL_URL}#featured-image`
		});
		expect(blogPosting).not.toHaveProperty('associatedMedia');

		const heroImage = findImageObjects(schema)[0];
		expect(heroImage).toMatchObject({
			'@type': 'ImageObject',
			name: 'Featured image for blog post: Platforms are adding AI labels',
			caption: 'Platforms are adding AI labels'
		});
	});

	it('uses BlogPosting.image refs for inline-only posts without a hero', () => {
		const storagePath = 'user-1/diagram.webp';
		const schema = createPostSchema({
			heroImageFilename: null,
			content: `<img data-storage-path="${storagePath}" alt="" />`
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.image).toEqual({
			'@id': `${POST_CANONICAL_URL}#inline-image-1`
		});
		expect(blogPosting).not.toHaveProperty('associatedMedia');

		const inlineImage = findImageObjects(schema)[0];
		expect(inlineImage).toMatchObject({
			'@type': 'ImageObject',
			'@id': `${POST_CANONICAL_URL}#inline-image-1`,
			name: 'Illustration in Platforms are adding AI labels',
			contentUrl: buildBlogInlineImageSrc(storagePath)
		});
		expect(inlineImage).not.toHaveProperty('caption');
	});

	it('uses a name fallback when an inline image has empty alt', () => {
		const storagePath = 'user-1/diagram.webp';
		const schema = createPostSchema({
			heroImageFilename: 'blog_images/hero.webp',
			content: `<img data-storage-path="${storagePath}" alt="" />`
		});

		const inlineImage = findImageObjects(schema).find(
			(node) => node['@id'] === `${POST_CANONICAL_URL}#inline-image-1`
		);
		expect(inlineImage).toMatchObject({
			name: 'Illustration in Platforms are adding AI labels',
			contentUrl: buildBlogInlineImageSrc(storagePath)
		});
		expect(inlineImage).not.toHaveProperty('caption');
	});
});

describe('createBlogPostSEOSchema guide topic', () => {
	it('emits BlogPosting plus Guide @type and about for Feature Walkthroughs', () => {
		const schema = createPostSchema({
			topic: {
				id: BLOG_SEO_TOPIC_ID_GUIDE,
				name: 'Feature Walkthroughs by Use Case',
				slug: BLOG_SEO_TOPIC_SLUG_GUIDE
			},
			product: null
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.['@type']).toEqual(['BlogPosting', 'Guide']);
		expect(blogPosting?.about).toEqual({
			'@type': 'SoftwareApplication',
			name: 'OpenQuok'
		});
	});

	it('keeps a string BlogPosting @type for product and how-to topics', () => {
		const productSchema = createPostSchema();
		expect(findBlogPosting(productSchema)?.['@type']).toBe('BlogPosting');
		expect(findBlogPosting(productSchema)).not.toHaveProperty('about');

		const howToSchema = createPostSchema({
			topic: {
				id: 'd5f7a000-0000-4000-a000-000000000202',
				name: 'How-to Tutorials',
				slug: 'howto-tutorials'
			},
			howtoSteps: [{ name: 'Step one', text: 'Do the thing.' }],
			product: null
		});
		expect(findBlogPosting(howToSchema)?.['@type']).toBe('BlogPosting');
		expect(findBlogPosting(howToSchema)).not.toHaveProperty('about');
	});
});

describe('isBlogTopicEligibleForGuide', () => {
	it('matches by seeded topic id or slug', () => {
		expect(isBlogTopicEligibleForGuide(BLOG_SEO_TOPIC_SLUG_GUIDE, null)).toBe(true);
		expect(isBlogTopicEligibleForGuide(null, BLOG_SEO_TOPIC_ID_GUIDE)).toBe(true);
		expect(isBlogTopicEligibleForGuide('product-updates', BLOG_SEO_TOPIC_IDS_PRODUCT[0])).toBe(false);
	});
});

describe('isBlogTopicEligibleForHowTo and Product', () => {
	it('allows structured SEO fields on any topic with id or slug', () => {
		const educationalGuidesId = 'd5f7a000-0000-4000-a000-000000000201';
		expect(isBlogTopicEligibleForHowTo('educationalguides', educationalGuidesId)).toBe(true);
		expect(isBlogTopicEligibleForProduct('educationalguides', educationalGuidesId)).toBe(true);
		expect(isBlogTopicEligibleForHowTo(null, null)).toBe(false);
		expect(isBlogTopicEligibleForProduct(null, null)).toBe(false);
	});
});

describe('createBlogPostSEOSchema HowTo title', () => {
	it('uses howtoName when set, otherwise post title', () => {
		const withCustom = createPostSchema({
			title: 'Long blog headline for SEO',
			howtoName: 'Humanize a social draft in the browser',
			howtoSteps: [{ name: 'Paste draft', text: 'Open Humanizer and paste your caption.' }]
		});
		const howToCustom = withCustom['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'HowTo'
		) as Record<string, unknown> | undefined;
		expect(howToCustom?.name).toBe('Humanize a social draft in the browser');

		const withDefault = createPostSchema({
			title: 'Long blog headline for SEO',
			howtoSteps: [{ name: 'Paste draft', text: 'Open Humanizer and paste your caption.' }]
		});
		const howToDefault = withDefault['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'HowTo'
		) as Record<string, unknown> | undefined;
		expect(howToDefault?.name).toBe('Long blog headline for SEO');
	});
});

describe('createBlogPostSEOSchema author Person', () => {
	it('uses the public author profile URL when fullName is present', () => {
		const schema = createPostSchema({
			author: {
				id: '33333333-3333-4333-8333-333333333333',
				fullName: 'Rati Montreewat',
				username: null,
				avatarUrl: null,
				website: null,
				tagLine: null
			}
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.author).toMatchObject({
			'@type': 'Person',
			name: 'Rati Montreewat',
			url: 'https://www.openquok.com/blog/author/rati-montreewat'
		});
	});

	it('keeps author website in sameAs instead of Person.url', () => {
		const schema = createPostSchema({
			author: {
				id: '33333333-3333-4333-8333-333333333333',
				fullName: 'Rati Montreewat',
				username: null,
				avatarUrl: null,
				website: 'https://example.com',
				tagLine: null
			}
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.author).toMatchObject({
			url: 'https://www.openquok.com/blog/author/rati-montreewat',
			sameAs: ['https://example.com']
		});
	});
});

describe('createBlogPostSEOSchema code blocks', () => {
	it('emits SoftwareSourceCode nodes linked from BlogPosting.hasPart', () => {
		const schema = createPostSchema({
			content: `<h2>TypeScript sketch</h2>
<p>Intro</p>
<pre><code class="language-typescript" data-language="typescript">const decision = await jev.systemOne({
  state: { proposal: { caption: globalCaption } },
});</code></pre>`
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.hasPart).toEqual([
			BLOG_SIDEBAR_CTA_PART,
			BLOG_PRODUCT_PART,
			{ '@id': `${POST_CANONICAL_URL}#code-block-1` }
		]);

		const codeNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'SoftwareSourceCode'
		) as Record<string, unknown> | undefined;

		expect(codeNode).toMatchObject({
			'@type': 'SoftwareSourceCode',
			'@id': `${POST_CANONICAL_URL}#code-block-1`,
			name: 'TypeScript sketch',
			programmingLanguage: 'TypeScript',
			codeSampleType: 'code snippet',
			encodingFormat: 'text/typescript',
			text: `const decision = await jev.systemOne({
  state: { proposal: { caption: globalCaption } },
});`,
			isPartOf: {
				'@id': `${POST_CANONICAL_URL}#blogposting`
			}
		});
	});

	it('omits SoftwareSourceCode when the post has no code blocks', () => {
		const schema = createPostSchema({ content: '<p>No code here.</p>' });
		expect(findBlogPosting(schema)?.hasPart).toEqual([BLOG_SIDEBAR_CTA_PART, BLOG_PRODUCT_PART]);
		expect(graphNodeTypes(schema)).not.toContain('SoftwareSourceCode');
	});

	it('omits programmingLanguage when the code block has no saved language', () => {
		const schema = createPostSchema({
			content: '<h2>Example</h2><pre><code>print("hi")</code></pre>'
		});

		const codeNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'SoftwareSourceCode'
		) as Record<string, unknown> | undefined;

		expect(codeNode).toBeDefined();
		expect(codeNode).not.toHaveProperty('programmingLanguage');
		expect(codeNode).not.toHaveProperty('encodingFormat');
	});

	it('uses Python in schema when language-python is saved', () => {
		const schema = createPostSchema({
			content:
				'<h2>Python sample</h2><pre><code class="language-python" data-language="python">print("hi")</code></pre>'
		});

		const codeNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'SoftwareSourceCode'
		) as Record<string, unknown> | undefined;

		expect(codeNode).toMatchObject({
			programmingLanguage: 'Python',
			encodingFormat: 'text/x-python'
		});
	});
});

describe('createBlogPostSEOSchema blockquote prompts', () => {
	it('emits WebPageElement nodes linked from BlogPosting.hasPart', () => {
		const schema = createPostSchema({
			content: `<h2>Verify in a new chat</h2>
<blockquote><p>List my connected social media accounts.</p></blockquote>`
		});

		const blogPosting = findBlogPosting(schema);
		expect(blogPosting?.hasPart).toEqual([
			BLOG_SIDEBAR_CTA_PART,
			BLOG_PRODUCT_PART,
			{ '@id': `${POST_CANONICAL_URL}#blog-prompt-1` }
		]);

		const promptNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' &&
				node !== null &&
				'@type' in node &&
				node['@type'] === 'WebPageElement' &&
				node['@id'] === `${POST_CANONICAL_URL}#blog-prompt-1`
		) as Record<string, unknown> | undefined;

		expect(promptNode).toMatchObject({
			'@type': 'WebPageElement',
			'@id': `${POST_CANONICAL_URL}#blog-prompt-1`,
			name: 'Verify in a new chat',
			text: 'List my connected social media accounts.',
			encodingFormat: 'text/plain',
			learningResourceType: 'agent prompt',
			cssSelector: '#blog-prompt-1',
			isPartOf: {
				'@id': `${POST_CANONICAL_URL}#blogposting`
			}
		});
	});

	it('omits prompt WebPageElement when the post has no blockquotes', () => {
		const schema = createPostSchema({ content: '<p>No prompts.</p>' });
		const promptNodes = schema['@graph'].filter(
			(node) =>
				typeof node === 'object' &&
				node !== null &&
				'@type' in node &&
				node['@type'] === 'WebPageElement' &&
				String(node['@id'] ?? '').includes('blog-prompt-')
		);
		expect(promptNodes).toHaveLength(0);
	});
});

describe('createBlogPostSEOSchema tables', () => {
	const tableHtml = `<h2>Decision table: Claude vs OpenAI for OpenQuok</h2>
<table><thead><tr><th>Your priority</th><th>Lean toward</th></tr></thead><tbody><tr><td>Swap models</td><td><a href="/agents/codex">Codex</a></td></tr></tbody></table>`;

	it('emits Table nodes linked from BlogPosting.hasPart', () => {
		const schema = createPostSchema({ content: tableHtml });
		const blogPosting = findBlogPosting(schema);

		expect(blogPosting?.hasPart).toEqual([
			BLOG_SIDEBAR_CTA_PART,
			BLOG_PRODUCT_PART,
			{ '@id': `${POST_CANONICAL_URL}#blog-table-1` }
		]);

		const tableNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'Table'
		) as Record<string, unknown> | undefined;

		expect(tableNode).toMatchObject({
			'@type': 'Table',
			'@id': `${POST_CANONICAL_URL}#blog-table-1`,
			name: 'Decision table: Claude vs OpenAI for OpenQuok',
			encodingFormat: 'text/html',
			cssSelector: '#blog-table-1',
			text: 'Your priority | Lean toward\nSwap models | Codex',
			isPartOf: {
				'@id': `${POST_CANONICAL_URL}#blogposting`
			}
		});
	});

	it('omits Table when the post has no HTML tables', () => {
		const schema = createPostSchema({ content: '<p>No grid here.</p>' });
		expect(graphNodeTypes(schema)).not.toContain('Table');
	});

	it('merges code and table fragments on hasPart', () => {
		const schema = createPostSchema({
			content: `<h2>TypeScript sketch</h2>
<pre><code class="language-typescript" data-language="typescript">const x = 1;</code></pre>
${tableHtml}`
		});

		expect(findBlogPosting(schema)?.hasPart).toEqual([
			BLOG_SIDEBAR_CTA_PART,
			BLOG_PRODUCT_PART,
			{ '@id': `${POST_CANONICAL_URL}#code-block-1` },
			{ '@id': `${POST_CANONICAL_URL}#blog-table-1` }
		]);
	});
});

describe('createBlogPostSEOSchema sidebar trial CTA', () => {
	it('emits WebPageElement with RegisterAction linked from BlogPosting.hasPart', () => {
		const schema = createPostSchema({ content: '<p>Body</p>' });
		const blogPosting = findBlogPosting(schema);

		expect(blogPosting?.hasPart).toEqual([BLOG_SIDEBAR_CTA_PART, BLOG_PRODUCT_PART]);

		const ctaNode = schema['@graph'].find(
			(node) =>
				typeof node === 'object' &&
				node !== null &&
				'@type' in node &&
				node['@type'] === 'WebPageElement' &&
				node['@id'] === `${POST_CANONICAL_URL}#blog-sidebar-cta`
		) as Record<string, unknown> | undefined;

		expect(ctaNode).toMatchObject({
			'@type': 'WebPageElement',
			name: 'Schedule every channel in one place?',
			cssSelector: '#blog-sidebar-cta',
			isPartOf: { '@id': `${POST_CANONICAL_URL}#blogposting` },
			potentialAction: {
				'@type': 'RegisterAction',
				name: 'Start free trial',
				target: {
					'@type': 'EntryPoint',
					urlTemplate: 'https://www.openquok.com/sign-up'
				}
			}
		});
		expect(String(ctaNode?.text)).toContain('You run social media with your AI agent.');
	});
});

describe('createBlogPostSEOSchema audience card', () => {
	it('adds Audience on BlogPosting and ItemList at #audience', () => {
		const canonical =
			'https://www.openquok.com/blog/how-to-choose-self-host-social-scheduler-stack-openquok-vs-postiz-architecture';
		const schema = createBlogPostSEOSchema({
			post: productPost({
				audienceCard: {
					preset: 'developer',
					title: 'Developers',
					description: 'You self-host apps and compare scheduler stacks.',
					audience_type: null
				}
			}),
			canonicalUrl: canonical,
			companyName: 'OpenQuok',
			companySiteUrl: 'https://www.openquok.com',
			requestUrl: new URL(canonical)
		});

		const posting = findBlogPosting(schema);
		expect(posting?.audience).toEqual([
			expect.objectContaining({
				'@type': 'PeopleAudience',
				name: 'Developers',
				audienceType: 'Developers',
				description: 'You self-host apps and compare scheduler stacks.'
			})
		]);

		const itemList = schema['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'ItemList'
		) as Record<string, unknown> | undefined;
		expect(itemList?.['@id']).toBe(`${canonical}#audience`);
		expect(itemList?.numberOfItems).toBe(1);
	});
});

describe('createBlogPostSEOSchema product node', () => {
	it('includes a free Offer so Google Product snippets validate', () => {
		const schema = createBlogPostSEOSchema({
			post: productPost(),
			canonicalUrl:
				'https://www.openquok.com/blog/platforms-are-adding-ai-labels-detectors-and-bans-your-draft-can-still-sound-like-a-machine',
			companyName: 'OpenQuok',
			companySiteUrl: 'https://www.openquok.com',
			requestUrl: new URL(
				'https://www.openquok.com/blog/platforms-are-adding-ai-labels-detectors-and-bans-your-draft-can-still-sound-like-a-machine'
			)
		});

		const productNode = schema['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'Product'
		) as Record<string, unknown> | undefined;

		const canonical =
			'https://www.openquok.com/blog/platforms-are-adding-ai-labels-detectors-and-bans-your-draft-can-still-sound-like-a-machine';

		expect(productNode).toMatchObject({
			'@type': 'Product',
			name: 'OpenQuok Humanizer',
			url: 'https://www.openquok.com/tools/humanizer',
			offers: {
				'@type': 'Offer',
				price: '0',
				priceCurrency: 'USD',
				availability: 'https://schema.org/InStock',
				url: 'https://www.openquok.com/tools/humanizer',
				hasMerchantReturnPolicy: {
					'@type': 'MerchantReturnPolicy',
					merchantReturnLink: 'https://www.openquok.com/docs/billing/refunds-and-support'
				}
			},
			aggregateRating: {
				'@type': 'AggregateRating',
				ratingValue: 5,
				reviewCount: 3,
				bestRating: 5,
				worstRating: 1
			},
			review: [
				{ '@id': `${canonical}#review-pichaya-puttekulangkura` },
				{ '@id': `${canonical}#review-nadthapon-sukeewadthana` },
				{ '@id': `${canonical}#review-tea-tonight-app` }
			]
		});

		const reviewNodes = schema['@graph'].filter(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'Review'
		);
		expect(reviewNodes).toHaveLength(3);
	});
});

describe('createBlogIndexSEOSchema', () => {
	const canonical = 'https://www.openquok.com/blog';
	const origin = 'https://www.openquok.com';

	function listPost(id: string, title: string): BlogPostPublicViewModel {
		return {
			id,
			title,
			slug: `slug-${id}`,
			description: 'Desc',
			heroImageFilename: null,
			readingTimeMinutes: 5,
			createdAt: '2026-08-19T00:00:00.000Z',
			isSponsored: false,
			isFeatured: false
		};
	}

	it('emits featured and latest ItemLists with correct totals and positions', () => {
		const schema = createBlogIndexSEOSchema({
			canonicalUrl: canonical,
			origin,
			companyName: 'OpenQuok',
			name: 'Blog',
			description: 'All posts',
			featuredPosts: [listPost('f1', 'Featured one')],
			posts: [listPost('l1', 'Latest one'), listPost('l2', 'Latest two')],
			latestTotalCount: 42,
			latestListOffset: 12
		});

		const featuredList = schema['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@id' in node && node['@id'] === `${canonical}#featured-posts-list`
		) as Record<string, unknown> | undefined;
		const latestList = schema['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@id' in node && node['@id'] === `${canonical}#latest-posts-list`
		) as Record<string, unknown> | undefined;

		expect(featuredList?.numberOfItems).toBe(1);
		expect(latestList?.numberOfItems).toBe(42);
		expect(latestList?.itemListElement).toEqual([
			expect.objectContaining({ position: 13 }),
			expect.objectContaining({ position: 14 })
		]);

		const webpage = schema['@graph'].find(
			(node) => typeof node === 'object' && node !== null && '@type' in node && node['@type'] === 'CollectionPage'
		) as Record<string, unknown> | undefined;
		expect(webpage?.mainEntity).toEqual({ '@id': `${canonical}#latest-posts-list` });
		expect(webpage?.hasPart).toEqual([{ '@id': `${canonical}#featured-posts-list` }]);
	});
});

describe('createBlogPostSEOSchema articleBody', () => {
	it('strips HTML from articleBody and links FAQ in hasPart', () => {
		const canonical = 'https://www.openquok.com/blog/sample-post';
		const schema = createBlogPostSEOSchema({
			post: productPost({
				content: '<p>Hello <strong>world</strong></p>',
				faqItems: [{ question: 'Q1', answer: '<p>Answer</p>' }]
			}),
			canonicalUrl: canonical,
			companyName: 'OpenQuok',
			companySiteUrl: 'https://www.openquok.com',
			requestUrl: new URL(canonical)
		});

		const posting = findBlogPosting(schema);
		expect(posting?.articleBody).toBe('Hello world');
		const hasPart = posting?.hasPart;
		const ids = Array.isArray(hasPart)
			? hasPart.map((ref) => (typeof ref === 'object' && ref && '@id' in ref ? ref['@id'] : null))
			: hasPart && typeof hasPart === 'object' && '@id' in hasPart
				? [hasPart['@id']]
				: [];
		expect(ids).toContain(`${canonical}#faq`);
	});
});
