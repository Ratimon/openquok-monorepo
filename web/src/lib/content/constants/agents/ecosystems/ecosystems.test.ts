import { describe, expect, it } from 'vitest';

import { PUBLIC_AGENT_HOST_LANDING_PAGES } from '$lib/content/constants/agents/seeds';
import { getPublicAgentHostBySlug } from '$lib/content/constants/agents';
import { buildAgentsChannelAudienceSection } from '$lib/content/constants/agents/channels/general';
import { getPublicChannelBySlug } from '$lib/content/constants/channels';
import { getPublicMcpLandingBySlug } from '$lib/content/constants/mcps';
import {
	AGENT_HOST_ECOSYSTEM_BY_SLUG,
	AGENT_HOST_FIRST_CLASS_CHANNEL_BADGE,
	buildAgentHostEcosystemChannelSiblingGridHubDescription,
	buildAgentHostEcosystemChannelSiblingGridHubTitle,
	buildAgentChannelEcosystemFaqItems,
	buildAgentHostEcosystemFaqItems,
	buildMcpClientEcosystemFaqItems,
	buildPublicChannelEcosystemAudienceTailoredCard,
	buildPublicChannelEcosystemFaqItems,
	getAgentHostEcosystem,
	getAgentHostEcosystemId,
	getChannelPageEcosystemId,
	getMcpClientEcosystemId,
	isFirstClassChannelForHost,
	resolveAgentHostAudienceCards,
	resolveAgentChannelAudienceCards,
	resolveMcpChannelAudienceCards,
	resolveMcpClientAudienceCards,
	sortAgentChannelHubLinks,
	sortAgentIntegrationsForEcosystem
} from '$lib/content/constants/agents/ecosystems';
import { publicFaqHref } from '$lib/content/utils/publicFaqLinks';
import type { PublicAgentChannelHubLinkViewModel } from '$lib/content/constants/agents/channels/types';
import { icons } from '$data/icons';

const BASE_AUDIENCE_CARD = {
	iconName: 'CustomizedDrawnRobot' as const,
	iconClass: 'text-emerald-400',
	title: 'Base',
	description: 'Base card.',
	containerClass: 'h-full min-h-[18rem]'
};

describe('AGENT_HOST_ECOSYSTEM_BY_SLUG', () => {
	it('maps known host slugs to ecosystem profiles', () => {
		expect(AGENT_HOST_ECOSYSTEM_BY_SLUG.openclaw).toBe('openai-personal-agents');
		expect(AGENT_HOST_ECOSYSTEM_BY_SLUG.dots).toBe('openai-personal-agents');
		expect(AGENT_HOST_ECOSYSTEM_BY_SLUG['meta-muse']).toBe('meta-consumer');
		expect(AGENT_HOST_ECOSYSTEM_BY_SLUG['grok-bot']).toBe('xai-grok');
		expect(AGENT_HOST_ECOSYSTEM_BY_SLUG['claude-duet']).toBe('anthropic-claude');
	});

	it('registers only hosts that exist in PUBLIC_AGENT_HOST_LANDING_PAGES', () => {
		const registeredSlugs = new Set(
			PUBLIC_AGENT_HOST_LANDING_PAGES.map((page) => page.slug)
		);
		for (const slug of Object.keys(AGENT_HOST_ECOSYSTEM_BY_SLUG)) {
			expect(registeredSlugs.has(slug), `unknown host slug in ecosystem map: ${slug}`).toBe(
				true
			);
		}
	});
});

describe('getAgentHostEcosystem', () => {
	it('returns meta first-class channels for Meta Muse', () => {
		const ecosystem = getAgentHostEcosystem('meta-muse');
		expect(ecosystem?.firstClassChannelSlugs).toEqual(['facebook', 'instagram', 'threads']);
		expect(ecosystem?.relatedAgentSlugs).toEqual(['meta-muse']);
	});

	it('returns OpenAI sibling pins for OpenClaw', () => {
		const ecosystem = getAgentHostEcosystem('openclaw');
		expect(ecosystem?.relatedAgentSlugs).toEqual(['dots', 'openclaw']);
		expect(ecosystem?.relatedMcpSlugs).toContain('chatgpt');
	});

	it('is undefined for hosts outside the ecosystem map', () => {
		expect(getAgentHostEcosystemId('hermes')).toBeUndefined();
	});
});

