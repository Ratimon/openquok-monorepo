import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/ui/sonner', () => ({
	toast: {
		success: vi.fn()
	}
}));

vi.mock('$app/navigation', () => ({
	goto: vi.fn()
}));

import { goto } from '$app/navigation';
import { toast } from '$lib/ui/sonner';
import { showExtensionsHubBookmarkToast } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';

describe('showExtensionsHubBookmarkToast', () => {
	beforeEach(() => {
		vi.mocked(toast.success).mockClear();
		vi.mocked(goto).mockClear();
	});

	it('shows Saved → Libs → Bookmarked copy for building blocks', () => {
		showExtensionsHubBookmarkToast(true, 'extension');

		expect(toast.success).toHaveBeenCalledWith(
			'Building block bookmarked. Create your own under Saved → Libs → Bookmarked.',
			expect.objectContaining({
				action: expect.objectContaining({ label: 'Create' })
			})
		);
	});

	it('uses Playbook label for stacks', () => {
		showExtensionsHubBookmarkToast(true, 'stack');

		expect(toast.success).toHaveBeenCalledWith(
			'Playbook bookmarked. Create your own under Saved → Libs → Bookmarked.',
			expect.objectContaining({
				action: expect.objectContaining({ label: 'Create' })
			})
		);
	});

	it('shows removed message when unbookmarking', () => {
		showExtensionsHubBookmarkToast(false);

		expect(toast.success).toHaveBeenCalledWith('Bookmark removed.');
	});
});
