import { PUBLIC_API_FORMAT_EXAMPLES_BY_PLATFORM } from '$lib/content/constants/channels/api/_shared/formatExamples';
import { buildPublicApiPlatformPage, SHARED_PUBLIC_API_SEO_KEYWORDS } from '$lib/content/constants/channels/api/_shared/shared';
import type { PublicApiPlatformPageViewModel } from '$lib/content/constants/channels/api/_shared/types';

const SLUG = 'reddit' as const;

const KEYWORDS = [
	...SHARED_PUBLIC_API_SEO_KEYWORDS,
	'Reddit posting API',
	'Reddit scheduling API',
	'schedule Reddit posts API',
	'Reddit markdown API'
];

export const redditPublicApiPostingPlatform: PublicApiPlatformPageViewModel =
	buildPublicApiPlatformPage({
		slug: SLUG,
		capability: 'posting',
		formatExamples: PUBLIC_API_FORMAT_EXAMPLES_BY_PLATFORM[SLUG].posting,
		heroDescription:
			'Post to Reddit through POST /public/posts — queue markdown, media, and optional subreddit or title after. You still confirm or submit on reddit.com, not from the API.',
		metaTitle: 'Reddit Posting API',
		metaDescription:
			'Post to Reddit with OpenQuok POST /public/posts. Markdown, optional subreddit and title, and media — finish the submit on reddit.com when due.',
		faqDescription:
			'Connect a manual Reddit channel, create posts with POST /public/posts, and use the extension at due time if you want — no server-side Reddit publish.',
		keywords: KEYWORDS
	});
