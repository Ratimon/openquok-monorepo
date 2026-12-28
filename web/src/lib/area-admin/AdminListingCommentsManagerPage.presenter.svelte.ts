import type { AdminListingCommentVm } from '$lib/extensions-hub/extensions-hub.types';
import type { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';

export class AdminListingCommentsManagerPagePresenter {
	public commentsToManageVm: AdminListingCommentVm[] = $state([]);
	public loading = $state(false);
	public showToastMessage = $state(false);
	public toastMessage = $state('');

	constructor(
		private readonly extensionsHubPresenter: ExtensionsHubPresenter,
		private readonly extensionsHubRepository: ListingRepository
	) {}

	public async loadComments(fetch?: typeof globalThis.fetch): Promise<AdminListingCommentVm[]> {
		this.loading = true;
		try {
			const comments = await this.extensionsHubPresenter.loadAdminCommentsVm({ limit: 100 }, fetch);
			this.commentsToManageVm = comments;
			return this.commentsToManageVm;
		} finally {
			this.loading = false;
		}
	}

	public patchCommentApproved(commentId: string): void {
		this.commentsToManageVm = this.commentsToManageVm.map((c) =>
			c.id === commentId ? { ...c, isApproved: true } : c
		);
	}

	public removeComment(commentId: string): void {
		this.commentsToManageVm = this.commentsToManageVm.filter((c) => c.id !== commentId);
	}

	public async handleApproveComment(commentId: string, fetch?: typeof globalThis.fetch): Promise<void> {
		const resultPm = await this.extensionsHubRepository.approveComment(commentId, fetch);

		if (resultPm.ok) {
			this.patchCommentApproved(commentId);
			this.showToastMessage = true;
			this.toastMessage = 'Comment approved.';
		} else {
			this.showToastMessage = true;
			this.toastMessage = resultPm.error || 'Failed to approve comment.';
		}
	}
}
