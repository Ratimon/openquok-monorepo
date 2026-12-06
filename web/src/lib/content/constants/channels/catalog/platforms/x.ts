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

const X_DOCS_PATH = '/docs/social-integration/x';
const xLinks = buildChannelLandingFaqLinks('x', X_DOCS_PATH);

export const xChannel = {
	slug: 'x',
	platformId: 'x',
	platformLabel: 'X',
	icon: icons.X.name,
	heroTitle: 'Schedule X tweets, publish as articles, and thread replies',
	heroDescription:
		'Connect an X profile with OAuth. Schedule tweets, publish as long-form X articles, and thread replies on the calendar. Tune who can reply and community settings per tweet. Publish from the dashboard, public API, or CLI.',
	metaTitle: 'X Post Scheduler',
	metaDescription:
		'Schedule X posts and publish-as-article content with OpenQuok. Connect with OAuth. Queue tweets, media, and thread replies. Publish from the dashboard, API, or CLI.',
	hubDescription:
		'Weighted tweets (280 or 4000 Verified). Publish as X articles up to 100,000 characters in HTML (X Premium). Media posts and scheduled thread replies.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'X post scheduler',
		'Twitter scheduler',
		'schedule X posts',
		'X article scheduler',
		'schedule X articles',
		'X content calendar',
		'X thread scheduler',
		'X API scheduler',
		...buildChannelMcpSeoKeywords('X')
	],
	featureSections: [
		{
			subtitle: 'Bulk scheduling',
			title: 'Schedule X posts, batch drafts on the calendar, weeks ahead',
			description:
				'Schedule tweets and media onto the calendar for days or weeks ahead. Review agent and human drafts on the kanban board. Move them to Scheduled when you are ready to publish.',
			bentoId: 'x-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Post editor',
			title: 'Publish as X articles — edit in HTML — schedule thread replies',
			description:
				'Switch post type to Article in Settings. Edit the body in HTML (up to 100,000 characters). Set title, draft or published status on X, and optional cover. For standard tweets, add follow-up replies in the composer with delays. Preview text and media before you schedule.',
			bentoId: 'x-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'Reply rules & Cross-posting',
			title: 'Set reply rules per tweet, close threads with a finisher, repost from other profiles',
			description:
				'In custom mode, open the Settings accordion. Choose who can reply. Enable Thread finisher for a closing line after your replies. Turn on Add re-posters to pick other connected profiles and a delay. OpenQuok publishes the main thread first. Then it reposts from each account.',
			bentoId: 'x-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'Insights',
			title: 'See what resonates on X, track impressions and engagement, and iterate',
			description:
				'X analytics—Trends summary totals and per-profile impressions, likes, replies, reposts, and quotes. Then schedule more of what already works.',
			bentoId: 'x-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'Built for X',
	audienceTitle: 'Who schedules X with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Creators & founders',
			description:
				'Stay visible on X without living in the app. Ask your agent to schedule tweets and threads while you ship product.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'Team & Social managers',
			description:
				'Batch a week of X posts in one workspace. Control reply settings per tweet. Review drafts on kanban before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Code.name,
			iconClass: 'text-emerald-400',
			title: 'Developers',
			description:
				'Pipe X drafts from your backend via the public API or CLI. Configure thread replies and reply settings per post.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.Rocket.name,
			iconClass: 'text-violet-400',
			title: 'Agent operators',
			description:
				'Schedule tweets and threads from your agent through MCP. Stay visible on X while you ship product.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'X scheduling, answered',
	faqDescription: 'Setup, scheduling, media, threads, and automation questions for X on OpenQuok.',
	faqItems: [
		{
			title: 'How do I connect X to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Connect channel → X. Complete OAuth in the browser and OpenQuok stores the connection for scheduling and analytics. OpenQuok Cloud registers the X app for you. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(X_DOCS_PATH, 'X')}.`
		},
		{
			title: 'Can I schedule X posts with images or video?',
			description:
				`Yes. Attach up to four images or one video when composing an X post in OpenQuok. The post editor validates media rules before publish. Use one video or up to four images per tweet, not both. See ${faqLink(faqHrefDocs('platforms/media-rules'), 'media rules by platform')} and the ${faqLink(xLinks.photoEditor.toolChannel, 'X photo editor')}.`
		},
		{
			title: 'Does OpenQuok respect X character limits?',
			description:
				`Yes. Standard tweets use weighted counting (280, or 4000 when Verified is on the channel). Long-form articles use up to 100,000 characters of HTML when post type is article. Check the preview before scheduling. Tighten copy in the ${faqLink(xLinks.humanizer.toolChannel, 'X humanizer tool')} when you cross-post from longer networks.`
		},
		{
			title: 'Can I publish as an X long-form article?',
			description:
				`Yes. Set post type to article in X Settings. Write the body in the HTML editor. Add article title and choose draft or published on X. Optionally attach a cover image and inline pictures in the body. Articles accept images only on the media strip and cover — no video. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'X per-channel settings')} and ${faqLink(faqHrefDocs('public-api-providers/x'), 'X API settings')}.`
		},
		{
			title: 'Do X articles require X Premium?',
			description:
				`Yes. X only allows entitled Premium accounts to create and publish articles through the API. If publish fails with an article authorization error, reconnect a profile that has X Premium. Standard tweets and thread replies do not require article access. See ${faqLink(faqHrefDocs('public-api-providers/x'), 'X API settings')} and ${faqLink(publicFaqHref.cliX, 'X CLI examples')} for article payloads.`
		},
		{
			title: 'Which X settings can I control before publishing?',
			description:
				`For each scheduled tweet you can choose who can reply, post into an X community by URL, and flag Made with AI or Paid partnership. Set these in the composer or pass provider settings via the API. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'X per-channel settings')} and ${faqLink(faqHrefDocs('public-api-providers/x'), 'X API settings')}.`
		},
		{
			title: 'Can I schedule thread replies in advance?',
			description:
				`Yes. Add follow-up replies in the composer (or pass x.replies via the API or CLI). Each reply publishes as a quote-less reply after the delay you set once the root tweet goes live. See ${faqLink(publicFaqHref.cliX, 'X CLI examples')}.`
		},
		{
			title: 'Can another X account repost my scheduled post?',
			description:
				`Yes. Open channel Settings on the publishing X account, enable Add re-posters, select other connected X profiles in your workspace, and set a delay. OpenQuok publishes the root tweet first, then reposts from each acting account. X cross-account plugs repost — they do not post reply comments from another account. See ${faqLink(faqHrefDocs('automations/cross-account-plugs'), 'Cross-account plugs')} or ${faqLink(publicFaqHref.cliX, 'X CLI examples')} for crossAccountPlugs.`
		},
		{
			title: 'Can I cross-post from X to other channels?',
			description:
				`Yes. Compose once in OpenQuok and publish tailored versions to X, Threads, LinkedIn, Instagram, and other connected channels from one workflow. Per-platform captions, media rules, and character limits apply separately for each destination. Browse ${faqLink(publicFaqHref.channels, 'Supported channels')}.`
		},
		{
			title: 'Can OpenQuok auto-repost or plug high-performing X posts?',
			description:
				`Yes. Open channel Plugs and set a like threshold. Choose auto-repost or auto-plug with your promo reply text. OpenQuok checks published tweets automatically and reposts or replies when likes reach your threshold. You can also pick other connected X accounts to repost right after publish. See ${faqLink(faqHrefDocs('automations/internal-plugs'), 'internal plugs')} and ${faqLink(publicFaqHref.docsSchedulingRepeat, 'repeating a post')}.`
		},
		{
			title: 'What X analytics does OpenQuok track?',
			description:
				`OpenQuok pulls per-tweet metrics from the X API — impressions, likes, replies, reposts, quotes, and bookmarks — and aggregates account-level analytics for connected profiles. Per-post metrics appear once the post row is linked to a published tweet id. Use the ${faqLink(publicFaqHref.cliAnalytics, 'analytics CLI')} or workspace dashboard.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('X posts'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect X in our web dashboard',
				cliExamplesHref: publicFaqHref.cliX,
				cliExamplesLabel: 'X CLI examples',
				suffix:
					'Thread replies and X-specific settings can also be configured by asking agent in chat.'
			})
		},
		{
			title: 'Is X scheduling included in the free trial?',
			description: buildChannelFreeTrialFaqDescription({
				connectPhrase: 'Connect X in our web dashboard'
			})
		}
	],
	docsPath: X_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
