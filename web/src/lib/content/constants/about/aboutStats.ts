import { PUBLIC_AGENT_HOST_LANDING_PAGES } from '$lib/content/constants/agents/seeds';
import { countPublicSocialChannelsForHub } from '$lib/content/constants/channels';
import { MCP_LANDING_SEEDS } from '$lib/content/constants/mcps/seeds';

export { countPublicSocialChannelsForHub };

/** Documented agent hosts plus MCP client landings — same basis as `/agents` integration ItemList. */
export function countPublicDocumentedAgentIntegrations(): number {
	return PUBLIC_AGENT_HOST_LANDING_PAGES.length + MCP_LANDING_SEEDS.length;
}