describe('sortAgentChannelHubLinks', () => {
	it('pins Meta first-class channels ahead of the catalog tail', () => {
		const links: PublicAgentChannelHubLinkViewModel[] = [
			{
				slug: 'tiktok',
				platformLabel: 'TikTok',
				icon: icons.TikTok.name,
				href: '/agents/meta-muse/tiktok',
				description: 'TikTok',
				available: true
			},
			{
				slug: 'threads',
				platformLabel: 'Threads',
				icon: icons.Threads.name,
				href: '/agents/meta-muse/threads',
				description: 'Threads',
				available: true
			},
			{
				slug: 'facebook',
				platformLabel: 'Facebook',
				icon: icons.FacebookGlyph.name,
				href: '/agents/meta-muse/facebook',
				description: 'Facebook',
				available: true
			}
		];

		const sorted = sortAgentChannelHubLinks(links, 'meta-muse');
		expect(sorted.map((link) => link.slug)).toEqual(['facebook', 'threads', 'tiktok']);
	});
});

describe('isFirstClassChannelForHost', () => {
	it('detects X for Grok Bot and Threads for Meta Muse', () => {
		expect(isFirstClassChannelForHost('grok-bot', 'x')).toBe(true);
		expect(isFirstClassChannelForHost('grok-bot', 'facebook')).toBe(false);
		expect(isFirstClassChannelForHost('meta-muse', 'threads')).toBe(true);
		expect(isFirstClassChannelForHost('grok-build', 'x')).toBe(true);
		expect(isFirstClassChannelForHost('muse-code', 'threads')).toBe(true);
		expect(isFirstClassChannelForHost('android-studio', 'youtube')).toBe(true);
		expect(isFirstClassChannelForHost('antigravity-cli', 'youtube')).toBe(true);
	});
});

describe('sortAgentIntegrationsForEcosystem', () => {
	it('pins dots and openclaw for OpenAI personal agent hosts', () => {
		const items = [
			{ slug: 'hermes', title: 'Hermes' },
			{ slug: 'openclaw', title: 'OpenClaw' },
			{ slug: 'dots', title: 'Dots' }
		];
		const sorted = sortAgentIntegrationsForEcosystem(items, 'dots', 'agent-host');
		expect(sorted.map((item) => item.slug)).toEqual(['dots', 'openclaw', 'hermes']);
	});

	it('pins chatgpt MCP for openclaw ecosystem', () => {
		const items = [
			{ slug: 'cursor', title: 'Cursor' },
			{ slug: 'chatgpt', title: 'ChatGPT' }
		];
		const sorted = sortAgentIntegrationsForEcosystem(items, 'openclaw', 'mcp-client');
		expect(sorted[0]?.slug).toBe('chatgpt');
	});
});

