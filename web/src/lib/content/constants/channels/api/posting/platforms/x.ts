import { PUBLIC_API_FORMAT_EXAMPLES_BY_PLATFORM } from '$lib/content/constants/channels/api/_shared/formatExamples';
import { buildPublicApiPlatformPage, SHARED_PUBLIC_API_SEO_KEYWORDS } from '$lib/content/constants/channels/api/_shared/shared';
import type { PublicApiPlatformPageViewModel } from '$lib/content/constants/channels/api/_shared/types';

const SLUG = 'x' as const;

const KEYWORDS = [
	...SHARED_PUBLIC_API_SEO_KEYWORDS,
	'X posting API',
	'Twitter posting API',
	'X scheduling API',
	'schedule tweets API'
];

export const xPublicApiPostingPlatform: PublicApiPlatformPageViewModel = buildPublicApiPlatformPage({
	slug: SLUG,
	capability: 'posting',
	formatExamples: PUBLIC_API_FORMAT_EXAMPLES_BY_PLATFORM[SLUG].posting,
	heroPlatformLabel: 'Twitter / X',
	heroDescription:
		'Publish to Twitter/X through one simple API. Post tweets, publish as long-form X articles with an HTML body, thread replies, and media with reply audience and cross-account repost settings.',
	metaTitle: 'X Posting API',
	metaDescription:
		'Post to X with OpenQuok POST /public/posts. Tweets, publish-as-article HTML payloads, thread replies, media, and cross-account reposts from one JSON body.',
	keywords: [...KEYWORDS, 'X article API', 'post X articles API']
});
