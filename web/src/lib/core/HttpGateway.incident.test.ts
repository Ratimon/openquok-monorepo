import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { HttpGateway, HttpMethod, userFacingApiErrorMessage } from '$lib/core/HttpGateway';
import { getLastClientIncident } from '$lib/observability/lastClientIncident';

describe('HttpGateway client incidents', () => {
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

	it('records request id and message on failed JSON responses', async () => {
		const gateway = new HttpGateway('');
		const fetchMock = vi.fn().mockResolvedValue(
			new Response('not-json', {
				status: 500,
				headers: { 'x-request-id': 'trace-abc', 'content-type': 'application/json' }
			})
		);

		await expect(
			gateway.request({
				url: '/api/v1/posts',
				method: HttpMethod.GET,
				fetch: fetchMock
			})
		).rejects.toThrow('500');

		const incident = getLastClientIncident();
		expect(incident?.requestId).toBe('trace-abc');
		expect(incident?.status).toBe(500);
		expect(incident?.url).toBe('/api/v1/posts');
		expect(incident?.message).not.toContain('Reference:');
	});

	it('appends reference to user-facing 5xx messages when request id is known', async () => {
		const gateway = new HttpGateway('');
		const fetchMock = vi.fn().mockResolvedValue(
			new Response(JSON.stringify({ success: false, error: { message: 'Boom' }, requestId: 'rid-9' }), {
				status: 503,
				statusText: 'Service Unavailable',
				headers: { 'content-type': 'application/json' }
			})
		);

		try {
			await gateway.request({
				url: '/api/v1/health',
				method: HttpMethod.GET,
				fetch: fetchMock
			});
		} catch (error) {
			const message = userFacingApiErrorMessage(error, 'Request failed');
			expect(message).toContain('Boom');
			expect(message).toContain('Reference: rid-9');
		}
	});
});