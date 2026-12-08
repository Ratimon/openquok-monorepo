import type { IconName } from '$data/icons';

import {
	listAvailablePublicChannels,
	listPublicChannelsForHub,
	type PublicChannelLandingPageViewModel
} from '$lib/content/constants/channels';
import { getRootPathPublicSkillBuilderChannel } from '$lib/area-public/constants/getRootPathPublicTools';
import type { SkillBuilderChannelHubLinkViewModel } from '$lib/skill-builder/skillBuilder.types';
import { route } from '$lib/utils/path';
import { skillBuilderToolContentOverridesBySlug } from '$lib/content/constants/channels/tool-surfaces';
import type {
	ChannelToolContentOverride,
	ChannelToolContentOverridesBySlug
} from '$lib/content/constants/channels/tools/shared/channelToolContentOverride.types';
import {
	getChannelToolContentOverride,
	mergeChannelToolContentOverride
} from '$lib/content/constants/channels/tools/shared/mergeChannelToolContentOverride';
import {
	buildSkillBuilderChannelHeroTitle,
	buildSkillBuilderChannelMetaTitle,
	buildSkillBuilderGenericHeroTitle,
	buildSkillBuilderGenericMetaDescription,
	buildSkillBuilderGenericMetaTitle
} from '$lib/content/utils/buildProgrammaticSeoTitles';
import {
	FACEBOOK_FOLLOW_UP_COMMENT_PAYLOAD,
	FACEBOOK_FOLLOW_UP_COMMENT_WITH_IMAGE_PAYLOAD,
	FACEBOOK_LINK_PREVIEW_PAYLOAD,
	FACEBOOK_MULTI_PHOTO_PAYLOAD,
	FACEBOOK_REEL_PAYLOAD,
	FACEBOOK_TEXT_ONLY_PAYLOAD,
	INSTAGRAM_FEED_POST_PAYLOAD,
	LINKEDIN_PAGE_GLOBAL_AUTO_PLUG_PAYLOAD,
	LINKEDIN_TEXT_POST_PAYLOAD,
	THREADS_FOLLOW_UP_REPLIES_PAYLOAD,
	THREADS_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD,
	THREADS_CROSS_ACCOUNT_PLUG_PAYLOAD,
	THREADS_GLOBAL_AUTO_PLUG_PAYLOAD,
	THREADS_TEXT_ONLY_PAYLOAD,
	TIKTOK_VIDEO_DIRECT_POST_PAYLOAD,
	X_ARTICLE_PAYLOAD,
	X_CROSS_ACCOUNT_REPOST_PAYLOAD,
	X_GLOBAL_AUTO_PLUG_PAYLOAD,
	X_GLOBAL_AUTO_REPOST_PAYLOAD,
	X_REPLY_CHAIN_PAYLOAD,
	X_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD,
	X_TEXT_ONLY_PAYLOAD,
	YOUTUBE_VIDEO_TITLE_PRIVACY_PAYLOAD,
	DEVTO_ARTICLE_DRAFT_PAYLOAD,
	DEVTO_ARTICLE_TITLE_TAGS_PAYLOAD,
	DEVTO_SERIES_PAYLOAD,
	DEVTO_CANONICAL_PAYLOAD,
	DEVTO_ORGANIZATION_PAYLOAD,
	BLUESKY_TEXT_ONLY_PAYLOAD,
	BLUESKY_IMAGES_PAYLOAD,
	BLUESKY_FOLLOW_UP_PAYLOAD,
	SKOOL_FOLLOW_UP_PAYLOAD,
	SKOOL_TEXT_TITLE_GROUP_PAYLOAD,
	SKOOL_WITH_IMAGE_PAYLOAD,
	SKOOL_WITH_LABEL_PAYLOAD,
	REDDIT_GLOBAL_CAPTION_PAYLOAD,
	REDDIT_SUBREDDIT_TITLE_PAYLOAD,
	REDDIT_WITH_IMAGE_PAYLOAD
} from '$lib/skill-builder/constants/skillBuilderChannelExamplePayloads';

type SkillBuilderChannelRecipe = {
	id: string;
	label: string;
	prompt: string;
	examplePayload: Record<string, unknown>;
	/** CLI command name (defaults to posts:create). */
	commandName?: string;
};