describe('buildAgentHostEcosystemFaqItems', () => {
	it('includes Muse Code contrast and first-class channel links for Meta Muse', () => {
		const items = buildAgentHostEcosystemFaqItems('meta-muse');
		expect(items.length).toBeGreaterThanOrEqual(2);
		const titles = items.map((item) => item.title);
		expect(new Set(titles).size).toBe(titles.length);
		const html = items.map((item) => item.description).join(' ');
		expect(html).toContain(publicFaqHref.museCodeLanding);
		expect(html).toContain('/agents/meta-muse/threads');
	});

	it('does not add OpenAI ecosystem host FAQs (OpenClaw and Dots use host picker copy)', () => {
		expect(buildAgentHostEcosystemFaqItems('openclaw')).toHaveLength(0);
		expect(buildAgentHostEcosystemFaqItems('dots')).toHaveLength(0);
	});

	it('does not duplicate titles when merged with host seed FAQs', () => {
		const hostPage = PUBLIC_AGENT_HOST_LANDING_PAGES.find((page) => page.slug === 'openclaw');
		expect(hostPage).toBeDefined();
		const ecosystemItems = buildAgentHostEcosystemFaqItems('openclaw');
		const hostTitles = new Set(hostPage!.faqItems.map((item) => item.title));
		for (const item of ecosystemItems) {
			expect(hostTitles.has(item.title)).toBe(false);
		}
	});

	it('merges Meta Muse host without duplicate Muse Code FAQ titles', () => {
		const page = getPublicAgentHostBySlug('meta-muse');
		expect(page).toBeDefined();
		const titles = page!.faqItems.map((item) => item.title);
		expect(titles.filter((t) => /muse code/i.test(t))).toHaveLength(1);
		expect(titles).toContain('How is Meta Muse different from Muse Code?');
		expect(titles).not.toContain('Is Meta Muse the same as Muse Code?');
	});

	it('merges Claude Duet host without duplicate Claude Code compare FAQ titles', () => {
		const page = getPublicAgentHostBySlug('claude-duet');
		expect(page).toBeDefined();
		const titles = page!.faqItems.map((item) => item.title);
		expect(titles.filter((t) => /Claude Code or Claude desktop/i.test(t))).toHaveLength(1);
		expect(titles).toContain('How is Claude Duet different from Claude Code or Claude desktop?');
	});

	it('merges Gemini Task host with one Google surface compare FAQ from the ecosystem', () => {
		const page = getPublicAgentHostBySlug('gemini');
		expect(page).toBeDefined();
		const titles = page!.faqItems.map((item) => item.title);
		expect(titles.filter((t) => /Android Studio or Antigravity CLI/i.test(t))).toHaveLength(1);
		expect(titles).toContain(
			'How is Gemini Task different from Android Studio or Antigravity CLI?'
		);
		expect(titles).toContain('Which channels are Gemini-first on Gemini Task?');
		const youtubeScheduling = page!.faqItems.find((item) =>
			item.title.includes('schedule YouTube')
		);
		expect(youtubeScheduling?.description).toContain(publicFaqHref.blogClaudeFacelessYoutube);
	});

	it('links Gemini × YouTube first-class FAQ to the Claude faceless YouTube guide', () => {
		const items = buildAgentChannelEcosystemFaqItems({
			hostSlug: 'gemini',
			channelSlug: 'youtube',
			platformLabel: 'YouTube',
			agentLabel: 'Gemini Task'
		});
		expect(items).toHaveLength(1);
		expect(items[0].description).toContain(publicFaqHref.blogClaudeFacelessYoutube);
	});

	it('prepends Gemini YouTube ecosystem FAQs on /channels/youtube', () => {
		const items = buildPublicChannelEcosystemFaqItems({
			channelSlug: 'youtube',
			platformLabel: 'YouTube'
		});
		expect(items.length).toBeGreaterThanOrEqual(2);
		const androidFit = items.find((item) => item.title.includes('Android Studio'));
		expect(androidFit?.description).toContain(publicFaqHref.blogClaudeFacelessYoutube);
	});

	it('compares Grok Bot with Grok Build and Cursor', () => {
		const page = getPublicAgentHostBySlug('grok-bot');
		expect(page).toBeDefined();
		const titles = page!.faqItems.map((item) => item.title);
		expect(titles).toContain('How is Grok Bot different from Grok Build or Cursor?');
		expect(titles).not.toContain('How does Grok Bot relate to Grok Build or Cursor?');
		expect(titles).toContain('How do I run a Grok Bot second-brain social workflow?');
		const compare = page!.faqItems.find(
			(item) => item.title === 'How is Grok Bot different from Grok Build or Cursor?'
		);
		expect(compare?.description).toContain(publicFaqHref.grokBuildLanding);
		expect(compare?.description).toContain(publicFaqHref.cursorLanding);
		const secondBrain = page!.faqItems.find(
			(item) => item.title === 'How do I run a Grok Bot second-brain social workflow?'
		);
		expect(secondBrain?.description).toContain(publicFaqHref.blogGrokBotSecondBrain);
	});
});

