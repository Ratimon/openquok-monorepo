import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
	getLastClientIncident,
	recordClientIncident,
	type ClientIncidentRecord
} from '$lib/observability/lastClientIncident';

const STORAGE_KEY = 'openquok:lastClientIncidents';

describe('lastClientIncident', () => {
	let store: Record<string, string>;

	beforeEach(() => {
		store = {};
		vi.stubGlobal('sessionStorage', {
			getItem: (key: string) => store[key] ?? null,
			setItem: (key: string, value: string) => {
				store[key] = value;
			},
			removeItem: (key: string) => {
				delete store[key];
			}
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('returns null when storage is empty', () => {
		expect(getLastClientIncident()).toBeNull();
	});

	it('keeps at most three incidents with newest first', () => {
		for (let i = 1; i <= 4; i++) {
			recordClientIncident({
				status: 500,
				method: 'GET',
				url: `/api/v1/test-${i}`,
				message: `error ${i}`
			});
		}

		const raw = store[STORAGE_KEY];
		expect(raw).toBeTruthy();
		const incidents = JSON.parse(raw) as ClientIncidentRecord[];
		expect(incidents).toHaveLength(3);
		expect(incidents[0]?.url).toBe('/api/v1/test-4');
		expect(getLastClientIncident()?.url).toBe('/api/v1/test-4');
	});

});