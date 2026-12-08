import { describe, expect, it } from 'vitest';

import { preloadDocsRegistry } from '$lib/docs/content';
import { docsSidebarGeneral } from '$lib/docs/constants';
import {
	docsTabHref,
	generateNavigationFromSidebar,
	getDocsTabIdFromPathname,
	getDocsTabIdFromSlug,
	isDocsNavItemActive,
	resolveDocsLocaleFromPathname
} from '$lib/docs/navigation';

describe('generateNavigationFromSidebar', () => {
	it('includes section index pages (e.g. saved Overview) alongside child pages', async () => {
		await preloadDocsRegistry();
		const nav = generateNavigationFromSidebar(docsSidebarGeneral);
		const saved = nav.find((section) => section.title === 'Saved');
		expect(saved?.items.some((item) => item.href === '/docs/saved' && item.title === 'Overview')).toBe(
			true
		);
	});
});

describe('resolveDocsLocaleFromPathname', () => {
	it('returns es for localized docs paths', () => {
		expect(resolveDocsLocaleFromPathname('/docs/es/documentation-contribution/configuration')).toBe(
			'es'
		);
	});

	it('returns undefined for default English docs paths', () => {
		expect(resolveDocsLocaleFromPathname('/docs/documentation-contribution/configuration')).toBe(
			undefined
		);
	});
});

describe('getDocsTabIdFromPathname', () => {
	it.each([
		['/docs', 'general'],
		['/docs/', 'general'],
		['/docs/getting-started', 'general'],
		['/docs/getting-started/quickstart', 'general'],
		['/docs/channels/connect', 'general'],
		['/docs/getting-started-for-cli', 'cli'],
		['/docs/getting-started-for-mcp', 'mcp'],
		['/docs/getting-started-for-public-api', 'public-api'],
		['/docs/cloud', 'cloud'],
		['/docs/cloud/trial', 'cloud'],
		['/docs/billing/limits', 'cloud'],
		['/docs/installation', 'self-hosting'],
		['/docs/installation/docker-compose', 'self-hosting'],
		['/docs/directory-integration', 'self-hosting'],
		['/docs/directory-integration/peerpush', 'self-hosting'],
		['/docs/directory-integration/open-launch', 'self-hosting'],
		['/docs/directory-integration/devhunt', 'self-hosting'],
		['/docs/getting-started-for-cli', 'cli'],
		['/docs/cli-usages', 'cli'],
		['/docs/getting-started-for-mcp', 'mcp'],
		['/docs/getting-started-for-public-api', 'public-api'],
		['/docs/oauth2-for-apps', 'oauth-for-apps'],
		['/docs/oauth2-for-apps/implementation', 'oauth-for-apps'],
		['/docs/public-api-providers', 'public-api'],
		['/docs/public-api-providers/threads', 'public-api'],
		['/docs/developer-guidelines', 'contributing'],
		['/docs/contribution-opportunities', 'contributing'],
		['/docs/contribution-opportunities/humanizer-languages', 'contributing'],
		['/docs/not-a-real-section', 'general']
	] as const)('%s → %s', (pathname, tabId) => {
		expect(getDocsTabIdFromPathname(pathname)).toBe(tabId);
	});

	it('treats a non-default locale prefix as the same tab', () => {
		expect(getDocsTabIdFromPathname('/docs/es')).toBe('general');
		expect(getDocsTabIdFromPathname('/docs/es/cloud')).toBe('cloud');
		expect(getDocsTabIdFromPathname('/docs/es/installation')).toBe('self-hosting');
		expect(getDocsTabIdFromPathname('/docs/es/getting-started-for-cli')).toBe('cli');
	});
});

describe('getDocsTabIdFromSlug', () => {
	it.each([
		['', 'general'],
		['getting-started', 'general'],
		['getting-started/quickstart', 'general'],
		['channels/connect', 'general'],
		['cloud', 'cloud'],
		['cloud/trial', 'cloud'],
		['billing/limits', 'cloud'],
		['installation', 'self-hosting'],
		['directory-integration', 'self-hosting'],
		['directory-integration/peerpush', 'self-hosting'],
		['directory-integration/open-launch', 'self-hosting'],
		['directory-integration/devhunt', 'self-hosting'],
		['getting-started-for-cli', 'cli'],
		['getting-started-for-mcp', 'mcp'],
		['getting-started-for-public-api', 'public-api'],
		['oauth2-for-apps', 'oauth-for-apps'],
		['oauth2-for-apps/implementation', 'oauth-for-apps'],
		['public-api-providers', 'public-api'],
		['public-api-providers/threads', 'public-api'],
		['developer-guidelines', 'contributing'],
		['contribution-opportunities', 'contributing'],
		['contribution-opportunities/humanizer-languages', 'contributing'],
		['mystery-page', 'general']
	] as const)('%s → %s', (slug, tabId) => {
		expect(getDocsTabIdFromSlug(slug)).toBe(tabId);
	});
});

describe('isDocsNavItemActive', () => {
	it('highlights Overview when the URL is the General tab landing alias', () => {
		expect(isDocsNavItemActive('/docs', '/docs/getting-started')).toBe(true);
		expect(isDocsNavItemActive('/docs/', '/docs/getting-started')).toBe(true);
		expect(isDocsNavItemActive('/docs/es', '/docs/es/getting-started')).toBe(true);
		expect(isDocsNavItemActive('/docs/es/', '/docs/es/getting-started')).toBe(true);
	});

	it('does not treat other General pages as the landing alias', () => {
		expect(isDocsNavItemActive('/docs', '/docs/getting-started/quickstart')).toBe(false);
		expect(isDocsNavItemActive('/docs', '/docs/getting-started-for-cli')).toBe(false);
	});

	it('uses prefix matching for normal docs paths', () => {
		expect(isDocsNavItemActive('/docs/getting-started', '/docs/getting-started')).toBe(true);
		expect(
			isDocsNavItemActive('/docs/getting-started/quickstart', '/docs/getting-started')
		).toBe(true);
		expect(isDocsNavItemActive('/docs/cloud', '/docs/cloud')).toBe(true);
		expect(isDocsNavItemActive('/docs/cloud/trial', '/docs/cloud')).toBe(true);
	});
});

describe('docsTabHref', () => {
	it('uses /docs for General and the tab home for every other tab', () => {
		expect(docsTabHref('general')).toBe('/docs');
		expect(docsTabHref('cloud')).toBe('/docs/cloud');
		expect(docsTabHref('self-hosting')).toBe('/docs/getting-started-for-dev');
		expect(docsTabHref('cli')).toBe('/docs/getting-started-for-cli');
		expect(docsTabHref('mcp')).toBe('/docs/getting-started-for-mcp');
		expect(docsTabHref('public-api')).toBe('/docs/getting-started-for-public-api');
		expect(docsTabHref('oauth-for-apps')).toBe('/docs/oauth2-for-apps');
		expect(docsTabHref('contributing')).toBe('/docs/developer-guidelines');
	});

	it('falls back to English tab URLs when the locale has no pages for that tab', () => {
		expect(docsTabHref('cloud', 'es')).toBe('/docs/cloud');
		expect(docsTabHref('self-hosting', 'es')).toBe('/docs/es/getting-started-for-dev');
	});
});