export const PUBLIC_SKILL_BUILDER_GENERIC_KEYWORDS = [
	'social media skill builder',
	'SKILL.md generator',
	'openquok CLI skill builder',
	'agent workflow skill export',
	'MCP tools skill builder',
	'schedule social media posts skill'
] as const;

export type SkillBuilderChannelPageConfig = {
	/** URL segment under `/tools/skill-builder/` — matches channel catalog `slug`. */
	channelSlug: string;
	/** Integration catalog identifiers used in CLI jq filters. */
	providerIdentifiers: readonly string[];
	platformLabel: string;
	icon: IconName;
	metaTitle: string;
	heroTitle: string;
	metaDescription: string;
	/** Short blurb for hub cards on `/tools/skill-builder`. */
	hubDescription: string;
	keywords: readonly string[];
	cliExamplesPath: string;
	recipes: readonly SkillBuilderChannelRecipe[];
	/** When false, channel scheduler is coming soon — Skill Builder recipes still ship for SEO. */
	schedulerAvailable: boolean;
	/** Optional extra paragraph under the hero meta description. */
	heroLead?: string;
};

const CHANNEL_CONTENT_OVERRIDES: ChannelToolContentOverridesBySlug =
	skillBuilderToolContentOverridesBySlug;

export function getSkillBuilderChannelContentOverride(
	slug: string
): ChannelToolContentOverride | undefined {
	return getChannelToolContentOverride(slug, CHANNEL_CONTENT_OVERRIDES);
}

const CHANNEL_PROVIDER_IDENTIFIERS: Record<string, readonly string[]> = {
	facebook: ['facebook'],
	threads: ['threads'],
	instagram: ['instagram-business', 'instagram-standalone', 'instagram'],
	youtube: ['youtube'],
	tiktok: ['tiktok'],
	linkedin: ['linkedin', 'linkedin-page'],
	x: ['x'],
	devto: ['devto'],
	bluesky: ['bluesky'],
	skool: ['skool'],
	reddit: ['reddit']
};

