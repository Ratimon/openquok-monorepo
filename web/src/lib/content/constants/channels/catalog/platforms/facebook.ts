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

const FACEBOOK_DOCS_PATH = '/docs/social-integration/facebook';
const facebookLinks = buildChannelLandingFaqLinks('facebook', FACEBOOK_DOCS_PATH);

export const facebookChannel = {
	slug: 'facebook',
	platformId: 'facebook',
	platformLabel: 'Facebook',
	icon: icons.FacebookGlyph.name,
	heroTitle: 'Schedule Facebook posts, Reels, Stories, and follow-up comments',
	heroDescription:
		'Keep your Facebook Page active without living in Meta Business Suite. Queue feed posts, photos, Reels, Stories, and follow-up comments from the OpenQuok calendar or your agents. You approve every post before publish.',
	metaTitle: 'Facebook Page Post, Reel & Story Scheduler',
	metaDescription:
		'Schedule Facebook Page posts, Reels, Stories, and follow-up comments with OpenQuok. Queue from the calendar or API. Publish through Meta’s official API. Approve every post before it goes live.',
	hubDescription:
		'Page feed posts, MP4 Reels, Stories, link-preview cards, and scheduled follow-up comments. Built for Facebook Pages, not personal profiles.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'Facebook post scheduler',
		'Facebook Reel scheduler',
		'Facebook Story scheduler',
		'Facebook Page scheduling',
		'schedule Facebook posts',
		'schedule Facebook Reels',
		'Facebook content calendar',
		'Meta Graph API scheduler',
		...buildChannelMcpSeoKeywords('Facebook')
	],
	featureSections: [
		{
			subtitle: 'Plan weeks ahead',
			title: 'Queue Facebook posts, schedule Reels in bulk, weeks ahead',
			description:
				'Batch feed posts, carousels, and MP4 Reels onto your calendar for days or weeks ahead. Your Page stays active. Compose by hand or pipe drafts in from an agent.',
			bentoId: 'facebook-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Reels and link previews',
			title: 'Publish Reels from MP4, schedule follow-up comments, add link previews',
			description:
				'Upload one MP4. OpenQuok publishes it as a Reel on your Page. Add a URL on text posts for link-preview cards. Queue follow-up comments with delays. Do this in one composer draft.',
			bentoId: 'facebook-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'Page settings',
			title: 'Pick feed, Reel, or Story, add link previews, and AI disclosure labeling',
			description:
				'Choose feed, Reel, or Story before you schedule. Add an embedded URL on text-only posts. Flag AI-generated or AI-edited content so Meta can apply the Page “AI info” self-disclosure after publish.',
			bentoId: 'facebook-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'See what works',
			title: 'See what resonates on your Page, track impressions and clicks, double down on winners',
			description:
				'Facebook Page analytics—Trends summary totals and per-Page cards for impressions, engagement, and video views. Then schedule more of what already works.',
			bentoId: 'facebook-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'For Facebook Page owners',
	audienceTitle: 'Who schedules Facebook with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Page owners',
			description:
				'Schedule Page posts, Reels, and Stories on one calendar. You approve before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'Marketing teams',
			description:
				'Batch weeks of Page content. Review every draft before it goes live.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnRobot.name,
			iconClass: 'text-emerald-400',
			title: 'Agencies',
			description:
				'Manage many Pages in one workspace. Schedule at scale and track insights per brand.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Facebook scheduling, answered',
	faqDescription:
		'Answers about connecting a Facebook Page, scheduling posts and Reels, Stories, and follow-up comments with OpenQuok.',
	faqItems: [
		{
			title: 'How do I connect my Facebook Page to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Connect channel → Facebook Page. Complete Meta OAuth and pick the Page you manage. OpenQuok Cloud registers the Meta app for you. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(FACEBOOK_DOCS_PATH, 'Facebook')}.`
		},
		buildMetaBusinessVerificationChannelFaqItem('your Facebook Page'),
		{
			title: 'Can I connect my personal Facebook profile?',
			description:
				`No. OpenQuok connects to Facebook Pages you manage, not personal profiles. Meta's Graph API supports third-party publishing to Pages — not scheduling to individual user timelines. Use a Facebook Page for your brand, business, or creator presence. See ${faqLink(publicFaqHref.connectChannelsGuide, 'connect channels guide')} and ${faqLink(faqHrefDocs('platforms/connect-rules'), 'platform connect rules')}.`
		},
		{
			title: 'Can OpenQuok post to Facebook Groups?',
			description:
				`No. OpenQuok publishes to Facebook Pages you manage via the Graph API. Meta deprecated public Group publishing APIs; Page posting is the supported path for businesses and creators. See ${faqLink(faqHrefDocs('platforms/connect-rules'), 'platform connect rules')}.`
		},
		{
			title: 'How do I publish Facebook Reels from OpenQuok?',
			description:
				`Attach a single MP4 when composing a Facebook Page post. OpenQuok uploads it through Meta’s Page video API; Facebook surfaces eligible uploads as Reels on your Page. Caption text becomes the video description. Size cover art in the ${faqLink(facebookLinks.photoEditor.toolChannel, 'Facebook photo editor')} before you attach media.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('Facebook posts'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect a Facebook Page in our web dashboard',
				cliExamplesHref: publicFaqHref.cliFacebook,
				cliExamplesLabel: 'Facebook CLI examples',
				suffix: 'Pass facebook.replies for follow-up comments on scheduled posts and Reels.'
			})
		},
		{
			title: 'Does OpenQuok support link previews on Facebook?',
			description:
				`Yes. When you include a URL in a text-only Facebook Page post, OpenQuok passes link-preview settings supported by the integration so shared links render with the right metadata. Link URLs are ignored when photos or video are attached. See ${faqLink(faqHrefDocs('public-api-providers/facebook'), 'Facebook API settings')} and ${faqLink(publicFaqHref.cliFacebook, 'Facebook CLI examples')}.`
		},
		{
			title: 'Can I add an AI disclosure label to Facebook Page posts?',
			description:
				`Yes. Turn on AI disclosure in Facebook settings in the composer, or pass is_ai_generated or facebook.isAiGenerated via the API or CLI. OpenQuok applies Meta’s self-disclosure on feed posts and Reels after publish (Graph API v27+). Meta may still require disclosure for photorealistic AI video or realistic AI audio before you share — the toggle is not available for Stories. See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'Facebook per-channel settings')} and ${faqLink(faqHrefDocs('public-api-providers/facebook'), 'Facebook API settings')}.`
		},
		{
			title: 'Does Meta require an AI label on Facebook Reels and Page posts?',
			description:
				`Meta requires you to label photorealistic AI video and realistic-sounding AI audio before you share. Optional self-disclosure covers other AI-generated or AI-edited Page content. OpenQuok sets the API flag when you enable AI disclosure in settings; Meta may also add “AI info” from file signals on images. See ${faqLink(faqHrefDocs('public-api-providers/facebook'), 'Facebook API settings')} and ${faqLink('/channels/tiktok', 'TikTok scheduling')} for AI disclosure on another short-form channel.`
		},
		{
			title: 'Can I schedule follow-up comments on Facebook?',
			description:
				`Yes. Add follow-up comments in the composer (or pass facebook.replies via the API or CLI). Each comment publishes as text or with one image after the delay you set once the main post goes live. See the ${faqLink(faqHrefDocs('creating-posts/threads-and-comments'), 'follow-up comments guide')}.`
		},
		{
			title: 'Does OpenQuok support Facebook Stories?',
			description:
				`Yes. Set post type to Story in the composer or pass ${faqLink(faqHrefDocs('cli-examples/facebook'), 'post_type: story')} via the API or CLI. Attach at least one image or MP4. Each attachment publishes as its own Story on your Page. Link URLs and follow-up comments do not apply to Stories.`
		},
		{
			title: 'Is there a free trial for Facebook scheduling?',
			description: buildChannelFreeTrialFaqDescription({
				connectPhrase: 'Connect a Facebook Page in our web dashboard',
				activityPhrase: 'schedule posts and Reels, and explore API access'
			})
		}
	],
	docsPath: FACEBOOK_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
