import { describe, expect, it } from 'vitest';

import { PUBLIC_AGENTS_HUB } from '$lib/content/constants/hubs/agents';
import { PUBLIC_CHANNELS_HUB_FAQ } from '$lib/content/constants/hubs/channels';
import {
	PUBLIC_API_POSTING_HUB_FAQ,
	PUBLIC_API_SCHEDULING_HUB_FAQ
} from '$lib/content/constants/channels/api/_shared/publicApiCapabilityHubFaqConfig';
import { PUBLIC_ALTERNATIVES_HUB_FAQ } from '$lib/content/constants/hubs/alternatives';
import { PUBLIC_COMPARE_HUB_FAQ } from '$lib/content/constants/hubs/compare';
import { PUBLIC_CREATORS_HUB_FAQ } from '$lib/content/constants/hubs/creators';
import {
	PUBLIC_AGENTS_HUB_FAQ_ITEM_IDS,
	PUBLIC_API_POSTING_HUB_FAQ_ITEM_IDS,
	PUBLIC_API_SCHEDULING_HUB_FAQ_ITEM_IDS,
	PUBLIC_CHANNELS_HUB_FAQ_ITEM_IDS,
	PUBLIC_ALTERNATIVES_HUB_FAQ_ITEM_IDS,
	PUBLIC_COMPARE_HUB_FAQ_ITEM_IDS,
	PUBLIC_CREATORS_HUB_FAQ_ITEM_IDS,
	PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS,
	PUBLIC_ROADMAP_HUB_FAQ_ITEM_IDS,
	PUBLIC_TOOLS_HUB_FAQ_ITEM_IDS
} from '$lib/content/constants/faq';
import { PUBLIC_ROADMAP_HUB_FAQ } from '$lib/content/constants/hubs/roadmap';
import { PUBLIC_TOOLS_HUB_FAQ } from '$lib/content/constants/hubs/tools';
import { PUBLIC_BUILD_BACKLINKS_HUB } from '$lib/content/constants/hubs/build-backlinks';
import {
	PUBLIC_BUILDING_BLOCKS_HUB,
	PUBLIC_PLAYBOOKS_HUB
} from '$lib/extensions-hub/constants/publicExtensionsHubCopy';
import {
	assertNoNofollowOnFirstPartyFaqLinks,
	assertSelfHostLabelsOnSocialIntegrationLinks
} from '$lib/content/utils/publicFaqFunnel.test-utils';
import { faqHrefDocs, publicFaqHref } from '$lib/content/utils/publicFaqLinks';

const HUB_FAQ_SECTIONS = [
	{ name: '/agents hub', section: PUBLIC_AGENTS_HUB.faqSection, ids: PUBLIC_AGENTS_HUB_FAQ_ITEM_IDS },
	{ name: '/channels hub', section: PUBLIC_CHANNELS_HUB_FAQ, ids: PUBLIC_CHANNELS_HUB_FAQ_ITEM_IDS },
	{ name: '/tools hub', section: PUBLIC_TOOLS_HUB_FAQ, ids: PUBLIC_TOOLS_HUB_FAQ_ITEM_IDS },
	{
		name: '/alternatives hub',
		section: PUBLIC_ALTERNATIVES_HUB_FAQ,
		ids: PUBLIC_ALTERNATIVES_HUB_FAQ_ITEM_IDS
	},
	{ name: '/compare hub', section: PUBLIC_COMPARE_HUB_FAQ, ids: PUBLIC_COMPARE_HUB_FAQ_ITEM_IDS },
	{ name: '/creators hub', section: PUBLIC_CREATORS_HUB_FAQ, ids: PUBLIC_CREATORS_HUB_FAQ_ITEM_IDS },
	{ name: '/roadmap hub', section: PUBLIC_ROADMAP_HUB_FAQ, ids: PUBLIC_ROADMAP_HUB_FAQ_ITEM_IDS },
	{ name: '/social-media-posting-api hub', section: PUBLIC_API_POSTING_HUB_FAQ, ids: PUBLIC_API_POSTING_HUB_FAQ_ITEM_IDS },
	{
		name: '/social-media-scheduling-api hub',
		section: PUBLIC_API_SCHEDULING_HUB_FAQ,
		ids: PUBLIC_API_SCHEDULING_HUB_FAQ_ITEM_IDS
	},
	{
		name: '/playbooks hub',
		section: PUBLIC_PLAYBOOKS_HUB.faqSection,
		ids: PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS
	},
	{
		name: '/building-blocks hub',
		section: PUBLIC_BUILDING_BLOCKS_HUB.faqSection,
		ids: PUBLIC_LISTINGS_HUB_FAQ_ITEM_IDS
	},
	{
		name: '/build-backlinks hub',
		section: PUBLIC_BUILD_BACKLINKS_HUB.faqSection,
		ids: [] as const
	}
] as const;

