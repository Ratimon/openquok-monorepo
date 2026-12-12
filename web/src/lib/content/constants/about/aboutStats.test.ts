import { describe, expect, it } from 'vitest';

import {
	countPublicChannelsForAboutPage,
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

	it('countPublicChannelsForAboutPage includes social and directory launch catalog seeds', () => {
		const directoryCount = listPublicDirectoryChannelsForHub().length;
		expect(directoryCount).toBeGreaterThan(0);
		expect(countPublicChannelsForAboutPage()).toBe(
			countPublicSocialChannelsForHub() + directoryCount
		);
		expect(countPublicChannelsForAboutPage()).toBe(countPublicOpenQuokHubPlatformTotal());
	});

	it('countPublicDocumentedAgentIntegrations matches agent host and MCP landing seeds', () => {
		expect(countPublicDocumentedAgentIntegrations()).toBe(
			PUBLIC_AGENT_HOST_LANDING_PAGES.length + MCP_LANDING_SEEDS.length
		);
		expect(countPublicDocumentedAgentIntegrations()).toBeGreaterThan(0);
	});
});