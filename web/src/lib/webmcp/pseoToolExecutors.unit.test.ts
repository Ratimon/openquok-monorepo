import { describe, expect, it, vi } from 'vitest';

import {
	executeGetPublicChannel,
	executeGetPublicPageContext,
	executeListAgentIntegrations,
	executeNavigateToPage
} from '$lib/webmcp/pseoToolExecutors';

const siteUrl = 'https://www.example.test';

describe('pseoToolExecutors', () => {
	it('navigate_to_page rejects workspace paths', () => {
		const navigate = vi.fn();
		const result = executeNavigateToPage({ path: '/account' }, {
			siteUrl,
			pathname: '/',
			navigate
		});
		expect(result.ok).toBe(false);
		expect(navigate).not.toHaveBeenCalled();
	});

	it('navigate_to_page accepts marketing paths', () => {
		const navigate = vi.fn();
		const result = executeNavigateToPage({ path: '/channels/x' }, {
			siteUrl,
			pathname: '/',
			navigate
		});
		expect(result).toEqual({ ok: true, data: { path: '/channels/x', navigated: true } });
		expect(navigate).toHaveBeenCalledWith('/channels/x');
	});

	it('get_public_channel returns channel payload', () => {
		const result = executeGetPublicChannel({ slug: 'x' }, {
			siteUrl,
			pathname: '/',
			navigate: vi.fn()
		});
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.data.channel.slug).toBe('x');
			expect(result.data.channel.audienceCards.length).toBeLessThanOrEqual(6);
		}
	});

	it('list_agent_integrations filters by channel', () => {
		const result = executeListAgentIntegrations({ channelSlug: 'x' }, {
			siteUrl,
			pathname: '/',
			navigate: vi.fn()
		});
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.data.channelSlug).toBe('x');
			expect(result.data.count).toBeGreaterThan(0);
		}
	});

	it('get_public_page_context on channel route suggests catalog tools', () => {
		const result = executeGetPublicPageContext({
			siteUrl,
			pathname: '/channels/x',
			navigate: vi.fn()
		});
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.data.routeKind).toBe('channel_landing');
			expect(result.data.suggestedTools).toBeDefined();
		}
	});

	it('get_public_page_context on playbooks hub includes suggested catalog params', () => {
		const result = executeGetPublicPageContext({
			siteUrl,
			pathname: '/playbooks/categories/growth',
			navigate: vi.fn()
		});
		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.data.hub).toBe('playbooks');
			expect(result.data.suggestedCatalogTools).toMatchObject({
				search_playbooks: { categorySlug: 'growth' }
			});
		}
	});
});