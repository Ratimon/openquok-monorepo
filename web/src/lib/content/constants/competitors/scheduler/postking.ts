import type { CompareFeatureCell, ComparePricingPlan, CompareProduct } from '$lib/content/constants/competitors/types';
import { COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING } from '$lib/content/constants/competitors/shared';
import type { PublicPricingCompareRowId } from '$lib/billing/constants/publicPricingCatalog';
import { icons } from '$data/icons';
import { buildSchedulerAlternativesLongForm } from '$lib/content/constants/competitors/buildCompareLongFormSections';

const POSTKING_ALTERNATIVES_LONG_FORM = buildSchedulerAlternativesLongForm(
	'PostKing',
	[
		'PostKing bundles SEO, blogs, and social into one credit pool per brand.',
		'You work inside PostKing brands, not isolated workspaces with per-client MCP endpoints.',
		'Output caps come from weekly post quotas and monthly article limits on each plan.'
	],
	[
		'You want search-gap research, blog drafts, and landing pages in the same voice tool.',
		'You drive publishing from Claude or ChatGPT through the hosted PostKing MCP connector.',
		'You accept credit-based generation instead of a flat cross-channel scheduling workspace.'
	]
);

const POSTKING_PRICING_PLANS: ComparePricingPlan[] = [
	{
		name: 'Starter',
		monthlyPrice: 24.99,
		tagline: 'Best for founders who need weekly social output plus a few articles and pages',
		footnote:
			'25 social posts/week · 6 blog articles/mo · 2 landing pages/mo · 2 brands · 1 seat · 7-day trial'
	},
	{
		name: 'Growth',
		monthlyPrice: 79.99,
		tagline: 'Best for teams that publish across more brands with MCP, CLI, and Agent API access',
		footnote:
			'75 social posts/week · 20 articles/mo · 6 landing pages/mo · up to 8 brands · 2 seats · annual billing saves 20%'
	},
	{
		name: 'Done For You',
		monthlyPrice: 250,
		tagline: 'Best when you want a senior marketer to run strategy and execution',
		footnote: 'From $250/mo after a 45-minute consult · full platform included'
	}
];

const POSTKING_CHANNELS = ['Facebook', 'Instagram', 'LinkedIn', 'Threads', 'X'];

const POSTKING_FEATURE_SUPPORT: Partial<Record<PublicPricingCompareRowId, CompareFeatureCell>> = {
	workspaces: { kind: 'text', text: '2 brands on Starter · up to 8 on Growth' },
	channels: { kind: 'text', text: 'LinkedIn, X, Instagram, Threads, Facebook per brand' },
	posts_per_month: { kind: 'text', text: 'Credit pool · 25–75 social posts/week by plan' },
	team_members: { kind: 'text', text: '1 seat on Starter · 2 included on Growth' },
	ai_writer: { kind: 'included' },
	ai_summarizer: { kind: 'included' },
	share_post_preview: { kind: 'included' },
	official_api: { kind: 'text', text: 'No Info' },
	public_api: { kind: 'text', text: 'Agent REST API (Growth+ · pk_live keys)' },
	oauth_apps: { kind: 'excluded' },
	mcp_server: { kind: 'included' },
	cloud_storage: { kind: 'text', text: 'Visual library · AI image generation (credits)' },
	multi_channel_publishing: { kind: 'included' },
	agent_integrations: { kind: 'text', text: 'Hosted MCP (OAuth) · CLI · browser extension' },
	analytics: { kind: 'text', text: 'Performance tracking · Search Console import' },
	photo_editor: { kind: 'text', text: 'AI images · carousels · branded templates' },
	skill_builder: { kind: 'excluded' },
	calendar_views: { kind: 'included' },
	kanban_views: { kind: 'excluded' },
	file_manager: { kind: 'included' },
	repeated_posts: { kind: 'excluded' },
	reusable_templates: { kind: 'included' },
	reusable_signatures: { kind: 'excluded' },
	smart_filter: { kind: 'excluded' },
	post_delays: { kind: 'included' },
	post_comments: { kind: 'excluded' },
	cross_posting: { kind: 'included' },
	internal_plugs: { kind: 'excluded' },
	cross_account_plugs: { kind: 'excluded' },
	global_plugs: { kind: 'excluded' },
	group_management: { kind: 'excluded' },
	dark_light_mode: { kind: 'included' },
	community: { kind: 'excluded' }
};

export const postkingCompareProduct: CompareProduct = {
	slug: 'postking',
	categories: COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING,
	name: 'PostKing',
	icon: icons.PostKing.name,
	tagline: 'SEO, blogs, and social content generated in your brand voice',
	overview:
		'PostKing is a hosted marketing platform for brands and agencies. It finds search gaps, drafts blogs and landing pages, and schedules social posts. You approve output before it publishes.',
	pricingPlans: POSTKING_PRICING_PLANS,
	channels: POSTKING_CHANNELS,
	featureSupport: POSTKING_FEATURE_SUPPORT,
	alternativesLongForm: POSTKING_ALTERNATIVES_LONG_FORM,
	comparison: {
		headline: 'voice-first SEO and social generation',
		notAnother: 'credit-metered content factory',
		builtFor: 'marketers who want keyword research, long-form pages, and social from one assistant-driven account',
		positioningWhenLeft:
			'combines search-gap research, blog and landing-page drafts, and five-network scheduling behind brand voices and a hosted MCP connector',
		talkingPoints: {
			agent_workflow: {
				strength:
					'Hosted MCP at mcp.postking.app with OAuth — Claude, ChatGPT, and Cursor can draft and schedule without a local install',
				weakness:
					'Credits meter every generation — agents can burn your monthly pool before human review catches mistakes'
			},
			pricing_model: {
				strength: 'Predictable Starter and Growth tiers with listed weekly social and monthly article caps',
				weakness:
					'Credit pools tie social, blogs, and pages together — busy SEO months can leave less room for channel scheduling'
			},
			workspace_isolation: {
				strength: 'Multiple brands and domain slots on paid tiers for agencies juggling a few clients',
				weakness:
					'Brand buckets inside one PostKing login — not separate workspaces with their own API keys, MCP servers, and channel groups'
			},
			product_focus: {
				strength: 'End-to-end SEO: keyword gaps, articles, landing pages, plus LinkedIn-to-Facebook social scheduling',
				weakness:
					'Heavy on generated copy and site publishing — lighter on review-first kanban scheduling across many networks'
			},
			programmatic_access: {
				strength: 'OAuth MCP connector plus Agent REST API and CLI on Growth for scripted publish flows',
				weakness: 'Account- and brand-scoped keys — not workspace-level Public API and MCP per organization like OpenQuok'
			},
			publishing_control: {
				strength: 'Dashboard calendar and draft approval before posts and pages go live',
				weakness:
					'No kanban lanes or cross-account plugs — scheduling control lives inside PostKing brands, not multi-workspace approval boards'
			}
		}
	}
};