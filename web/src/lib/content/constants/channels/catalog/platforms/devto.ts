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

const DEVTO_DOCS_PATH = '/docs/social-integration/devto';
const devtoLinks = buildChannelLandingFaqLinks('devto', DEVTO_DOCS_PATH);

export const devtoChannel = {
	slug: 'devto',
	platformId: 'devto',
	platformLabel: 'Dev.to',
	icon: icons.DevtoGlyph.name,
	heroTitle: 'Schedule Dev.to posts, tags, and series you approve',
	heroDescription:
		'Paste your DEV Community API key. Queue markdown articles on the calendar. Set title, tags, series, cover, organization, and canonical URL. Choose draft or publish on Dev.to when OpenQuok runs at the scheduled time. Approve on the kanban board first.',
	metaTitle: 'Dev.to Scheduler — Schedule Posts, Tags, and Series',
	metaDescription:
		'Schedule Dev.to posts, tags, and series with OpenQuok. Connect with an API key. Queue markdown articles with cover, organization, and canonical URL. Track Dev.to analytics. Publish from the dashboard, public API, or CLI.',
	hubDescription:
		'Schedule Dev.to posts with tags and series. Add cover, organization, and canonical URL. Track page views, reactions, and comments.',
	keywords: [
		...SHARED_CHANNEL_SEO_KEYWORDS,
		'schedule Dev.to posts',
		'schedule Dev.to series',
		'Dev.to analytics',
		'DEV Community series',
		'Dev.to scheduler',
		'schedule Dev.to articles',
		'Dev.to content calendar',
		'DEV Community scheduler',
		'DEV Community API key',
		'technical blog scheduler',
		'markdown article scheduler',
		'canonical URL syndication',
		...buildChannelMcpSeoKeywords('Dev.to')
	],
	featureSections: [
		{
			subtitle: 'Bulk scheduling',
			title: 'Queue Dev.to posts with tags and series, batch drafts weeks ahead',
			description:
				'Technical writing stalls when drafts sit unpublished. Put articles on the OpenQuok calendar with tags and series set. Review agent and human drafts on the kanban board. Move them to Scheduled when ready.',
			bentoId: 'devto-bulk-scheduling',
			mediaOnRight: true
		},
		{
			subtitle: 'Post editor',
			title: 'Write markdown on the calendar, save as draft on Dev.to, or publish immediately',
			description:
				'Write the body as markdown in the usual editor. Preview formatting. In Settings, pick Save as draft on Dev.to or Publish immediately. Schedule onto the calendar. Review OpenQuok drafts on the kanban board before the due time.',
			bentoId: 'devto-post-editor',
			mediaOnRight: false
		},
		{
			subtitle: 'Article settings',
			title: 'Craft tags and series, tune cover, canonical URL, and article status',
			description:
				'Tune Dev.to settings per article. Set title, up to four tags, series name, optional cover (1000×420), organization, and canonical URL for syndication. Article status controls whether the scheduled run goes live in Dev.to feeds or saves a Dev.to draft you finish in the editor.',
			bentoId: 'devto-settings',
			mediaOnRight: true
		},
		{
			subtitle: 'Dev.to insights',
			title: 'See what resonates on Dev.to, track views and reactions, and iterate',
			description:
				'Dev.to analytics—Trends summary totals and per-account page views, reactions, and comments (7, 30, or 90 days). Then schedule more of what already works.',
			bentoId: 'devto-insights',
			mediaOnRight: false
		}
	],
	audienceSubtitle: 'Built for technical writers',
	audienceTitle: 'Who schedules Dev.to with OpenQuok?',
	audienceCards: [
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			iconClass: 'text-lime-400',
			title: 'Engineers & indie hackers',
			description:
				'Ship changelogs and tutorials from the calendar, not the Dev.to editor.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnHouse.name,
			iconClass: 'text-rose-400',
			title: 'Developer relations',
			description:
				'Batch docs and release notes with tags, series, and covers. Review on kanban before publish.',
			containerClass: 'h-full min-h-[18rem]'
		},
		{
			iconName: icons.CustomizedDrawnRobot.name,
			iconClass: 'text-emerald-400',
			title: 'Agencies & technical blogs',
			description:
				'Connect client accounts with an API key. Pipe markdown drafts via API or MCP.',
			containerClass: 'h-full min-h-[18rem]'
		}
	],
	faqSubtitle: 'Frequently asked questions',
	faqTitle: 'Dev.to posts, tags, series, and analytics',
	faqDescription:
		'API-key connect, markdown bodies, tags, series, cover images, canonical URLs, and analytics — what OpenQuok supports for Dev.to today.',
	faqItems: [
		{
			title: 'How do I connect Dev.to to OpenQuok?',
			description:
				`${faqLink(publicFaqHref.signUp, 'Sign up for free')}, open a workspace, and choose Add Channel → Dev.to. Paste an API key from DEV Settings → Extensions. OpenQuok keeps the key on the server so it can publish for you; list and connect APIs never return it. Treat the key like a password — if it leaks, rotate it in DEV Settings and reconnect. See the ${faqLink(publicFaqHref.connectChannelsGuide, 'connect channels guide')}. For self-hosted deployments, see the ${faqLinkSelfHostChannelSetup(DEVTO_DOCS_PATH, 'Dev.to')}.`
		},
		{
			title: 'Do I write the article body as markdown?',
			description:
				`Yes. Use our post editor — the body is sent as markdown. Title, tags, cover, organization, series, and canonical URL live in Dev.to settings, not in a separate markdown editor. See ${faqLink(faqHrefDocs('creating-posts/writing-the-post'), 'editor by platform')} and ${faqLink(faqHrefDocs('public-api-providers/devto'), 'Dev.to API settings')}.`
		},
		{
			title: 'How many tags can I set on a scheduled article?',
			description:
				`Dev.to allows at most four tags. OpenQuok loads tag suggestions from the connected account when available, or you can type names freely. Title must be at least two characters before you can schedule. See ${faqLink(faqHrefDocs('public-api-providers/devto'), 'Dev.to API settings')} and ${faqLink(publicFaqHref.cliDevto, 'Dev.to CLI examples')}.`
		},
		{
			title: 'Can I set a cover image and organization?',
			description:
				`Yes. Attach an optional cover (recommended 1000×420) from the media library, and pick an organization if your account publishes for one. Personal profile is the default when no organization is selected. Design covers in the ${faqLink(devtoLinks.photoEditor.toolChannel, 'Dev.to photo editor')}.`
		},
		{
			title: 'Can I add an article to a Dev.to series?',
			description:
				`Yes. Enter a free-text series name in Dev.to settings (or pass series in providerSettings). Dev.to creates the series if it does not already exist. See ${faqLink(faqHrefDocs('public-api-providers/devto'), 'Dev.to API settings')}.`
		},
		{
			title: 'Can I syndicate a post that already lives on my site?',
			description:
				`Yes. Set Canonical URL in Dev.to settings (or pass canonical in providerSettings). OpenQuok sends that URL with the article so Dev.to can point at the original. See ${faqLink(faqHrefDocs('public-api-providers/devto'), 'Dev.to API settings')} and ${faqLink(publicFaqHref.cliDevto, 'Dev.to CLI examples')}.`
		},
		{
			title: 'Can I schedule a draft on Dev.to?',
			description:
				`Yes. Set Article status to Save as draft on Dev.to in Settings (or pass article_status: draft in provider settings). Keep the post scheduled with a due time — OpenQuok draft in the composer only holds the row in your workspace. At the scheduled time OpenQuok creates the article as a Dev.to draft, not in public feeds. Open the release link to edit or publish on Dev.to. Omit article_status to publish live (default). See ${faqLink(faqHrefDocs('platforms/per-channel-settings'), 'per-channel settings')}, ${faqLink(faqHrefDocs('public-api-providers/devto'), 'Dev.to API settings')}, and ${faqLink(publicFaqHref.cliDevto, 'Dev.to CLI examples')}.`
		},
		{
			title: buildChannelProgrammaticSchedulingFaqTitle('Dev.to articles'),
			description: buildChannelProgrammaticSchedulingFaqDescription({
				connectPhrase: 'Connect Dev.to in our web dashboard with an API key',
				cliExamplesHref: publicFaqHref.cliDevto,
				cliExamplesLabel: 'Dev.to CLI examples',
				suffix: 'Pass title, tags, series, cover, canonical URL, and article_status in provider settings.'
			})
		},
		{
			title: 'Does OpenQuok show Dev.to analytics?',
			description:
				`Yes. Workspace analytics show account-level page views, reactions, and comments over 7, 30, or 90 days, plus per-article insights once the article is live on Dev.to. Dev.to-side drafts return empty per-post metrics until you publish in Dev.to feeds. Follow-up comments on Dev.to articles are not supported today. Pull metrics from the ${faqLink(publicFaqHref.cliAnalytics, 'analytics CLI')}.`
		},
		{
			title: 'Is there a free trial for Dev.to scheduling?',
			description: buildChannelFreeTrialFaqDescription({
				connectPhrase: 'Connect Dev.to in our web dashboard with an API key',
				activityPhrase: 'schedule articles, and explore API access'
			})
		}
	],
	docsPath: DEVTO_DOCS_PATH,
	available: true
} satisfies PublicChannelLandingPageViewModel;
