import { icons } from '$data/icons';

import type { PublicChannelLandingPageViewModel } from '$lib/content/constants/channels/catalog/types';
import {
	buildChannelLandingFaqLinks,
	buildChannelMcpSeoKeywords,
	buildMetaBusinessVerificationChannelFaqItem,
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

const THREADS_DOCS_PATH = '/docs/social-integration/threads';
const threadsLinks = buildChannelLandingFaqLinks('threads', THREADS_DOCS_PATH);

export const threadsChannel = {
	slug: 'threads',
	platformId: 'threads',
	platformLabel: 'Threads',
	icon: icons.Threads.name,
	heroTitle: 'Schedule Threads posts, media, and follow-up replies',
	heroDescription:
		'Connect a Meta Threads profile. Queue text and media on the calendar. Schedule follow-up replies with delays. Publish through the official Meta API from the dashboard, public API, CLI, or MCP chat.',
	metaTitle: 'Threads Post Scheduler',
	metaDescription:
		'Schedule Threads posts with OpenQuok. Connect Meta Threads. Queue text and media. Chain follow-up replies. Publish from the dashboard, API, CLI, or MCP. Ask your assistant in chat to schedule. You approve on the calendar.',
	hubDescription:
		'500-character posts with media and scheduled follow-up reply chains. Conversation-first text on Meta Threads.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'Threads post scheduler',
		'schedule Threads posts',
		'Meta Threads scheduling',
		'Threads content calendar',
		'Threads API scheduler',
		'Threads reply scheduler',
		...buildChannelMcpSeoKeywords('Threads'),
		'Meta Threads MCP'
	],
	featureSections: [
		{
			subtitle: 'Bulk scheduling',
			title: 'Queue Threads posts, batch drafts on the calendar, weeks ahead',
			description:
				'Schedule text and media posts onto the calendar for weeks ahead. Review agent and human drafts on the kanban board. Move them to Scheduled when you are ready to publish.',
			bentoId: 'threads-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Post editor',
			title: 'Attach media to Threads posts, queue follow-up replies with delays, before go-live',
			description:
				`Compose within the 500-character limit. Attach a single image, a carousel, or a video. Queue same-account follow-up replies before the main thread goes live. Size media in the ${faqLink(threadsLinks.photoEditor.toolChannel, 'Threads photo editor')} before the main thread goes live.`,
			bentoId: 'threads-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'Cross-account plugs',
			title: 'Let another Threads profile comment, widen reach with plugs, after your post publishes',
			description:
				'Enable the cross-account comment plug on the publishing channel. Select another connected Threads profile in your workspace. Set comment text and delay. OpenQuok publishes the main thread first. Then it posts the acting-account comment.',
			bentoId: 'threads-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'Insights',
			title: 'See what resonates on Threads, track views and engagement, and iterate',
			description:
				'Threads analytics—Trends summary totals and per-profile views, likes, replies, reposts, and quotes. Then schedule more of what already works.',
			bentoId: 'threads-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'Built for Meta Threads',
	audienceTitle: 'Who schedules Threads with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Creators & founders',
			description:
				'Stay consistent on Threads without daily manual posting. Ask your agent to schedule, reply, and repost while you focus on building.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'Team & Social managers',
			description:
				'Batch a week of Threads in one workspace. Review drafts on kanban before publish. Track engagement alongside your other channels.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Code.name,
			iconClass: 'text-emerald-400',
			title: 'Developers',
			description:
				'Pipe Threads drafts from your backend via the public API or CLI. Configure thread-specific settings such as follow-up replies.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Rocket.name,
			iconClass: 'text-violet-400',
			title: 'Agent operators',
			description:
				'Schedule Threads from Cursor, OpenClaw, or another MCP host. Review drafts on kanban before they publish.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Threads scheduling, answered',
	faqDescription: 'Setup, scheduling, media, replies, and automation questions for Meta Threads on OpenQuok.',
	faqItems: [
		{
			title: 'How do I connect Threads to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Connect channel → Threads. Complete Meta OAuth and OpenQuok links the profile to that workspace. OpenQuok Cloud registers the Meta app for you. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(THREADS_DOCS_PATH, 'Threads')}.`
		},
		buildMetaBusinessVerificationChannelFaqItem('Threads'),
		{
			title: 'Can I schedule Threads posts with images, video, or carousels?',
			description:
				`Yes. Attach one image or video, or multiple files for a carousel, when composing a Threads post in OpenQuok. In per-platform mode, unsupported formats (such as SVG) are blocked early with a clear error before publish. See ${faqLink(faqHrefDocs('platforms/media-rules'), 'media rules by platform')} and the ${faqLink(threadsLinks.photoEditor.toolChannel, 'Threads photo editor')}.`
		},
		{
			title: 'Does OpenQuok respect the Threads 500-character limit?',
			description:
				`Yes. The post editor shows the 500-character cap and prevents publishing from the dashboard. Scheduled posts via the API or CLI are rejected when the main caption or any follow-up reply exceeds 500 characters. Saving as drafts can store longer copy. Tighten cross-posted copy in the ${faqLink(threadsLinks.humanizer.toolChannel, 'Threads humanizer tool')}.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('Threads'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect Threads in our web dashboard',
				cliExamplesHref: publicFaqHref.cliThreads,
				cliExamplesLabel: 'Threads CLI examples',
				suffix:
					'Follow-up replies and Thread-specific settings can also be configured by asking agent in chat.'
			})
		},
		{
			title: 'Can I cross-post from Threads to Instagram and other channels?',
			description:
				`Yes. Write once in OpenQuok and publish the same idea to Threads, Instagram, X, LinkedIn, TikTok, YouTube, and other connected channels from one workflow. Per-platform captions, aspect ratios, and character limits are applied separately, so each destination gets tailored copy from a single schedule. See ${faqLink(publicFaqHref.channels, 'Supported channels')}.`
		},
		{
			title: 'Can I auto-repost evergreen content on Threads?',
			description:
				`OpenQuok includes auto-repost and recurring schedule slots, so you can recycle evergreen Threads posts on intervals from one day up to one month. Combine it with the media library to keep reusing your best-performing images, videos, and captions without rebuilding posts from scratch. See ${faqLink(publicFaqHref.docsSchedulingRepeat, 'repeating a post')} and ${faqLink(publicFaqHref.docsCalendar, 'calendar guide')}.`
		},
		{
			title: 'Can I schedule Threads follow-up replies in advance?',
			description:
				`Yes. Add follow-up replies in the composer (or pass threads.replies via the API or CLI). Each reply publishes from the same account after the delay you set once the main post goes live. See ${faqLink(publicFaqHref.cliThreads, 'Threads CLI examples')}.`
		},
		{
			title: 'Can I disclose AI-generated Threads content?',
			description:
				`Yes. Turn on Made with AI in channel Settings when you compose a post, or pass made_with_ai / threads.madeWithAi via the API or CLI. OpenQuok sets Meta is_made_with_ai on the root container (carousel parent, not carousel children). See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'per-channel settings')} and ${faqLink(publicFaqHref.cliThreads, 'Threads CLI examples')}.`
		},
		{
			title: 'Can another Threads account comment on my scheduled post?',
			description:
				`Yes. Open channel Settings on the publishing Threads channel, enable Add comments by other accounts, select another connected Threads profile, and set comment text plus delay. OpenQuok publishes the main thread first, then posts the cross-account comment from the acting account. See ${faqLink(faqHrefDocs('automations/cross-account-plugs'), 'Cross-account plugs')} or ${faqLink(publicFaqHref.cliThreads, 'Threads CLI examples')} for crossAccountPlugs.`
		},
		{
			title: 'Is Threads scheduling included in the free trial?',
			description: buildChannelFreeTrialFaqDescription({
				connectPhrase: 'Connect Threads in our web dashboard'
			})
		}
	],
	docsPath: THREADS_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
