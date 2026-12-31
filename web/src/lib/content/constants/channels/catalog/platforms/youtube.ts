import { icons } from '$data/icons';

import type { PublicChannelLandingPageViewModel } from '$lib/content/constants/channels/catalog/types';
import {
	buildChannelLandingFaqLinks,
	buildChannelMcpSeoKeywords,
	SHARED_CHANNEL_SEO_KEYWORDS
} from '$lib/content/constants/channels/catalog/shared';
import {
	buildChannelFreeTrialFaqDescription,
	buildChannelProgrammaticSchedulingFaqDescription,
	buildChannelProgrammaticSchedulingFaqTitle,
	faqHrefDocs,
	faqLink,
	faqLinkSelfHostChannelSetup,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';

const YOUTUBE_DOCS_PATH = '/docs/social-integration/youtube';
const youtubeLinks = buildChannelLandingFaqLinks('youtube', YOUTUBE_DOCS_PATH);

export const youtubeChannel = {
	slug: 'youtube',
	platformId: 'youtube',
	platformLabel: 'YouTube',
	comparePlatformLabels: ['YouTube Shorts'],
	icon: icons.YouTubeGlyph.name,
	heroTitle: 'Schedule YouTube videos and Shorts',
	heroDescription:
		'Connect a YouTube channel you manage. Queue MP4 videos and Shorts on the calendar. Set title, privacy, tags, and thumbnail in the composer. Publish through the official Google APIs from the dashboard, public API, or CLI.',
	metaTitle: 'YouTube Video & Short Upload Scheduler',
	metaDescription:
		'Schedule YouTube videos and Shorts with OpenQuok. Connect your channel. Queue MP4 uploads with title, privacy, tags, and optional thumbnail. Cross-post to other channels. Track analytics from one workspace.',
	hubDescription:
		'Long-form MP4 uploads and vertical Shorts. Title, privacy, tags, and custom thumbnail per video.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'YouTube video scheduler',
		'YouTube Shorts scheduler',
		'schedule YouTube uploads',
		'schedule YouTube Shorts',
		'YouTube content calendar',
		'YouTube API scheduler',
		'YouTube upload automation',
		'YouTube channel scheduling',
		'faceless YouTube scheduler',
		...buildChannelMcpSeoKeywords('YouTube')
	],
	featureSections: [
		{
			subtitle: 'Bulk scheduling',
			title: 'Queue YouTube videos and Shorts, batch MP4 uploads, weeks ahead',
			description:
				'Schedule long-form videos and vertical Shorts onto the calendar for days or weeks ahead. Review agent and human drafts on the kanban board. Move them to Scheduled when you are ready to publish.',
			bentoId: 'youtube-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Post editor',
			title: 'Attach MP4 uploads, write descriptions, queue videos and Shorts',
			description:
				'Attach a single MP4 — long-form or Short. Write the video description as your post body. Preview the upload. Schedule onto the calendar. Review drafts on the kanban board before anything goes live.',
			bentoId: 'youtube-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'YouTube settings',
			title: 'Set title, privacy, tags, and thumbnail for every upload',
			description:
				'Tune YouTube-specific settings per video. Set title, public or unlisted privacy, made-for-kids, tags, and an optional custom thumbnail. Pass the same fields via provider Settings when you schedule from the API or CLI.',
			bentoId: 'youtube-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'Insights',
			title: 'See what resonates on your channel, track views and watch time, and iterate',
			description:
				'YouTube analytics—Trends summary totals and per-channel views, watch time, subscribers, and likes. Then schedule more of what already works.',
			bentoId: 'youtube-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'Built for YouTube channels',
	audienceTitle: 'Who schedules YouTube with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Creators & educators',
			description:
				'Queue uploads, Shorts, and tutorials on a calendar. Set privacy and tags before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'Marketing teams',
			description:
				'Batch demos, launch videos, and Shorts. Manage client channels in separate workspaces. Review drafts and thumbnails in one workflow.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Code.name,
			iconClass: 'text-emerald-400',
			title: 'Developers',
			description:
				'Pipe YouTube uploads from your backend via the public API or CLI. Set privacy, tags, and thumbnails before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Rocket.name,
			iconClass: 'text-violet-400',
			title: 'Agent operators',
			description:
				'Queue YouTube uploads and Shorts from your agent through MCP. Review drafts on the calendar before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnClapperboard.name,
			iconClass: 'text-violet-400',
			title: 'Faceless channels',
			description:
				'Batch voiceover and footage on a calendar. Pipe finished videos via API without YouTube Studio.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'YouTube scheduling, answered',
	faqDescription:
		'Common questions about connecting a YouTube channel, scheduling MP4 videos and Shorts, and using OpenQuok with Google APIs.',
	faqItems: [
		{
			title: 'How do I connect my YouTube channel to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Connect channel → YouTube. Complete Google OAuth and pick the channel you manage. OpenQuok Cloud registers the Google app for you. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(YOUTUBE_DOCS_PATH, 'YouTube')}.`
		},
		{
			title: 'What video format does OpenQuok require for YouTube?',
			description:
				`Each scheduled YouTube post needs exactly one MP4 attachment. Our video editor validates format before publish; attach your video file from the media library or upload via the ${faqLink(publicFaqHref.publicApi, 'Public API')}. See ${faqLink(faqHrefDocs('platforms/media-rules'), 'media rules by platform')}.`
		},
		{
			title: 'Can I schedule YouTube Shorts with OpenQuok?',
			description:
				`Yes. Upload a vertical MP4 with the same one-video workflow as long-form uploads — add your title, description, tags, and optional thumbnail, then queue it on the calendar. YouTube classifies qualifying vertical uploads as Shorts on its side. See ${faqLink(faqHrefDocs('platforms/media-rules'), 'media rules by platform')} and ${faqLink(publicFaqHref.cliYoutube, 'YouTube CLI examples')}.`
		},
		{
			title: 'Can I set the video title, privacy, and tags in OpenQuok?',
			description:
				`Yes. Use YouTube settings in our video editor (or pass flat keys or a youtube bucket via provider Settings in the API). Title, privacy, made-for-kids, tags, and an optional custom thumbnail are supported. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'YouTube per-channel settings')} and ${faqLink(faqHrefDocs('public-api-providers/youtube'), 'YouTube API settings')}.`
		},
		{
			title: 'Can I disclose AI-generated or altered video when I upload?',
			description:
				`Yes. Turn on Made with AI in YouTube settings when the video is realistic altered or synthetic footage. OpenQuok passes the disclosure to YouTube on upload. Use flat made_with_ai or youtube.madeWithAi in the API or CLI — same keys as X. See ${faqLink(faqHrefDocs('public-api-providers/youtube#ai-disclosure'), 'YouTube AI disclosure')} and ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'per-channel settings')}.`
		},
		{
			title: 'Does the post body become the YouTube description?',
			description:
				`Yes. The main post text maps to the video description on upload. Keep copy within the 5,000-character limit shown in our video editor. Polish long descriptions in the ${faqLink(youtubeLinks.humanizer.toolChannel, 'YouTube humanizer tool')} before you schedule.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('YouTube uploads'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect a YouTube channel in our web dashboard',
				cliExamplesHref: publicFaqHref.cliYoutube,
				cliExamplesLabel: 'YouTube CLI examples',
				suffix: 'Attach one MP4 and YouTube provider settings per scheduled upload.'
			})
		},
		{
			title: 'Can I cross-post from YouTube to other channels?',
			description:
				`Yes. Compose once in OpenQuok and publish the same idea to YouTube, Instagram, Threads, Facebook, and other connected channels from one workflow. Per-platform settings — such as YouTube title and privacy — are applied separately for each destination. See ${faqLink(publicFaqHref.channels, 'Supported channels')}.`
		},
		{
			title: 'Does OpenQuok support YouTube playlists or community posts?',
			description:
				`Not today. OpenQuok schedules MP4 video uploads to channels you manage — not playlist placement, community posts, or YouTube-side scheduled publish times inside Studio. See ${faqLink(faqHrefDocs('platforms/index'), 'supported platform features')}.`
		},
		{
			title: 'Is OpenQuok a good fit for faceless YouTube channels?',
			description:
				`Yes. Connect your channel once, then queue batches of MP4 uploads with titles, descriptions, tags, and thumbnails from the calendar or public API. Many faceless workflows render videos externally and use OpenQuok as the publish queue — you keep approval control before anything goes live. Read the ${faqLink(publicFaqHref.blogClaudeFacelessYoutube, 'Claude faceless YouTube guide')} for mini docs, explainers, and animation, then browse ${faqLink(youtubeLinks.playbooksTag, 'YouTube playbooks')} for more workflow ideas.`
		},
		{
			title: 'Is there a free trial for YouTube scheduling?',
			description: buildChannelFreeTrialFaqDescription({
				connectPhrase: 'Connect a YouTube channel in our web dashboard',
				activityPhrase: 'schedule uploads, and explore API access'
			})
		}
	],
	docsPath: YOUTUBE_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