describe('buildMcpClientEcosystemFaqItems', () => {
	it('mirrors Meta Muse contrast and first-class channels on Muse Code', () => {
		const items = buildMcpClientEcosystemFaqItems('muse-code');
		expect(items.map((item) => item.title)).toEqual([
			'How is Muse Code different from Meta Muse?',
			'Which channels are first-class for Muse Code?'
		]);
		const html = items.map((item) => item.description).join(' ');
		expect(html).toContain(publicFaqHref.metaMuseLanding);
		expect(html).toContain('/agents/muse-code/threads');
		const page = getPublicMcpLandingBySlug('muse-code');
		expect(page?.faqItems.map((item) => item.title)).toContain(
			'How is Muse Code different from Meta Muse?'
		);
	});

	it('compares Grok Build and Cursor with Grok Bot', () => {
		const grokBuild = getPublicMcpLandingBySlug('grok-build');
		const cursor = getPublicMcpLandingBySlug('cursor');
		expect(grokBuild?.faqItems.map((item) => item.title)).toContain(
			'How is Grok Build different from Grok Bot or Cursor?'
		);
		expect(grokBuild?.faqItems.map((item) => item.title)).toContain(
			'Which channel is first-class for Grok Build?'
		);
		expect(cursor?.faqItems.map((item) => item.title)).toContain(
			'How is Cursor different from Grok Bot or Grok Build?'
		);
		const grokBuildCompare = grokBuild?.faqItems.find(
			(item) => item.title === 'How is Grok Build different from Grok Bot or Cursor?'
		);
		expect(grokBuildCompare?.description).toContain(publicFaqHref.grokBotLanding);
		expect(grokBuildCompare?.description).toContain(publicFaqHref.cursorLanding);
		expect(cursor?.faqItems.find((item) => item.title.includes('Grok Bot'))?.description).toContain(
			publicFaqHref.grokBuildLanding
		);
		expect(cursor?.faqItems.map((item) => item.title)).toContain(
			'How do legacy Cursor plans affect Claude and GPT in Agent?'
		);
		const legacyPlanFaq = cursor?.faqItems.find(
			(item) => item.title === 'How do legacy Cursor plans affect Claude and GPT in Agent?'
		);
		expect(legacyPlanFaq?.description).toContain('legacy-cursor-plans');
		expect(legacyPlanFaq?.description).toContain('models-and-pricing');
	});
});

describe('resolveAgentHostAudienceCards', () => {
	it('appends official-API card for every agent host and ecosystem card when mapped', () => {
		const withMeta = resolveAgentHostAudienceCards([BASE_AUDIENCE_CARD], 'meta-muse');
		expect(withMeta.map((card) => card.title)).toEqual([
			'Base',
			'Creators who fear platform bans',
			'Meta-owned channels first'
		]);
		const withoutEcosystem = resolveAgentHostAudienceCards([BASE_AUDIENCE_CARD], 'hermes');
		expect(withoutEcosystem.map((card) => card.title)).toEqual([
			'Base',
			'Creators who fear platform bans'
		]);
	});
});

describe('resolveMcpChannelAudienceCards', () => {
	it('appends Grok Build X-home-network and first-class hook, not the /channels/x Grok Bot card', () => {
		const cards = resolveMcpChannelAudienceCards([BASE_AUDIENCE_CARD], 'grok-build', 'x', 'X');
		expect(cards.map((card) => card.title)).toEqual(['Base', 'X as your home network']);
		expect(cards[0]?.description).toContain('first-class for Grok Build');
		expect(cards.at(-1)?.description).toContain('unified terminal agent CLI');
		expect(buildPublicChannelEcosystemAudienceTailoredCard('x', 'X')?.title).toBe(
			'Grok Bot & xAI cloud desktop'
		);
	});
});

