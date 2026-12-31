import { icons } from '$data/icons';

import { getRootPathPublicBuildBacklinksSite } from '$lib/area-public/constants/getRootPathPublicBuildBacklinks';
import type { PublicChannelLandingPageViewModel } from '$lib/content/constants/channels/catalog/types';
import {
	buildChannelLandingFaqLinks,
	buildChannelMcpSeoKeywords,
	buildMetaBusinessVerificationChannelFaqItem,
	SHARED_CHANNEL_SEO_KEYWORDS
} from '$lib/content/constants/channels/catalog/shared';
import {
	buildChannelProgrammaticSchedulingFaqDescription,
	buildChannelProgrammaticSchedulingFaqTitle,
	faqHrefDocs,
	faqLink,
	faqLinkSelfHostChannelSetup,
	publicFaqHref
} from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

const INSTAGRAM_DOCS_PATH = '/docs/social-integration/instagram';
const instagramLinks = buildChannelLandingFaqLinks('instagram', INSTAGRAM_DOCS_PATH);

export const instagramChannel = {
	slug: 'instagram',
	platformId: 'instagram',
	platformLabel: 'Instagram',
	icon: icons.InstagramGlyph.name,
	heroTitle: 'Schedule Instagram feed posts, Reels, carousels, and Stories',
	heroDescription:
		'Connect via Instagram or Facebook Business login. Queue content on the OpenQuok calendar or through the public API. Tune per-post Instagram settings before publish.',
	metaTitle: 'Instagram Post, Reel & Story Scheduler',
	metaDescription:
		'Schedule Instagram feed posts, Reels, carousels, and Stories with OpenQuok. Use Business or Standalone login. Schedule on the calendar. Set options per post. Add follow-up comments. Track analytics.',
	hubDescription:
		'Feed posts, Reels, carousels, and Stories. Trial Reels, collaborator tags, and follow-up comments.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'Instagram post scheduler',
		'schedule Instagram posts',
		'Instagram Reel scheduler',
		'Instagram Story scheduler',
		'Instagram carousel scheduler',
		'Instagram Business scheduling',
		'Instagram content calendar',
		'Instagram API scheduler',
		...buildChannelMcpSeoKeywords('Instagram')
	],
	featureSections: [
		{
			subtitle: 'Bulk scheduling',
			title: 'Queue Instagram posts, batch Reels and carousels, weeks ahead',
			description:
				'Schedule photos, carousels, MP4 Reels, and Stories onto the calendar for days or weeks ahead. Review agent and human drafts on the kanban board. Move them to Scheduled when you are ready to publish.',
			bentoId: 'instagram-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Post editor',
			title: 'Compose feed posts and Reels, queue follow-up comments, before publish goes live',
			description:
				`Switch between feed, Reel, and Story in the composer. Attach photos, carousels, or MP4 Reels. Queue text-only follow-up comments with delays. Crop and letterbox in the ${faqLink(instagramLinks.photoEditor.toolChannel, 'Instagram photo editor')} before you schedule.`,
			bentoId: 'instagram-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'Instagram settings',
			title: 'Enable Trial Reels, tag collaborators, tune per-post options',
			description:
				'Tag up to three collaborators on single-media feed or Reel posts. Enable Trial Reels with manual or performance-based graduation. Set post-type options before anything goes live. Stay in channel settings.',
			bentoId: 'instagram-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'Insights',
			title: 'See what resonates on Instagram, track reach and engagement, and iterate',
			description:
				'Instagram analytics—Trends summary totals and per-account reach, views, likes, saves, and comments. Then schedule more of what already works.',
			bentoId: 'instagram-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'Built for Instagram Business & Standalone',
	audienceTitle: 'Who schedules Instagram with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Brands & creators',
			description:
				'Feed posts, Reels, and Stories on one calendar. Business or Standalone login.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'E-commerce teams',
			description:
				'Batch carousels and Reels ahead of time. One workspace per client account.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Code.name,
			iconClass: 'text-emerald-400',
			title: 'Developers',
			description:
				'Pipe drafts via public API or CLI. Set post type and collaborators in provider settings.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Rocket.name,
			iconClass: 'text-violet-400',
			title: 'Agent operators',
			description: 'Schedule feed, Reels, and Stories from your agent through MCP.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Instagram scheduling, answered',
	faqDescription:
		'Setup, post types, scheduling, and automation questions for Instagram on OpenQuok.',
	faqItems: [
		{
			title: 'What is the difference between Instagram Business and Standalone in OpenQuok?',
			description:
				`Instagram Business uses Facebook Login and suits accounts linked to a Facebook Page. Instagram Standalone uses Instagram Login directly. Both share the same publish pipeline. Pick the option that matches how your account is set up in Meta. See the ${faqLink(publicFaqHref.connectChannelsGuide, 'connect channels guide')} and ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'Instagram per-channel settings')}.`
		},
		{
			title: 'Can I schedule Instagram Reels with trending or copyrighted music?',
			description:
				`OpenQuok publishes the video file you attach. It does not add tracks from Instagram's music library. Meta licenses in-app music mainly for personal, non-commercial use. Business and professional accounts face tighter rules on mainstream copyrighted audio. Edit royalty-free music into your video before upload, or add allowed audio in the Instagram app when Meta permits it. We offer Business and Standalone login so you can connect the account type that fits your setup. See ${faqLink(faqHrefDocs('channels/connect'), 'how to connect Instagram')}.`
		},
		{
			title: 'How do I connect Instagram to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Connect channel. Select the Instagram integration that matches your account type. Complete OAuth and, if Business login requires a Page selection, pick the correct profile in the connect flow. OpenQuok Cloud registers the Meta app for you. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(INSTAGRAM_DOCS_PATH, 'Instagram')}.`
		},
		buildMetaBusinessVerificationChannelFaqItem('Instagram Business or Standalone'),
		{
			title: 'Can I schedule Instagram Reels, carousels, and Stories?',
			description:
				`Yes. Attach a single MP4 for a Reel, 2–10 images or videos for a carousel, or one attachment with post type set to Story. Captions can run up to 2,200 characters on feed posts and Reels. Size assets in the ${faqLink(instagramLinks.photoEditor.toolChannel, 'Instagram photo editor')}. See ${faqLink(faqHrefDocs('platforms/media-rules'), 'media rules by platform')}.`
		},
		{
			title: 'Does OpenQuok support Trial Reels and collaborators?',
			description:
				`Yes. Enable Trial Reel on a single MP4 feed post and choose manual or performance-based graduation. Add up to three collaborator usernames on single-media feed or Reel posts — not on carousels or Stories. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'Instagram per-channel settings')} and ${faqLink(publicFaqHref.cliInstagram, 'Instagram CLI examples')}.`
		},
		{
			title: 'Can I add an AI disclosure label to Instagram posts?',
			description:
				`Yes. Turn on AI disclosure in the composer, or pass is_ai_generated or instagram.isAiGenerated in the API or CLI. OpenQuok sets Meta’s label when it creates the media container. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'Instagram per-channel settings')} and ${faqLink(faqHrefDocs('public-api-providers/instagram-business'), 'Instagram API settings')}.`
		},
		{
			title: 'Can I schedule text follow-up comments on Instagram?',
			description:
				`Yes. Add follow-up comment in the post editor (or pass instagram.replies via the API). Each comment publishes as text after the delay you set once the main post goes live. See ${faqLink(faqHrefDocs('creating-posts/threads-and-comments'), 'follow-up comments guide')} and ${faqLink(publicFaqHref.cliInstagram, 'Instagram CLI examples')}.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('Instagram posts'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect Instagram in our web dashboard',
				cliExamplesHref: publicFaqHref.cliInstagram,
				cliExamplesLabel: 'Instagram CLI examples',
				suffix:
					'Pass providerSettings for post type, trial reel, collaborators, AI disclosure, and follow-up comments.'
			})
		},
		{
			title: 'Can I cross-post from Instagram to Threads and other channels?',
			description:
				`Yes. Create & compose once in OpenQuok and publish the same idea to Instagram, Threads, X, LinkedIn, TikTok, YouTube, and other connected channels from one workflow. Per-platform captions, aspect ratios, and character limits are applied separately, so each destination gets tailored copy from a single schedule. See ${faqLink(publicFaqHref.channels, 'Supported channels')}.`
		},
		{
			title: 'Where can I prep Instagram assets and browse backlink opportunities?',
			description:
				`Use the ${faqLink(instagramLinks.photoEditor.toolChannel, 'Instagram photo editor')} for aspect presets before you queue carousels, Reels, or Stories. When you pair scheduling with directory launch, open ${faqLink(route(getRootPathPublicBuildBacklinksSite('instagram')), 'Instagram on Build backlinks')} to review dofollow and profile context beside your calendar workflow.`
		},
		{
			title: 'Does OpenQuok include an Instagram DM or comment inbox?',
			description:
				`Not today. OpenQuok schedules posts and scheduled text follow-up comments — not DM replies, keyword auto-replies, or Story link stickers. See ${faqLink(faqHrefDocs('creating-posts/threads-and-comments'), 'what each platform supports for follow-ups')}.`
		},
		{
			title: 'Where can I find setup steps for Meta app credentials?',
			description:
				`See the ${faqLinkSelfHostChannelSetup(INSTAGRAM_DOCS_PATH, 'Instagram')} for redirect URIs, Meta app configuration, and backend environment variables required for OAuth. Browse ${faqLink(instagramLinks.playbooksTag, 'Instagram playbooks')} for format ideas.`
		}
	],
	docsPath: INSTAGRAM_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
