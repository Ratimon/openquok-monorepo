import { describe, expect, it } from 'vitest';

import {
	countPublicDocumentedAgentIntegrations,
	countPublicSocialChannelsForHub
} from '$lib/content/constants/about/aboutStats';
import { PUBLIC_AGENT_HOST_LANDING_PAGES } from '$lib/content/constants/agents/seeds';
import {
	countPublicOpenQuokHubPlatformTotal,
	listPublicChannelsForHub,
	listPublicDirectoryChannelsForHub
} from '$lib/content/constants/channels';
import { MCP_LANDING_SEEDS } from '$lib/content/constants/mcps/seeds';

describe('about/aboutStats', () => {
	it('countPublicSocialChannelsForHub matches social posting catalog seeds only', () => {
		expect(countPublicSocialChannelsForHub()).toBe(listPublicChannelsForHub().length);
		expect(countPublicSocialChannelsForHub()).toBeGreaterThan(0);

		const directoryCount = listPublicDirectoryChannelsForHub().length;
		if (directoryCount > 0) {
			expect(countPublicOpenQuokHubPlatformTotal()).toBe(
				countPublicSocialChannelsForHub() + directoryCount
			);
		}
	});

	it('countPublicDocumentedAgentIntegrations matches agent host and MCP landing seeds', () => {
		expect(countPublicDocumentedAgentIntegrations()).toBe(
			PUBLIC_AGENT_HOST_LANDING_PAGES.length + MCP_LANDING_SEEDS.length
		);
		expect(countPublicDocumentedAgentIntegrations()).toBeGreaterThan(0);
	});
});