describe('pSEO hub FAQ funnel links', () => {
	for (const { name, section, ids } of HUB_FAQ_SECTIONS) {
		describe(name, () => {
			it('appends curated git-default FAQ items after tailored copy', () => {
				if (ids.length === 0) {
					expect(section.faqItems.length).toBeGreaterThan(0);
					return;
				}
				expect(section.faqItems.length).toBeGreaterThan(ids.length);
				for (const id of ids) {
					expect(section.faqItems.some((item) => item.id === id)).toBe(true);
				}
			});

			it('labels social-integration links with self-host', () => {
				assertSelfHostLabelsOnSocialIntegrationLinks(section.faqItems);
			});

			it('avoids nofollow on first-party anchors', () => {
				assertNoNofollowOnFirstPartyFaqLinks(section.faqItems);
			});
		});
	}

	it('alternatives hub links OpenQuok alternatives detail from tailored copy', () => {
		const html = PUBLIC_ALTERNATIVES_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain('href="/alternatives/openquok"');
		expect(html).toContain('OpenQuok alternatives');
	});

	it('alternatives hub links Later, Socialync, and Buffer pages to Postiz winners', () => {
		const html = PUBLIC_ALTERNATIVES_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain('href="/alternatives/later"');
		expect(html).toContain('href="/alternatives/socialync"');
		expect(html).toContain(`href="${publicFaqHref.compareOpenquokPostiz}"`);
		expect(html).toContain('href="/alternatives/postiz"');
	});

	it('compare hub links buffer compare and pricing from git-default copy', () => {
		const html = PUBLIC_COMPARE_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain(`href="${publicFaqHref.compareOpenquokBuffer}"`);
		expect(html).toContain(`href="${publicFaqHref.pricing}"`);
	});

	it('compare and alternatives hubs include worth-it industry-style FAQ with compare and alternatives funnel', () => {
		const worthItTitle = 'How do I know if a social scheduler is worth it?';

		const compareWorthIt = PUBLIC_COMPARE_HUB_FAQ.faqItems.find((item) => item.title === worthItTitle);
		expect(compareWorthIt?.description).toContain(`href="${publicFaqHref.compareOpenquokBuffer}"`);
		expect(compareWorthIt?.description).toContain(`href="${publicFaqHref.alternatives}"`);

		const alternativesWorthIt = PUBLIC_ALTERNATIVES_HUB_FAQ.faqItems.find(
			(item) => item.title === worthItTitle
		);
		expect(alternativesWorthIt?.description).toContain(`href="${publicFaqHref.alternatives}"`);
		expect(alternativesWorthIt?.description).toContain(`href="${publicFaqHref.compareOpenquokBuffer}"`);
	});

	it('compare hub links OpenQuok vs Postiz blog from tailored copy', () => {
		const html = PUBLIC_COMPARE_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain(`href="${publicFaqHref.compareOpenquokPostiz}"`);
		expect(html).toContain(`href="${publicFaqHref.blogOpenquokVsPostiz}"`);
	});

	it('compare hub links high-CTR peer pairs and RecurPost alternatives', () => {
		const html = PUBLIC_COMPARE_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain(`href="${publicFaqHref.compareMixpostPostiz}"`);
		expect(html).toContain(`href="${publicFaqHref.comparePostizPostBridge}"`);
		expect(html).toContain(`href="${publicFaqHref.compareRecurpostBuffer}"`);
		expect(html).toContain(`href="${publicFaqHref.compareBlotatoBuffer}"`);
		expect(html).toContain('href="/alternatives/recurpost"');
	});

	it('channels hub links connect guide and trial pricing', () => {
		const html = PUBLIC_CHANNELS_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain(`href="${publicFaqHref.connectChannelsGuide}"`);
		expect(html).toContain(`href="${publicFaqHref.pricing}"`);
	});

	it('channels hub links directory submission from tailored copy', () => {
		const html = PUBLIC_CHANNELS_HUB_FAQ.faqItems.map((item) => item.description).join('\n');
		expect(html).toContain(`href="${faqHrefDocs('directory-submission')}"`);
		expect(html).toContain(`href="${publicFaqHref.channels}"`);
		expect(html).toContain(`href="${publicFaqHref.browserExtensionLanding}"`);
		expect(html).toContain(`href="${faqHrefDocs('installation/chrome-extension')}"`);
	});

	it('API marketing hubs link pricing from git-default trial and OAuth copy', () => {
		for (const section of [PUBLIC_API_POSTING_HUB_FAQ, PUBLIC_API_SCHEDULING_HUB_FAQ]) {
			const html = section.faqItems.map((item) => item.description).join('\n');
			expect(html).toContain(`href="${publicFaqHref.pricing}"`);
		}
	});

	it('playbooks hub links account Saved docs from tailored copy', () => {
		const html = PUBLIC_PLAYBOOKS_HUB.faqSection.faqItems
			.map((item) => item.description)
			.join('\n');
		expect(html).toContain(`href="${publicFaqHref.docsPlaybooks}"`);
		expect(html).toContain(`href="${publicFaqHref.docsPlaybooksExplore}"`);
		expect(html).toContain('href="/account/saved"');
	});

	it('building-blocks hub links Saved library docs from tailored copy', () => {
		const html = PUBLIC_BUILDING_BLOCKS_HUB.faqSection.faqItems
			.map((item) => item.description)
			.join('\n');
		expect(html).toContain(`href="${publicFaqHref.docsPlaybooksMyLibrary}"`);
	});
});