const CHANNEL_RECIPES: Record<string, readonly SkillBuilderChannelRecipe[]> = {
	facebook: [
		{
			id: 'facebook-text',
			label: 'Text feed post',
			prompt: 'Schedule a text-only Facebook Page post with posts:create.',
			examplePayload: { ...FACEBOOK_TEXT_ONLY_PAYLOAD }
		},
		{
			id: 'facebook-link-preview',
			label: 'Link preview card',
			prompt: 'Share a link with a preview card using providerSettings url on a text-only post.',
			examplePayload: { ...FACEBOOK_LINK_PREVIEW_PAYLOAD }
		},
		{
			id: 'facebook-multi-photo',
			label: 'Multi-photo carousel',
			prompt: 'Publish multiple photos in one Page post. Upload each asset first, then pass media[] in JSON.',
			examplePayload: { ...FACEBOOK_MULTI_PHOTO_PAYLOAD }
		},
		{
			id: 'facebook-reel',
			label: 'Reel from MP4',
			prompt: 'Publish an MP4 video to the Page. Facebook surfaces eligible uploads as Reels.',
			examplePayload: { ...FACEBOOK_REEL_PAYLOAD }
		},
		{
			id: 'facebook-follow-up-comment',
			label: 'Follow-up comment',
			prompt: 'Schedule the Page post and a follow-up comment using facebook.replies.',
			examplePayload: { ...FACEBOOK_FOLLOW_UP_COMMENT_PAYLOAD }
		},
		{
			id: 'facebook-follow-up-comment-with-image',
			label: 'Follow-up comment with image',
			prompt:
				'Upload the comment image first, then attach media on one facebook.replies row (one image max, no video).',
			examplePayload: { ...FACEBOOK_FOLLOW_UP_COMMENT_WITH_IMAGE_PAYLOAD }
		}
	],
	threads: [
		{
			id: 'threads-text',
			label: 'Text-only post',
			prompt: 'Schedule a text-only Threads post.',
			examplePayload: { ...THREADS_TEXT_ONLY_PAYLOAD }
		},
		{
			id: 'threads-follow-up-replies',
			label: 'Reply chain',
			prompt: 'Schedule a main thread and follow-up replies under threads.replies.',
			examplePayload: { ...THREADS_FOLLOW_UP_REPLIES_PAYLOAD }
		},
		{
			id: 'threads-follow-up-reply-with-image',
			label: 'Reply with image',
			prompt:
				'Upload reply media first, then nest media on a threads.replies row (images or video).',
			examplePayload: { ...THREADS_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD }
		},
		{
			id: 'threads-cross-account-comment',
			label: 'Cross-account comment',
			prompt:
				'After publish on channel A, comment from another Threads channel using threads.crossAccountPlugs.',
			examplePayload: { ...THREADS_CROSS_ACCOUNT_PLUG_PAYLOAD }
		},
		{
			id: 'threads-global-auto-plug',
			label: 'Global auto-reply at likes threshold',
			prompt:
				'Set a channel-level rule: when any published thread reaches the likes threshold, auto-reply with plugs:upsert.',
			commandName: 'plugs:upsert',
			examplePayload: { ...THREADS_GLOBAL_AUTO_PLUG_PAYLOAD }
		}
	],
	instagram: [
		{
			id: 'instagram-feed-post',
			label: 'Feed post',
			prompt: 'Schedule an Instagram feed image post with post_type in provider settings.',
			examplePayload: { ...INSTAGRAM_FEED_POST_PAYLOAD }
		}
	],
	youtube: [
		{
			id: 'youtube-video',
			label: 'Video upload',
			prompt: 'Schedule a YouTube upload with title, privacy, and video media.',
			examplePayload: { ...YOUTUBE_VIDEO_TITLE_PRIVACY_PAYLOAD }
		}
	],
	tiktok: [
		{
			id: 'tiktok-video-direct',
			label: 'Direct video post',
			prompt: 'Publish a TikTok video with direct-post settings and privacy_level.',
			examplePayload: { ...TIKTOK_VIDEO_DIRECT_POST_PAYLOAD }
		}
	],
	linkedin: [
		{
			id: 'linkedin-text',
			label: 'Text post',
			prompt: 'Schedule a LinkedIn profile or Page text post.',
			examplePayload: { ...LINKEDIN_TEXT_POST_PAYLOAD }
		},
		{
			id: 'linkedin-page-global-auto-plug',
			label: 'Page global auto-comment',
			prompt:
				'LinkedIn Page only: auto-comment when a post reaches a likes threshold (plugs:upsert with autoPlugPost).',
			commandName: 'plugs:upsert',
			examplePayload: { ...LINKEDIN_PAGE_GLOBAL_AUTO_PLUG_PAYLOAD }
		}
	],
	x: [
		{
			id: 'x-text',
			label: 'Text post',
			prompt: 'Schedule a text-only post on X.',
			examplePayload: { ...X_TEXT_ONLY_PAYLOAD }
		},
		{
			id: 'x-article',
			label: 'Long-form article',
			prompt:
				'Schedule an X Premium article with HTML body, article_title, article_status, and optional article_cover (images only).',
			examplePayload: { ...X_ARTICLE_PAYLOAD }
		},
		{
			id: 'x-reply-chain',
			label: 'Reply chain',
			prompt: 'Schedule a main thread and follow-up replies under x.replies.',
			examplePayload: { ...X_REPLY_CHAIN_PAYLOAD }
		},
		{
			id: 'x-follow-up-reply-with-image',
			label: 'Reply with image',
			prompt:
				'Upload reply images first, then attach media on an x.replies row (up to four images per reply).',
			examplePayload: { ...X_FOLLOW_UP_REPLY_WITH_IMAGE_PAYLOAD }
		},
		{
			id: 'x-cross-account-repost',
			label: 'Cross-account repost',
			prompt:
				'After publish on channel A, repost from another X channel using x.crossAccountPlugs.',
			examplePayload: { ...X_CROSS_ACCOUNT_REPOST_PAYLOAD }
		},
		{
			id: 'x-global-auto-repost',
			label: 'Global auto-repost at likes threshold',
			prompt: 'Set a channel-level rule to auto-repost when likes hit a threshold (plugs:upsert).',
			commandName: 'plugs:upsert',
			examplePayload: { ...X_GLOBAL_AUTO_REPOST_PAYLOAD }
		},
		{
			id: 'x-global-auto-plug',
			label: 'Global auto-reply at likes threshold',
			prompt: 'Set a channel-level rule to auto-reply when likes hit a threshold (plugs:upsert).',
			commandName: 'plugs:upsert',
			examplePayload: { ...X_GLOBAL_AUTO_PLUG_PAYLOAD }
		}
	],
	devto: [
		{
			id: 'devto-article-title-tags',
			label: 'Article with title and tags',
			prompt: 'Schedule a Dev.to markdown article with title and up to four tags.',
			examplePayload: { ...DEVTO_ARTICLE_TITLE_TAGS_PAYLOAD }
		},
		{
			id: 'devto-article-draft',
			label: 'Scheduled Dev.to draft',
			prompt:
				'Schedule markdown that lands as a Dev.to draft at a due time — status scheduled plus article_status draft.',
			examplePayload: { ...DEVTO_ARTICLE_DRAFT_PAYLOAD }
		},
		{
			id: 'devto-series',
			label: 'Article in a series',
			prompt: 'Schedule a Dev.to article into a free-text series.',
			examplePayload: { ...DEVTO_SERIES_PAYLOAD }
		},
		{
			id: 'devto-canonical',
			label: 'Canonical URL syndication',
			prompt: 'Syndicate an existing post to Dev.to with a canonical URL.',
			examplePayload: { ...DEVTO_CANONICAL_PAYLOAD }
		},
		{
			id: 'devto-organization',
			label: 'Organization + cover',
			prompt: 'Publish to a Dev.to organization with an optional cover image.',
			examplePayload: { ...DEVTO_ORGANIZATION_PAYLOAD }
		}
	],
	bluesky: [
		{
			id: 'bluesky-text',
			label: 'Text-only post',
			prompt: 'Schedule a 300-character Bluesky post with posts:create.',
			examplePayload: { ...BLUESKY_TEXT_ONLY_PAYLOAD }
		},
		{
			id: 'bluesky-images',
			label: 'Multi-image post',
			prompt: 'Attach up to four images on one Bluesky post (no video in the same post).',
			examplePayload: { ...BLUESKY_IMAGES_PAYLOAD }
		},
		{
			id: 'bluesky-follow-up',
			label: 'Follow-up reply',
			prompt: 'Schedule a main post and a delayed reply on bluesky.replies.',
			examplePayload: { ...BLUESKY_FOLLOW_UP_PAYLOAD }
		}
	],
	skool: [
		{
			id: 'skool-title-group',
			label: 'Title and group',
			prompt: 'Schedule a Skool community post with skool.title and skool.group in provider settings.',
			examplePayload: { ...SKOOL_TEXT_TITLE_GROUP_PAYLOAD }
		},
		{
			id: 'skool-label',
			label: 'With category',
			prompt: 'Set skool.label (category) with title and group before you schedule.',
			examplePayload: { ...SKOOL_WITH_LABEL_PAYLOAD }
		},
		{
			id: 'skool-image',
			label: 'Post with image',
			prompt: 'Attach media on the post row; OpenQuok uploads to Skool at publish time.',
			examplePayload: { ...SKOOL_WITH_IMAGE_PAYLOAD }
		},
		{
			id: 'skool-follow-up',
			label: 'Follow-up comment',
			prompt: 'Schedule the main post and delayed comments on skool.replies.',
			examplePayload: { ...SKOOL_FOLLOW_UP_PAYLOAD }
		}
	],
	reddit: [
		{
			id: 'reddit-global-caption',
			label: 'Global markdown caption',
			prompt:
				'Schedule shared Reddit markdown — the member picks the subreddit on reddit.com when the row is awaiting member.',
			examplePayload: { ...REDDIT_GLOBAL_CAPTION_PAYLOAD }
		},
		{
			id: 'reddit-subreddit-title',
			label: 'Subreddit and title',
			prompt:
				'Set reddit.subreddit and reddit.title (or flat keys) for autofill — still finish the submit on reddit.com yourself.',
			examplePayload: { ...REDDIT_SUBREDDIT_TITLE_PAYLOAD }
		},
		{
			id: 'reddit-with-image',
			label: 'Post with image',
			prompt:
				'Upload media for extension handoff download. OpenQuok does not publish to Reddit from the backend.',
			examplePayload: { ...REDDIT_WITH_IMAGE_PAYLOAD }
		}
	]
};

