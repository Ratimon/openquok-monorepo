import { describe, expect, it } from 'vitest';

import { createServerCatalogMcpDeps } from './createCatalogMcpDeps';
import { executeGetPricingSummary } from './pricingToolExecutors';

describe('executeGetPricingSummary', () => {
	const deps = createServerCatalogMcpDeps('https://www.example.test');

	it('returns plan cards for the default monthly catalog', () => {
		const result = executeGetPricingSummary({}, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.period).toBe('MONTHLY');
		expect(result.data.plans.length).toBeGreaterThanOrEqual(3);
		expect(result.data.compareRowCount).toBeGreaterThan(10);
	});

	it('accepts YEARLY period', () => {
		const result = executeGetPricingSummary({ period: 'YEARLY' }, deps);
		expect(result.ok).toBe(true);
		if (!result.ok) return;
		expect(result.data.period).toBe('YEARLY');
	});
});