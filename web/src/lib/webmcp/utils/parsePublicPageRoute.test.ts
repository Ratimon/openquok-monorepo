import { describe, expect, it } from 'vitest';

import { parsePublicPageRoute } from '$lib/webmcp/utils/parsePublicPageRoute';

describe('parsePublicPageRoute', () => {
	it('parses channel landings', () => {
		expect(parsePublicPageRoute('/channels/x')).toEqual({
			kind: 'channel_landing',
			pathname: '/channels/x',
			channelSlug: 'x'
		});
	});

	it('parses agent and agent×channel landings', () => {
		expect(parsePublicPageRoute('/agents/cursor')).toEqual({
			kind: 'agent_landing',
			pathname: '/agents/cursor',
			agentSlug: 'cursor'
		});
		expect(parsePublicPageRoute('/agents/grok-bot/x')).toEqual({
			kind: 'agent_channel_landing',
			pathname: '/agents/grok-bot/x',
			agentSlug: 'grok-bot',
			channelSlug: 'x'
		});
	});

	it('parses catalog hub filters', () => {
		expect(parsePublicPageRoute('/playbooks/categories/growth')).toEqual({
			kind: 'catalog_hub',
			pathname: '/playbooks/categories/growth',
			hub: 'playbooks',
			categorySlug: 'growth'
		});
		expect(parsePublicPageRoute('/build-backlinks/tags/dofollow')).toEqual({
			kind: 'catalog_hub',
			pathname: '/build-backlinks/tags/dofollow',
			hub: 'build_backlinks',
			tagSlug: 'dofollow'
		});
		expect(parsePublicPageRoute('/pricing')).toEqual({
			kind: 'catalog_hub',
			pathname: '/pricing',
			hub: 'pricing'
		});
	});
});