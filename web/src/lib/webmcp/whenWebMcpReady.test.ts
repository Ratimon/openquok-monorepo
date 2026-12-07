import { afterEach, describe, expect, it, vi } from 'vitest';

import { whenWebMcpReady } from '$lib/webmcp/whenWebMcpReady';

describe('whenWebMcpReady', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('resolves immediately when modelContext is already present', async () => {
		const modelContext = { registerTool: vi.fn() };
		vi.stubGlobal('document', { modelContext });

		await expect(whenWebMcpReady(100)).resolves.toBe(modelContext);
	});

	it('rejects in non-browser environments', async () => {
		vi.stubGlobal('document', undefined);

		await expect(whenWebMcpReady(100)).rejects.toThrow(/browser document/);
	});
});