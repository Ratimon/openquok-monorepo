import { describe, expect, it, vi } from 'vitest';

import { HttpGateway, resolveRequestAbortSignal } from '$lib/core/HttpGateway';

describe('resolveRequestAbortSignal', () => {
	it('returns caller signal when no timeout', () => {
		const controller = new AbortController();
		expect(resolveRequestAbortSignal({ signal: controller.signal })).toBe(controller.signal);
	});

	it('returns undefined when neither signal nor timeout is set', () => {
		expect(resolveRequestAbortSignal({})).toBeUndefined();
	});
});

describe('HttpGateway fetch signal', () => {
	it('attaches merged timeout signal to fetch', async () => {
		let receivedSignal: AbortSignal | undefined;
		const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
			receivedSignal = init?.signal ?? undefined;
			return new Response('{"ok":true}', {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			});
		});

		const gateway = new HttpGateway('');
		await gateway.get('/test', undefined, { fetch: fetchMock, timeout: 30_000 });

		expect(fetchMock).toHaveBeenCalledOnce();
		expect(receivedSignal).toBeDefined();
		expect(receivedSignal?.aborted).toBe(false);
	});

	it('aborts fetch when timeout elapses', async () => {
		const fetchMock = vi.fn((_url: string, init?: RequestInit) => {
			return new Promise<Response>((_resolve, reject) => {
				const signal = init?.signal;
				if (!signal) {
					reject(new Error('missing signal'));
					return;
				}
				signal.addEventListener('abort', () => {
					reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
				});
			});
		});

		const gateway = new HttpGateway('');
		await expect(
			gateway.get('/slow', undefined, { fetch: fetchMock, timeout: 20 })
		).rejects.toMatchObject({ name: 'TimeoutError' });
	});
});