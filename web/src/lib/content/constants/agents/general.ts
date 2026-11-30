import { icons } from '$data/icons';

import type {
	FeaturesAnimatedModel,
	PublicAgentOpportunitiesPreviewSection
} from '$lib/content/constants/agents/types';

export const DEFAULT_LLM_MODELS: FeaturesAnimatedModel[] = [
	{
		name: 'GPT-6.1 Terra',
		provider: 'OpenAI',
		description:
			'Terra-tier GPT — fast visual reasoning, precise computer use, tool calling, and clear natural writing when agents route through the OpenAI API.',
		iconName: icons.ChatGPT.name,
		containerClass: 'bg-neutral-900',
		iconClass: 'size-14 text-white'
	},
	{
		name: 'Claude Fable 5.2',
		provider: 'Anthropic',
		description:
			'Top Fable-tier Claude for demanding reasoning, long-horizon agentic coding, and careful judgment on complex multi-step work.',
		iconName: icons.Claude.name,
		containerClass: 'bg-[#FCF2EE]',
		iconClass: 'size-14'
	},
	{
		name: 'Gemini 4 Neon',
		provider: 'Google',
		description:
			'Frontier Gemini 4 reasoning — multimodal agent workflows, deep context, and fast end-to-end completion across coding and knowledge tasks.',
		iconName: icons.Gemini.name,
		containerClass: 'bg-white',
		iconClass: 'size-14'
	},
	{
		name: 'Local models',
		provider: 'Ollama & self-hosted',
		description:
			'Run Llama, Mistral, DeepSeek, or other open weights on your own hardware with Ollama or LM Studio and keep full data control.',
		iconName: icons.Bot.name,
		containerClass: 'bg-primary/10',
		iconClass: 'size-12 text-primary'
	}
];

export {
	DEFAULT_AGENT_INTEGRATIONS,
	DEFAULT_DIRECTORY_AGENT_INTEGRATIONS
} from '$lib/content/constants/agents/buildAgentIntegrationsCarouselFromCatalog';

/** Listing cards per preview grid block (playbooks or building blocks); see-all card is extra. */
export const DEFAULT_OPPORTUNITIES_PREVIEW_ITEMS_PER_BLOCK = 6;

/** Default opportunities preview copy shared by agent host landing pages. */
export const PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION = {
	headingId: 'agent-listings-preview-heading',
	subtitle: 'Backlinks, Playbooks & Building Blocks',
	title: 'Explore Viral Formats',
	description:
		'Mix backlink site guides, playbooks, skills, and MCP servers—then tailor them to your use case.',
	backlinksGridLabel: 'Backlinks',
	playbooksGridLabel: 'Playbooks',
	buildingBlocksGridLabel: 'Building Blocks',
	backlinksSeeAllDescription: 'Browse every site guide in the backlink directory.',
	playbooksSeeAllDescription: 'Browse every published playbook.',
	playbooksSkillBuilderDescription: 'Build and export a SKILL.md from building blocks.',
	buildingBlocksSeeAllDescription: 'Browse every published building block.',
	itemsPerBlockLimit: DEFAULT_OPPORTUNITIES_PREVIEW_ITEMS_PER_BLOCK
} satisfies PublicAgentOpportunitiesPreviewSection;

/** Main marketing landing page — same copy as agent previews, distinct section id. */
export const LANDING_PAGE_OPPORTUNITIES_PREVIEW_SECTION = {
	...PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION,
	headingId: 'landing-listings-preview-heading'
} satisfies PublicAgentOpportunitiesPreviewSection;

/** `/social-media-management` — playbooks and building blocks only (no backlinks grid). */
export const SOCIAL_AUTOPILOT_OPPORTUNITIES_PREVIEW_SECTION = {
	...PUBLIC_AGENT_OPPORTUNITIES_PREVIEW_SECTION,
	headingId: 'social-autopilot-listings-preview-heading',
	subtitle: 'Playbooks & Building Blocks',
	description:
		'Mix playbooks, skills, and MCP servers—then tailor them to your social scheduling workflow.'
} satisfies PublicAgentOpportunitiesPreviewSection;
