import { describe, expect, it } from 'vitest';

import {
	isLaunchDirectoryAccountProductsPathname,
	resolveRouteDefaultTheme
} from '$lib/ui/daisyui/appThemes';

describe('resolveRouteDefaultTheme', () => {
	it('uses forest for marketing, home, and catalog surfaces', () => {
		expect(resolveRouteDefaultTheme('/')).toBe('lemonade');
		expect(resolveRouteDefaultTheme('/agents')).toBe('forest');
		expect(resolveRouteDefaultTheme('/agents/openquok-core')).toBe('forest');
		expect(resolveRouteDefaultTheme('/channels')).toBe('forest');
		expect(resolveRouteDefaultTheme('/blog')).toBe('forest');
		expect(resolveRouteDefaultTheme('/browser-extension')).toBe('forest');
		expect(resolveRouteDefaultTheme('/social-media-management')).toBe('forest');
		expect(resolveRouteDefaultTheme('/directory-submission-tool')).toBe('forest');
		expect(resolveRouteDefaultTheme('/social-media-posting-api')).toBe('forest');
		expect(resolveRouteDefaultTheme('/social-media-scheduling-api')).toBe('forest');
		expect(resolveRouteDefaultTheme('/pricing/directory')).toBe('forest');
	});

	it('uses lemonade for launch directory public routes', () => {
		expect(resolveRouteDefaultTheme('/charts')).toBe('lemonade');
		expect(resolveRouteDefaultTheme('/products/openquok')).toBe('lemonade');
		expect(resolveRouteDefaultTheme('/submit/new')).toBe('lemonade');
	});

	it('uses lemonade for account chart listings', () => {
		expect(isLaunchDirectoryAccountProductsPathname('/account/products')).toBe(true);
		expect(isLaunchDirectoryAccountProductsPathname('/account/products/openquok')).toBe(true);
		expect(resolveRouteDefaultTheme('/account/products/openquok')).toBe('lemonade');
		expect(resolveRouteDefaultTheme('/account/calendar')).toBe('forest');
	});
});