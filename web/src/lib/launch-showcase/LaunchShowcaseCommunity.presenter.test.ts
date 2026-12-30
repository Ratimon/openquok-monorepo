import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';

import { describe, expect, it, vi, beforeEach } from 'vitest';

import { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import { ApiError } from '$lib/core/HttpGateway';

import {
	GetSuccessfulLaunchShowcaseNoteVmStub,
	LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB
} from '$tests/utils/GetSuccessfulLaunchShowcaseNoteVmStub';

vi.mock('$lib/ui/sonner', () => ({
	toast: {
		error: vi.fn(),
		success: vi.fn()
	}
}));

function unauthorizedApiError(): ApiError {
	return new ApiError('Request failed with status 401', {
		status: 401,
		statusText: 'Unauthorized',
		headers: {},
		data: { message: 'Unauthorized' },
		request: {
			url: '/api/v1/launch-showcase/post-groups/x/notes',
			method: 'POST' as never
		},
		ok: false
	});
}

describe('LaunchShowcaseCommunityPresenter', () => {
	let repository: LaunchShowcaseRepository;
	let presenter: LaunchShowcaseCommunityPresenter;

	beforeEach(() => {
		repository = {
			createPostGroupNote: vi.fn(),
			rateNote: vi.fn()
		} as unknown as LaunchShowcaseRepository;
		presenter = new LaunchShowcaseCommunityPresenter(repository);
		vi.clearAllMocks();
	});

	describe('when a visitor posts a community note', () => {
		it('should reject answers shorter than 20 characters without calling the API', async () => {
			const result = await presenter.postNote({
				organizationId: 'org-visitor',
				postGroupId: 'post-group-1',
				promptKey: 'why_working',
				body: 'Too short'
			});

			expect(result).toBe('failed');
			expect(repository.createPostGroupNote).not.toHaveBeenCalled();
		});

		it('should create a note on an approved chart post when the answer qualifies', async () => {
			const created = GetSuccessfulLaunchShowcaseNoteVmStub({ id: 'note-created-1' });
			vi.mocked(repository.createPostGroupNote).mockResolvedValue(created);

			const result = await presenter.postNote({
				organizationId: 'org-visitor',
				postGroupId: 'post-group-peer',
				promptKey: 'why_working',
				body: LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB
			});

			expect(result).toBe('ok');
			expect(repository.createPostGroupNote).toHaveBeenCalledWith(
				'org-visitor',
				'post-group-peer',
				expect.objectContaining({
					promptKey: 'why_working',
					body: LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB
				})
			);
		});

		it('should return auth_required when the API responds with 401', async () => {
			vi.mocked(repository.createPostGroupNote).mockRejectedValue(unauthorizedApiError());

			const result = await presenter.postNote({
				organizationId: 'org-visitor',
				postGroupId: 'post-group-1',
				promptKey: 'why_working',
				body: LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB
			});

			expect(result).toBe('auth_required');
		});
	});

	describe('when a visitor rates someone else’s community note', () => {
		it('should persist a helpful rating when the API succeeds', async () => {
			vi.mocked(repository.rateNote).mockResolvedValue(true);

			const result = await presenter.rateTopNote('note-peer-1', 'helpful');

			expect(result).toBe('ok');
			expect(repository.rateNote).toHaveBeenCalledWith('note-peer-1', 'helpful');
		});

		it('should return auth_required when rating without a session', async () => {
			vi.mocked(repository.rateNote).mockRejectedValue(unauthorizedApiError());

			const result = await presenter.rateTopNote('note-peer-1', 'somewhat_helpful');

			expect(result).toBe('auth_required');
		});

		it('should surface failure when the API rejects the rating', async () => {
			vi.mocked(repository.rateNote).mockResolvedValue(false);

			const result = await presenter.rateTopNote('note-peer-1', 'not_helpful');

			expect(result).toBe('failed');
		});
	});
});