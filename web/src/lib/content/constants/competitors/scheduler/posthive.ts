import type { CompareFeatureCell, ComparePricingPlan, CompareProduct } from '$lib/content/constants/competitors/types';
import { COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING } from '$lib/content/constants/competitors/shared';
import type { PublicPricingCompareRowId } from '$lib/billing/constants/publicPricingCatalog';
import { icons } from '$data/icons';
import { buildSchedulerAlternativesLongForm } from '$lib/content/constants/competitors/buildCompareLongFormSections';

const POSTHIVE_ALTERNATIVES_LONG_FORM = buildSchedulerAlternativesLongForm(
	'Posthive',
	[
		'Posthive caps connected accounts from five to fifty on cloud tiers.',
		'Creator has no API, MCP, or X posting. Pro unlocks agent tooling.',
		'There is no multi-workspace isolation, kanban review, or directory launch extension.'
	],
	[
		'You want flat workspace pricing with CSV bulk import and drag-reschedule.',
		'Draft-first MCP and CLI on Pro fit agents that approve before publish.',
		'You prefer AGPL self-host with billing disabled for unlimited accounts.'
	]
);

const POSTHIVE_PRICING_PLANS: ComparePricingPlan[] = [
	{
		name: 'Self-host',
		monthlyPrice: 0,
		tagline: 'Best when you run the AGPL stack on your own infrastructure',
		footnote:
			'No Posthive software fee · you provide Postgres, Redis, and OAuth apps · set ENABLE_BILLING=false to unlock all features'
	},
	{
		name: 'Creator',
		monthlyPrice: 9,
		tagline: 'Best for solo creators scheduling on a handful of accounts',
		footnote: '5 connected accounts · 400 posts/month · 14-day trial: 3 accounts, 30 posts'
	},
	{
		name: 'Pro',
		monthlyPrice: 29,
		tagline: 'Best for growth-focused creators who need API, MCP, and unlimited volume',
		footnote: '15 connected accounts · unlimited posts · API, MCP, webhooks · X posting (100/mo, no links)'
	},
	{
		name: 'Team',
		monthlyPrice: 49,
		tagline: 'Best for agencies that need more accounts and seats',
		footnote: '50 connected accounts · 4 team members · unlimited posts · API, MCP, and webhooks'
	}
];

const POSTHIVE_CHANNELS = [
	'Bluesky',
	'Facebook',
	'Instagram',
	'LinkedIn',
	'Threads',
	'TikTok',
	'X',
	'YouTube',
	'YouTube Shorts'
];

const POSTHIVE_FEATURE_SUPPORT: Partial<Record<PublicPricingCompareRowId, CompareFeatureCell>> = {
	workspaces: { kind: 'excluded' },
	channels: { kind: 'text', text: '3 trial · 5–50 connected accounts on cloud' },
	posts_per_month: { kind: 'text', text: '30 on trial · 400 on Creator · unlimited on Pro+' },
	team_members: { kind: 'text', text: '1 on Creator · 2 on Pro · 4 on Team' },
	ai_writer: { kind: 'text', text: 'AI caption assist in composer' },
	ai_summarizer: { kind: 'excluded' },
	share_post_preview: { kind: 'included' },
	official_api: { kind: 'included' },
	public_api: { kind: 'text', text: 'REST API on Pro/Team' },
	oauth_apps: { kind: 'excluded' },
	mcp_server: { kind: 'text', text: 'posthive-mcp on Pro/Team' },
	cloud_storage: { kind: 'text', text: 'Content + media libraries (plan limits)' },
	multi_channel_publishing: { kind: 'included' },
	agent_integrations: { kind: 'text', text: 'REST API, posthive-cli, and MCP (Pro+)' },
	analytics: { kind: 'excluded' },
	photo_editor: { kind: 'excluded' },
	skill_builder: { kind: 'excluded' },
	calendar_views: { kind: 'included' },
	kanban_views: { kind: 'excluded' },
	file_manager: { kind: 'included' },
	repeated_posts: { kind: 'included' },
	reusable_templates: { kind: 'included' },
	reusable_signatures: { kind: 'excluded' },
	smart_filter: { kind: 'excluded' },
	post_delays: { kind: 'included' },
	post_comments: { kind: 'included' },
	cross_posting: { kind: 'included' },
	internal_plugs: { kind: 'excluded' },
	cross_account_plugs: { kind: 'excluded' },
	global_plugs: { kind: 'excluded' },
	group_management: { kind: 'text', text: 'Account groups in compose' },
	dark_light_mode: { kind: 'included' },
	community: { kind: 'excluded' }
};

export const posthiveCompareProduct: CompareProduct = {
	slug: 'posthive',
	categories: COMPARE_PRODUCT_CATEGORIES_SOCIAL_SCHEDULING,
	name: 'Posthive',
	icon: icons.Posthive.name,
	tagline: 'Open-source agentic scheduler with flat plans and optional self-host',
	overview:
		'Posthive schedules posts across major social networks from one composer. It ships CSV bulk import, first-comment automation, and draft-first MCP and CLI on paid tiers. You can self-host under AGPL or use hosted flat pricing.',
	pricingPlans: POSTHIVE_PRICING_PLANS,
	channels: POSTHIVE_CHANNELS,
	featureSupport: POSTHIVE_FEATURE_SUPPORT,
	alternativesLongForm: POSTHIVE_ALTERNATIVES_LONG_FORM,
	comparison: {
		headline: 'draft-first agentic scheduling',
		notAnother: 'credit-metered API-only wrapper',
		builtFor: 'creators and small teams who want one calendar, MCP drafts, and AGPL self-host',
		positioningWhenLeft:
			'combines multi-platform compose, drag-reschedule, bundled agent CLI and MCP, and optional self-host without per-seat billing',
		talkingPoints: {
			agent_workflow: {
				strength: 'posthive-cli and posthive-mcp create drafts by default so you approve before anything publishes',
				weakness:
					'Agent tools need Pro or Team — Creator has no API or MCP; drafts live in one account, not isolated agent workspaces'
			},
			pricing_model: {
				strength: 'Flat monthly plans from $9 with self-host at $0 software fee when you run your own stack',
				weakness: 'Connected-account caps from five to fifty on cloud unless you self-host with billing disabled'
			},
			workspace_isolation: {
				strength: 'Account groups speed up compose when you pick the same network set each time',
				weakness: 'Account groups are presets — not separate workspaces with their own MCP endpoints and OAuth apps'
			},
			product_focus: {
				strength: 'Strong CSV bulk scheduling, per-platform overrides, and first-comment automation in one calendar',
				weakness: 'Focused scheduler — no kanban review, directory launch autofill, or unlimited in-product AI writer'
			},
			programmatic_access: {
				strength: 'REST API, webhooks, CLI, and MCP on Pro and Team with revocable API keys',
				weakness: 'API and MCP are account-scoped — not per-workspace keys or third-party OAuth apps for agents'
			},
			publishing_control: {
				strength: 'Draft-first agent flow and dry-run mode reduce surprise publishes from automation',
				weakness: 'No kanban or multi-stage approval queue beyond draft vs scheduled in the product calendar'
			}
		}
	}
};