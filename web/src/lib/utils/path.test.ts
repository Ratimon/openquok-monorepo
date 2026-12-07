import { beforeEach, describe, expect, it, vi } from 'vitest';

const pathsState = vi.hoisted(() => ({ base: '' }));

vi.mock('$app/paths', () => ({
	get base() {
		return pathsState.base;
	}
}));

import { configuredAppBasePath, url } from '$lib/utils/path';

describe('url', () => {
	beforeEach(() => {
		pathsState.base = '';
	});

	it('returns root-absolute paths when Kit base is empty', () => {
		expect(url('/pwa/favicon.svg')).toBe('/pwa/favicon.svg');
		expect(url('/sign-up')).toBe('/sign-up');
	});

	it('ignores per-page relative Kit base (paths.relative SSR)', () => {
		pathsState.base = '../..';
		expect(url('/pwa/favicon.svg')).toBe('/pwa/favicon.svg');
		expect(url('/sign-up')).toBe('/sign-up');
	});

	it('prefixes configured deploy base', () => {
		pathsState.base = '/myapp';
		expect(url('/pwa/favicon.svg')).toBe('/myapp/pwa/favicon.svg');
		expect(configuredAppBasePath()).toBe('/myapp');
	});

	it('leaves absolute http(s) URLs unchanged', () => {
		pathsState.base = '..';
		expect(url('https://example.com/x')).toBe('https://example.com/x');
	});
});