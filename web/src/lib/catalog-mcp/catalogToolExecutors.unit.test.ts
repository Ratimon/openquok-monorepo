import { describe, expect, it, vi } from 'vitest';

import type { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { LinkDirectoryRepository } from '$lib/link-directory/LinkDirectory.repository';

import {
	executeGetBuildBacklinksSite,
	executeGetListing,
	executeSearchPlaybooks
} from './catalogToolExecutors';
import type { CatalogMcpServerDeps } from './catalogToolTypes';
import { createServerCatalogMcpDeps } from './createCatalogMcpDeps';

function mockDeps(overrides: {
	listings?: Partial<ExtensionsHubPresenter>;
	linkDirectory?: Partial<LinkDirectoryRepository>;
}): CatalogMcpServerDeps {
	const base = createServerCatalogMcpDeps('https://www.example.test');
	return {
		...base,
		listings: { ...base.listings, ...overrides.listings } as ExtensionsHubPresenter,
		linkDirectory: { ...base.linkDirectory, ...overrides.linkDirectory } as LinkDirectoryRepository
	};
}

describe('catalogToolExecutors', () => {
	it('executeSearchPlaybooks uses build index before API when unfiltered', async () => {
		const loadPublishedStacksVm = vi.fn();
		const deps = mockDeps({
			listings: { loadPublishedStacksVm }
		});

		const result = await executeSearchPlaybooks({ query: 'carousel' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.results.some((row) => row.slug === 'viral-tiktok-carousel')).toBe(true);
		expect(loadPublishedStacksVm).not.toHaveBeenCalled();
	});

	it('executeSearchPlaybooks maps stack cards to search hits', async () => {
		const deps = mockDeps({
			listings: {
				loadPublishedStacksVm: vi.fn().mockResolvedValue({
					stacks: [
						{
							id: '1',
							title: 'Batch week',
							slug: 'batch-week',
							excerpt: 'Queue a week of posts',
							description: null,
							isOfficial: true,
							ownerUsername: 'openquok',
							category: { id: 'c', name: 'Workflows', slug: 'workflows' },
							tags: [{ id: 't', name: 'Threads', slug: 'threads' }]
						}
					],
					count: 1
				})
			}
		});

		const result = await executeSearchPlaybooks({ query: 'batch' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.results).toHaveLength(1);
		expect(result.data.results[0]?.url).toContain('/creators/openquok/playbooks/batch-week');
	});

	it('executeGetListing resolves building blocks before playbooks', async () => {
		const loadExtension = vi.fn().mockResolvedValue({
			id: 'ext-1',
			title: 'OpenQuok Core',
			slug: 'openquok-core',
			excerpt: null,
			description: 'MCP server',
			descriptionSkills: null,
			descriptionMcp: null,
			extensionType: 'both',
			installCommandSkills: null,
			installCommandMcp: null,
			clickUrl: null,
			clickUrlSkills: null,
			clickUrlMcp: null,
			mcpTools: [],
			skillCommands: [],
			mcpTransport: 'http',
			isOfficial: true,
			category: null,
			tags: [],
			owner: { username: 'openquok' }
		});
		const loadStack = vi.fn();

		const deps = mockDeps({
			listings: {
				loadPublishedExtensionBySlugVm: loadExtension,
				loadPublishedStackBySlugVm: loadStack
			}
		});

		const result = await executeGetListing({ slug: 'openquok-core' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.kind).toBe('building_block');
		expect(loadStack).not.toHaveBeenCalled();
	});

	it('executeGetBuildBacklinksSite returns site payload', async () => {
		const deps = mockDeps({
			linkDirectory: {
				getPublishedSiteBySlug: vi.fn().mockResolvedValue({
					id: 'site-1',
					slug: 'peerpush',
					title: 'PeerPush',
					siteUrl: 'https://peerpush.net',
					shortDescription: 'Launch community',
					longDescription: null,
					domainRating: 42,
					domainAuthority: null,
					monthlyVisits: null,
					category: null,
					tagSlugs: ['launch'],
					opportunities: []
				})
			}
		});

		const result = await executeGetBuildBacklinksSite({ slug: 'peerpush' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.url).toContain('/build-backlinks/peerpush');
		expect(result.data.site.slug).toBe('peerpush');
	});
});