const CHANNEL_HUB_DESCRIPTIONS: Record<string, string> = {
	facebook: 'Page posts, Reels, photos, and link previews.',
	threads: 'Text posts, reply chains, cross-account comments, and global plugs.',
	instagram: 'Feed image posts and scheduling settings.',
	youtube: 'Video uploads — title, privacy, and tags.',
	tiktok: 'Direct video posts with privacy controls.',
	linkedin: 'Profile and company Page text posts; Page global plugs.',
	x: 'Tweets, publish as long-form X articles (HTML body), reply threads, cross-account reposts, and global plugs.',
	devto: 'Markdown articles with title, tags, draft or live on Dev.to, cover, series, and canonical URL.',
	bluesky: 'Text posts, up to four images per post, one video per post, and follow-up replies.',
	skool:
		'Community posts with title, group, category, image attachments, and follow-up comments (browser extension connect).',
	reddit:
		'Markdown drafts with optional subreddit and title — rows stay awaiting member until you post on reddit.com (manual dashboard connect).'
};

function buildChannelPageConfig(channel: PublicChannelLandingPageViewModel): SkillBuilderChannelPageConfig {
	const providerIdentifiers =
		CHANNEL_PROVIDER_IDENTIFIERS[channel.slug] ?? [channel.platformId || channel.slug];
	const recipes = CHANNEL_RECIPES[channel.slug] ?? [];

	const base: SkillBuilderChannelPageConfig = {
		channelSlug: channel.slug,
		providerIdentifiers,
		platformLabel: channel.platformLabel,
		icon: channel.icon,
		metaTitle: buildSkillBuilderChannelMetaTitle(channel.platformLabel),
		heroTitle: buildSkillBuilderChannelHeroTitle(channel.platformLabel),
		metaDescription: `Free ${channel.platformLabel} skill builder in your browser. Compose posts:create recipes with pre-loaded openquok CLI examples, preview SKILL.md, and export for your agent workspace. No sign up required.`,
		hubDescription:
			CHANNEL_HUB_DESCRIPTIONS[channel.slug] ??
			`Pre-loaded ${channel.platformLabel} scheduling recipes.`,
		keywords: [
			`${channel.platformLabel} skill builder`,
			`${channel.platformLabel} CLI examples`,
			'openquok posts:create',
			'agent skill',
			'SKILL.md',
			...channel.keywords.slice(0, 4)
		],
		cliExamplesPath: `/docs/cli-examples/${channel.slug}`,
		recipes,
		schedulerAvailable: channel.available
	};

	return mergeChannelToolContentOverride(
		base,
		getSkillBuilderChannelContentOverride(channel.slug)
	);
}

/** Live schedulers plus coming-soon catalog channels that have Skill Builder recipes. */
export function listSkillBuilderCatalogChannels(): PublicChannelLandingPageViewModel[] {
	return listPublicChannelsForHub().filter(
		(channel) => channel.available || (CHANNEL_RECIPES[channel.slug]?.length ?? 0) > 0
	);
}

const channelConfigs = listSkillBuilderCatalogChannels().map(buildChannelPageConfig);
const channelConfigBySlug = new Map(channelConfigs.map((config) => [config.channelSlug, config]));

export function getSkillBuilderChannelBySlug(slug: string): SkillBuilderChannelPageConfig | undefined {
	const key = slug.trim().toLowerCase();
	return channelConfigBySlug.get(key);
}

export function listSkillBuilderChannelsForHub(): SkillBuilderChannelHubLinkViewModel[] {
	return channelConfigs.map((config) => ({
		slug: config.channelSlug,
		platformLabel: config.platformLabel,
		icon: config.icon,
		href: route(getRootPathPublicSkillBuilderChannel(config.channelSlug)),
		description: config.hubDescription,
		schedulerAvailable: config.schedulerAvailable
	}));
}
