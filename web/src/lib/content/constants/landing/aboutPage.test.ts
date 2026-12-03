import { describe, expect, it } from 'vitest';

import {
	countPublicDocumentedAgentIntegrations,
	countPublicSocialChannelsForHub
} from '$lib/content/constants/about/aboutStats';
import {
	buildAboutPageStatBadges,
	getAboutPageMetaDescription,
	PUBLIC_ABOUT_PAGE_META_DESCRIPTION
} from '$lib/content/constants/landing/aboutPage';
import { getRootPathPublicAgents } from '$lib/area-public/constants/getRootPathPublicAgents';
import { getRootPathPublicChannels } from '$lib/area-public/constants/getRootPathPublicChannels';
import {
	createPublicHeroStatBadgesSEOSchema,
	PUBLIC_LANDING_HERO_STAT_BADGES_SECTION_ID
} from '$lib/content/utils/createPublicHeroStatBadgesSEOSchema';
import {
	listItemsFromHeroStatBadgeSchema,
	type HeroStatBadgesItemListNode
} from '$lib/content/utils/heroStatBadgesItemList.test-helpers';
import { publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import { route } from '$lib/utils/path';

describe('landing/aboutPage', () => {
	it('buildAboutPageStatBadges returns three linked cards with catalog counts', () => {
		const channelCount = countPublicSocialChannelsForHub();
		const agentIntegrationCount = countPublicDocumentedAgentIntegrations();

		const badges = buildAboutPageStatBadges({ channelCount, agentIntegrationCount });

		expect(badges).toHaveLength(3);
		expect(badges.map((b) => b.id)).toEqual(['channels-catalog', 'agent-integrations', 'free-trial']);
		expect(badges[0]).toMatchObject({
			id: 'channels-catalog',
			value: String(channelCount),
			label: 'Channels in catalog',
			href: route(getRootPathPublicChannels())
		});
		expect(badges[1]).toMatchObject({
			id: 'agent-integrations',
			value: String(agentIntegrationCount),
			label: 'Agent and MCP integrations',
			href: route(getRootPathPublicAgents())
		});
		expect(badges[2]).toMatchObject({
			id: 'free-trial',
			value: '7 days',
			label: 'Free trial',
			href: publicFaqHref.pricing
		});
		expect(badges.every((b) => b.href?.startsWith('/'))).toBe(true);
	});

	it('getAboutPageMetaDescription returns stable SSR meta copy', () => {
		expect(getAboutPageMetaDescription()).toBe(PUBLIC_ABOUT_PAGE_META_DESCRIPTION);
		expect(getAboutPageMetaDescription().length).toBeGreaterThan(40);
	});

	it('About stat badges wire to ItemList JSON-LD like +page.server.ts', () => {
		const channelCount = countPublicSocialChannelsForHub();
		const agentIntegrationCount = countPublicDocumentedAgentIntegrations();
		const badges = buildAboutPageStatBadges({ channelCount, agentIntegrationCount });
		const aboutCanonical = 'https://www.openquok.com/about';

		const node = createPublicHeroStatBadgesSEOSchema({
			pageUrl: aboutCanonical,
			pageOrigin: 'https://www.openquok.com',
			sectionName: 'OpenQuok at a glance',
			badges
		});

		expect(node).toMatchObject({
			'@type': 'ItemList',
			'@id': `${aboutCanonical}#${PUBLIC_LANDING_HERO_STAT_BADGES_SECTION_ID}`,
			name: 'OpenQuok at a glance',
			numberOfItems: 3
		});

		const elements = listItemsFromHeroStatBadgeSchema(
			node as unknown as HeroStatBadgesItemListNode | null
		);
		expect(elements).toHaveLength(3);
		expect(elements[0]).toMatchObject({
			'@type': 'ListItem',
			position: 1,
			item: {
				'@type': 'Thing',
				name: String(channelCount),
				description: 'Channels in catalog',
				url: 'https://www.openquok.com/channels'
			}
		});
		expect(elements[2]).toMatchObject({
			item: {
				url: 'https://www.openquok.com/pricing'
			}
		});
	});
});