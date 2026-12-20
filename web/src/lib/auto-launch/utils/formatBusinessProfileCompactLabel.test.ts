import { describe, expect, it } from 'vitest';

import { formatBusinessProfileCompactLabel } from '$lib/auto-launch/utils/formatBusinessProfileCompactLabel';

describe('formatBusinessProfileCompactLabel', () => {
	it('joins name and tagline with a dash', () => {
		expect(formatBusinessProfileCompactLabel('OpenQuok', 'Save hours')).toBe(
			'OpenQuok - Save hours'
		);
	});

	it('returns name when tagline is empty', () => {
		expect(formatBusinessProfileCompactLabel('OpenQuok', null)).toBe('OpenQuok');
		expect(formatBusinessProfileCompactLabel('OpenQuok', '   ')).toBe('OpenQuok');
	});
});