describe('resolveAgentChannelAudienceCards', () => {
	it('uses Grok Bot X-home-network instead of the channel-page cloud-desktop card', () => {
		const cards = resolveAgentChannelAudienceCards([BASE_AUDIENCE_CARD], 'grok-bot', 'x', 'X', {
			agentLabel: 'Grok Bot'
		});
		expect(cards.map((card) => card.title)).toEqual(['Base', 'X as your home network']);
		expect(cards[0]?.description).toContain('first-class for Grok Bot');
		expect(cards[0]?.description).toContain('Official X APIs');
		expect(cards.at(-1)?.description).toContain('cloud computer');
	});

	it('tailors Meta ecosystem card for multi-channel agent × TikTok landings', () => {
		const cards = resolveAgentChannelAudienceCards(
			[BASE_AUDIENCE_CARD],
			'meta-muse',
			'tiktok',
			'TikTok',
			{ agentLabel: 'Meta Muse' }
		);
		const ecosystem = cards.find((card) => card.title === 'Meta-owned channels first');
		expect(ecosystem?.description).toContain('Queue TikTok and Meta in one workspace');
	});

	it('keeps Meta Muse TikTok WhoIsFor at most six cards without duplicate safety rows', () => {
		const channel = getPublicChannelBySlug('tiktok');
		expect(channel).toBeDefined();
		const section = buildAgentsChannelAudienceSection({
			channel: channel!,
			agentLabel: 'Meta Muse',
			mode: 'agent-host'
		});
		expect(section.audienceCards).toHaveLength(3);
		const cards = resolveAgentChannelAudienceCards(
			section.audienceCards,
			'meta-muse',
			'tiktok',
			'TikTok',
			{ agentLabel: 'Meta Muse' }
		);
		expect(cards.length).toBeLessThanOrEqual(6);
		expect(cards.length).toBe(4);
		expect(cards.some((card) => card.title === 'TikTok creators who skip risky automation')).toBe(
			false
		);
		expect(cards.some((card) => card.title === 'TikTok creators')).toBe(true);
	});

	it('merges official-API copy into card 0 for Meta Muse Instagram (no duplicate card)', () => {
		const cards = resolveAgentChannelAudienceCards(
			[
				{
					iconName: 'House',
					iconClass: 'text-emerald-400',
					title: 'Brands & creators',
					description: 'Feed posts, Reels, and Stories on one calendar.',
					containerClass: 'h-full min-h-[18rem]'
				}
			],
			'meta-muse',
			'instagram',
			'Instagram',
			{ agentLabel: 'Meta Muse' }
		);
		expect(cards.map((card) => card.title)).toEqual([
			'Brands & creators',
			'Meta-owned channels first'
		]);
		expect(cards[0]?.description).toContain('Official Meta APIs');
		expect(cards.some((card) => card.title.includes('who avoid restrictions'))).toBe(
			false
		);
	});

	it('tailors Facebook official-API copy on agent × channel landings', () => {
		const cards = resolveAgentChannelAudienceCards(
			[BASE_AUDIENCE_CARD],
			'cue',
			'facebook',
			'Facebook',
			{ agentLabel: 'Cue' }
		);
		expect(cards.at(-1)?.title).toBe('Facebook creators who avoid policy strikes');
		expect(cards.at(-1)?.description).toContain('Graph API');
		expect(cards.at(-1)?.description).toContain('Message Cue');
	});

	it('uses Reddit extension autofill copy, not official API publish', () => {
		const cards = resolveAgentChannelAudienceCards(
			[BASE_AUDIENCE_CARD],
			'cue',
			'reddit',
			'Reddit',
			{ agentLabel: 'Cue' }
		);
		expect(cards.at(-1)?.title).toBe('Reddit posters who avoid ban risk');
		expect(cards.at(-1)?.description).toContain('autofill');
		expect(cards.at(-1)?.description).toContain('click Post');
		expect(cards.at(-1)?.description).not.toContain('official APIs with OAuth');
	});
});

describe('resolveMcpClientAudienceCards', () => {
	it('appends X-home-network for Grok Build and Meta-owned for Muse Code', () => {
		expect(getMcpClientEcosystemId('grok-build')).toBe('xai-grok');
		expect(getMcpClientEcosystemId('muse-code')).toBe('meta-consumer');
		expect(getMcpClientEcosystemId('android-studio')).toBe('google-gemini');
		expect(getMcpClientEcosystemId('antigravity-cli')).toBe('google-gemini');
		expect(resolveMcpClientAudienceCards([BASE_AUDIENCE_CARD], 'grok-build').at(-1)?.title).toBe(
			'X as your home network'
		);
		expect(resolveMcpClientAudienceCards([BASE_AUDIENCE_CARD], 'muse-code').at(-1)?.title).toBe(
			'Meta-owned channels first'
		);
		expect(resolveMcpClientAudienceCards([BASE_AUDIENCE_CARD], 'cursor')).toHaveLength(1);
		expect(getMcpClientEcosystemId('claude-code')).toBe('anthropic-claude');
		expect(resolveMcpClientAudienceCards([BASE_AUDIENCE_CARD], 'claude-code').at(-1)?.title).toBe(
			'Claude lab in one workspace'
		);
	});

	it('lands Grok Build and Muse Code with four WhoIsFor cards', () => {
		expect(getPublicMcpLandingBySlug('grok-build')?.audienceCards).toHaveLength(4);
		expect(getPublicMcpLandingBySlug('grok-build')?.audienceCards.at(-1)?.title).toBe(
			'X as your home network'
		);
		expect(getPublicMcpLandingBySlug('muse-code')?.audienceCards).toHaveLength(4);
		expect(getPublicMcpLandingBySlug('muse-code')?.audienceCards.at(-1)?.title).toBe(
			'Meta-owned channels first'
		);
		expect(getPublicMcpLandingBySlug('cursor')?.audienceCards).toHaveLength(3);
		expect(getPublicMcpLandingBySlug('android-studio')?.audienceCards).toHaveLength(4);
		expect(getPublicMcpLandingBySlug('android-studio')?.audienceCards.at(-1)?.title).toBe(
			'Gemini-first in Google’s toolchain'
		);
	});
});

