import { PUBLIC_AGENT_CHANNEL_HUB_CHANNELS } from '$lib/content/constants/channels/catalog/agentChannelHubSeeds';

import type { PublicAgentChannelHostConfig } from '$lib/content/constants/agents/channels/types';
import { buildAgentChannelConfigsForHost } from '$lib/content/constants/agents/channels/general';
import { buildAgentChannelMetaTitle } from '$lib/content/utils/buildProgrammaticSeoTitles';
import { CHANNEL_QUEUE_PUBLISH_CHOICE_SUFFIX } from '$lib/content/constants/schedulingPublishChoice';

export const codyncAgentChannelHost: PublicAgentChannelHostConfig = {
	slug: 'codync',
	agentLabel: 'Codync',
	metaTitle: (platformLabel) => buildAgentChannelMetaTitle(platformLabel, 'Codync'),
	metaDescription: (platformLabel) =>
		`Message Codync bots from iPhone or desktop to draft and schedule ${platformLabel} posts. Add openquok-core in the bot project folder and run the CLI on your sandbox. ${CHANNEL_QUEUE_PUBLISH_CHOICE_SUFFIX}`,
	extraKeywords: (platformLabel) => [
		`Codync ${platformLabel}`,
		`Codync ${platformLabel} scheduler`,
		`schedule ${platformLabel} from Codync`,
		`ACP agents Codync ${platformLabel}`,
		`open source Codync ${platformLabel}`,
		`phone approval Codync ${platformLabel}`
	]
};

export const codyncAgentChannelConfigs = buildAgentChannelConfigsForHost(
	codyncAgentChannelHost,
	PUBLIC_AGENT_CHANNEL_HUB_CHANNELS
);