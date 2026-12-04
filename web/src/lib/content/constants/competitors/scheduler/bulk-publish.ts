import type { CompareFeatureCell, ComparePricingPlan, CompareProduct } from '$lib/content/constants/competitors/types';
import { COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING } from '$lib/content/constants/competitors/shared';
import type { PublicPricingCompareRowId } from '$lib/billing/constants/publicPricingCatalog';
import { icons } from '$data/icons';
import { buildSchedulerAlternativesLongForm } from '$lib/content/constants/competitors/buildCompareLongFormSections';

const BULKPUBLISH_ALTERNATIVES_LONG_FORM = buildSchedulerAlternativesLongForm(
	'BulkPublish',
	[
		'Free caps you at three channels and one post per day on non-X networks.',
		'Inbox, approvals, and repeat posts need Pro or Business.',
		'X posts use allowances or pay-as-you-go credits on every plan.'
	],
	[
		'You want flat Pro pricing with many bundled channels and CSV bulk compose.',
		'You need client review links, organizations, and a social inbox in one dashboard.',
		'You want REST API and hosted MCP on the free tier for agent workflows.'
	]
);

const BULKPUBLISH_PRICING_PLANS: ComparePricingPlan[] = [
	{
		name: 'Free',
		monthlyPrice: 0,
		tagline: 'Best for individuals testing scheduling on three channels',
		footnote:
			'3 channels (1 per platform) · 30 posts/mo to every channel except X · 3 scheduled posts · API 10 req/day'
	},
	{
		name: 'Pro',
		monthlyPrice: 14,
		tagline: 'Best for creators and small teams that need inbox, approvals, and API volume',
		footnote:
			'From $11.19/mo on annual billing · 30 channels · ~900 posts/mo (excl. X) · 3 team seats · lower on annual lock-in'
	},
	{
		name: 'Business',
		monthlyPrice: 40,
		tagline: 'Best for agencies managing many brands with unlimited repeats and higher API limits',
		footnote:
			'From $31.99/mo on annual billing · 75 channels · unlimited posts (excl. X) · 10 team seats · extra channels $2.99/mo each'
	}
];

const BULKPUBLISH_CHANNELS = [
	'Bluesky',
	'Discord',
	'Facebook',
	'Google Business Profile',
	'Instagram',
	'LinkedIn',
	'Mastodon',
	'Pinterest',
	'Snapchat',
	'Telegram',
	'Threads',
	'TikTok',
	'Tumblr',
	'X',
	'YouTube'
];

const BULKPUBLISH_FEATURE_SUPPORT: Partial<Record<PublicPricingCompareRowId, CompareFeatureCell>> = {
	workspaces: { kind: 'text', text: '1 org Free · 3 Pro · 10 Business' },
	channels: {
		kind: 'text',
		text: 'Bundled slots per plan · +$2.99/mo extra channel'
	},
	posts_per_month: {
		kind: 'text',
		text: '30/mo Free · ~900/mo Pro · unlimited Business (X separate)'
	},
	team_members: { kind: 'text', text: 'Solo on Free · 3 on Pro · 10 on Business' },
	ai_writer: { kind: 'text', text: 'AI captions with monthly allowance + credits' },
	ai_summarizer: { kind: 'excluded' },
	share_post_preview: { kind: 'included' },
	official_api: { kind: 'included' },
	public_api: { kind: 'text', text: 'REST API on all plans (rate limits by tier)' },
	oauth_apps: { kind: 'text', text: 'OAuth 2.1 apps for user-connected workspaces' },
	mcp_server: { kind: 'included' },
	cloud_storage: { kind: 'text', text: '100 MB Free · 2 GB Pro · 10 GB Business' },
	multi_channel_publishing: { kind: 'included' },
	agent_integrations: {
		kind: 'text',
		text: 'Hosted MCP · Zapier · Make · n8n · Claude · ChatGPT'
	},
	analytics: { kind: 'included' },
	photo_editor: { kind: 'excluded' },
	skill_builder: { kind: 'excluded' },
	calendar_views: { kind: 'included' },
	kanban_views: { kind: 'excluded' },
	file_manager: { kind: 'included' },
	repeated_posts: { kind: 'text', text: 'Pro (10) · unlimited on Business' },
	reusable_templates: { kind: 'included' },
	reusable_signatures: { kind: 'excluded' },
	smart_filter: { kind: 'text', text: 'Labels and filters' },
	post_delays: { kind: 'text', text: 'Time zone scheduling and queue slots' },
	post_comments: { kind: 'included' },
	cross_posting: { kind: 'included' },
	internal_plugs: { kind: 'excluded' },
	cross_account_plugs: { kind: 'excluded' },
	global_plugs: { kind: 'excluded' },
	group_management: { kind: 'text', text: 'Channel sets' },
	dark_light_mode: { kind: 'included' },
	community: { kind: 'excluded' }
};

export const bulkPublishCompareProduct: CompareProduct = {
	slug: 'bulk-publish',
	categories: COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING,
	name: 'BulkPublish',
	icon: icons.BulkPublish.name,
	tagline: 'Calendar scheduler with bulk compose, agencies, and API on every plan',
	overview:
		'BulkPublish schedules posts to fifteen social networks from one dashboard. It has bulk compose, CSV import, analytics, and a REST API on the free plan. Pro adds inbox, approvals, and client links.',
	pricingPlans: BULKPUBLISH_PRICING_PLANS,
	channels: BULKPUBLISH_CHANNELS,
	featureSupport: BULKPUBLISH_FEATURE_SUPPORT,
	alternativesLongForm: BULKPUBLISH_ALTERNATIVES_LONG_FORM,
	comparison: {
		headline: 'bulk compose and agency-ready scheduling',
		notAnother: 'bulk compose tab',
		builtFor: 'creators and agencies who want CSV batches, client links, and API access on every plan',
		positioningWhenLeft:
			'keeps flat Pro and Business bundles, bulk CSV scheduling, client review links, and hosted MCP in one dashboard',
		talkingPoints: {
			agent_workflow: {
				strength:
					'Hosted MCP plus Zapier, Make, and n8n connect AI assistants to compose and schedule on every plan',
				weakness:
					'Agent tools focus on BulkPublish’s API — no OpenQuok-style workspace skills or directory autofill extension'
			},
			pricing_model: {
				strength: 'Free tier with real API publishing and annual Pro lock-in below many per-channel tools',
				weakness: 'Extra channel slots cost $2.99/mo each after bundled plan limits'
			},
			workspace_isolation: {
				strength: 'Organizations separate brands with roles, approvals, and client connect links',
				weakness: 'Organizations group accounts — not isolated self-host workspaces with separate agent tokens'
			},
			product_focus: {
				strength: 'Bulk Compose, CSV import, RSS, social inbox, and PDF reports on paid tiers',
				weakness: 'No global plugs, cross-account automation, or open-source self-host path'
			},
			programmatic_access: {
				strength: 'REST API, SDKs, and hosted MCP on Free with higher limits on Pro and Business',
				weakness: 'Free API caps at 10 requests per day — heavy automation needs a paid tier'
			},
			publishing_control: {
				strength: 'Post approvals and client review links on Pro and Business',
				weakness: 'Free plan has no approvals, inbox, or client review links'
			}
		}
	}
};