describe('ecosystem grid copy', () => {
	it('emphasizes Meta-owned networks on the hub title and description', () => {
		expect(buildAgentHostEcosystemChannelSiblingGridHubTitle('Meta Muse', 'meta-muse')).toContain(
			'Meta channels first'
		);
		expect(
			buildAgentHostEcosystemChannelSiblingGridHubDescription('Meta Muse', 'meta-muse')
		).toContain('Facebook, Instagram, and Threads');
	});

	it('emphasizes X on Grok Bot hub copy', () => {
		expect(buildAgentHostEcosystemChannelSiblingGridHubTitle('Grok Bot', 'grok-bot')).toContain(
			'X first'
		);
		expect(
			buildAgentHostEcosystemChannelSiblingGridHubDescription('Grok Bot', 'grok-bot')
		).toContain('SpaceXSI');
	});

	it('uses xAI ecosystem hub copy on Grok Build and Cursor MCP landings', () => {
		for (const slug of ['grok-build', 'cursor'] as const) {
			const label = slug === 'grok-build' ? 'Grok Build' : 'Cursor';
			expect(buildAgentHostEcosystemChannelSiblingGridHubTitle(label, slug)).toContain(
				'X first'
			);
			expect(
				buildAgentHostEcosystemChannelSiblingGridHubDescription(label, slug)
			).toContain('Start with X');
		}
		expect(getMcpClientEcosystemId('cursor')).toBe('xai-grok');
	});
});

describe('AGENT_HOST_FIRST_CLASS_CHANNEL_BADGE', () => {
	it('is a non-empty label for UI badges', () => {
		expect(AGENT_HOST_FIRST_CLASS_CHANNEL_BADGE.length).toBeGreaterThan(0);
	});
});

describe('channel page ecosystem (/channels/{slug})', () => {
	it('maps X and Meta channels to ecosystem ids', () => {
		expect(getChannelPageEcosystemId('x')).toBe('xai-grok');
		expect(getChannelPageEcosystemId('facebook')).toBe('meta-consumer');
		expect(getChannelPageEcosystemId('youtube')).toBe('google-gemini');
		expect(buildPublicChannelEcosystemAudienceTailoredCard('x', 'X')?.title).toContain(
			'Grok Bot'
		);
	});

	it('pins gemini host then android-studio and antigravity-cli MCP for YouTube ecosystem', () => {
		const items = [
			{ slug: 'cursor', title: 'Cursor' },
			{ slug: 'antigravity-cli', title: 'Antigravity CLI' },
			{ slug: 'android-studio', title: 'Android Studio' },
			{ slug: 'gemini', title: 'Gemini Task' }
		];
		expect(
			sortAgentIntegrationsForEcosystem(items, 'gemini', 'agent-host').map((item) => item.slug)
		).toEqual(['gemini', 'cursor', 'antigravity-cli', 'android-studio']);
	});

	it('pins grok-build then cursor MCP for Grok Bot ecosystem', () => {
		const items = [
			{ slug: 'chatgpt', title: 'ChatGPT' },
			{ slug: 'cursor', title: 'Cursor' },
			{ slug: 'grok-build', title: 'Grok Build' }
		];
		expect(sortAgentIntegrationsForEcosystem(items, 'grok-bot', 'mcp-client').map((item) => item.slug)).toEqual(
			['grok-build', 'cursor', 'chatgpt']
		);
	});
});
