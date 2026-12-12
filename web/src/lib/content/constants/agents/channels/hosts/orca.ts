import { PUBLIC_AGENT_CHANNEL_HUB_CHANNELS } from '$lib/content/constants/channels/catalog/agentChannelHubSeeds';

import type { PublicAgentChannelHostConfig } from '$lib/content/constants/agents/channels/types';
import { buildAgentChannelConfigsForHost } from '$lib/content/constants/agents/channels/general';
import { buildAgentChannelMetaTitle } from '$lib/content/utils/buildProgrammaticSeoTitles';
import { CHANNEL_QUEUE_PUBLISH_CHOICE_SUFFIX } from '$lib/content/constants/schedulingPublishChoice';

export const orcaAgentChannelHost: PublicAgentChannelHostConfig = {
	slug: 'orca',
	agentLabel: 'Orca',
	metaTitle: (platformLabel) => buildAgentChannelMetaTitle(platformLabel, 'Orca'),
	metaDescription: (platformLabel) =>
		`Ask Orca and your coding agent from a git worktree to draft and schedule ${platformLabel} posts — parallel terminals, scoped chat, and openquok-core in .claude/skills. ${CHANNEL_QUEUE_PUBLISH_CHOICE_SUFFIX}`,
	extraKeywords: (platformLabel) => [
		`Orca ${platformLabel}`,
		`Orca ${platformLabel} scheduler`,
		`schedule ${platformLabel} from Orca`
	]
};

export const orcaAgentChannelConfigs = buildAgentChannelConfigsForHost(
	orcaAgentChannelHost,
	PUBLIC_AGENT_CHANNEL_HUB_CHANNELS
);