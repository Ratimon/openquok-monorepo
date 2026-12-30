import { describe, expect, it } from 'vitest';

import { publicLaunchShowcaseProductPostDisplayMode } from '$lib/launch-showcase/utils/product/publicLaunchShowcaseProductPostDisplayMode';

describe('publicLaunchShowcaseProductPostDisplayMode', () => {
	it('uses embed for Meta networks by default', () => {
		expect(publicLaunchShowcaseProductPostDisplayMode('instagram')).toBe('embed');
		expect(publicLaunchShowcaseProductPostDisplayMode('facebook')).toBe('embed');
		expect(publicLaunchShowcaseProductPostDisplayMode('threads')).toBe('embed');
	});

	it('falls back to API caption/thumb for non-embed platforms', () => {
		expect(publicLaunchShowcaseProductPostDisplayMode('x')).toBe('apiFallback');
		expect(publicLaunchShowcaseProductPostDisplayMode('youtube')).toBe('apiFallback');
	});

	it('honors owner preview API fallback override', () => {
		expect(
			publicLaunchShowcaseProductPostDisplayMode('instagram', { preferApiFallback: true })
		).toBe('apiFallback');
	});
});