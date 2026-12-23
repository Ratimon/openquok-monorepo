import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { sanitizeLaunchShowcaseProductUpdateBodyHtml } from '$lib/launch-showcase/utils/product-updates/sanitizeLaunchShowcaseProductUpdateBodyHtml';
import { toast } from '$lib/ui/sonner';

export type ProductUpdatesListQuery = { limit?: number; offset?: number };

export type LoadProductUpdatesOptions = {
	/** Sets pagination for this and later reloads; pass `null` for the full account-manager list. */
	listQuery?: ProductUpdatesListQuery | null;
};

export type LaunchShowcaseProductUpdateMetricsSnapshotViewModel = {
	followerCount?: number;
	reviewCount?: number;
	averageRating?: number | null;
};

export type LaunchShowcaseProductUpdateAuthorViewModel = {
	userId: string;
	username: string | null;
	fullName: string | null;
	avatarUrl: string | null;
	isMaker: boolean;
};

export type LaunchShowcaseProductUpdateCommentViewModel = {
	id: string;
	author: LaunchShowcaseProductUpdateAuthorViewModel;
	body: string;
	createdAt: string;
	likeCount: number;
	viewerLiked: boolean;
	replies: LaunchShowcaseProductUpdateCommentViewModel[];
};

export type LaunchShowcaseProductUpdateViewModel = {
	id: string;
	title: string | null;
	body: string;
	author: LaunchShowcaseProductUpdateAuthorViewModel;
	metricsSnapshot: LaunchShowcaseProductUpdateMetricsSnapshotViewModel | null;
	createdAt: string;
	updatedAt: string;
	likeCount: number;
	viewerLiked: boolean;
	commentCount: number;
	comments: LaunchShowcaseProductUpdateCommentViewModel[];
};

export type LaunchShowcaseProductUpdatesPageViewModel = {
	totalCount: number;
	limit: number;
	offset: number;
	updates: LaunchShowcaseProductUpdateViewModel[];
	viewerCanPost: boolean;
};

export class LaunchShowcaseProductUpdatesPresenter {
	pageVm = $state<LaunchShowcaseProductUpdatesPageViewModel | null>(null);
	loading = $state(false);
	loadFailed = $state(false);
	togglingUpdateLikeId = $state<string | null>(null);
	togglingCommentLikeId = $state<string | null>(null);
	submittingCommentUpdateId = $state<string | null>(null);
	submittingReplyCommentId = $state<string | null>(null);
	creatingUpdate = $state(false);
	patchingUpdateId = $state<string | null>(null);
	deletingUpdateId = $state<string | null>(null);

	/** Non-reactive; set via `load(..., { listQuery })` so public cap does not trip Svelte effect loops. */
	private reloadListQuery: ProductUpdatesListQuery | undefined = undefined;

	seedPageVm(initial: LaunchShowcaseProductUpdatesPageViewModel | null | undefined): void {
		if (!initial || this.pageVm) return;
		this.pageVm = initial;
		this.loadFailed = false;
	}

	async load(slug: string, options?: LoadProductUpdatesOptions): Promise<void> {
		if (options && 'listQuery' in options) {
			this.reloadListQuery = options.listQuery ?? undefined;
		}
		this.loading = true;
		this.loadFailed = false;
		try {
			const next = await launchShowcaseRepository.getProductUpdates(slug, this.reloadListQuery);
			if (next) {
				this.pageVm = next;
			} else if (!this.pageVm) {
				this.loadFailed = true;
			}
		} catch {
			if (!this.pageVm) {
				this.loadFailed = true;
			}
		} finally {
			this.loading = false;
		}
	}

	async toggleUpdateLike(slug: string, updateId: string, viewerLiked: boolean): Promise<void> {
		this.togglingUpdateLikeId = updateId;
		try {
			const result = await launchShowcaseRepository.toggleProductUpdateLike(updateId, viewerLiked);
			if (!result.ok) {
				toast.error(result.error);
				return;
			}
			await this.load(slug);
		} finally {
			this.togglingUpdateLikeId = null;
		}
	}

	async toggleCommentLike(
		slug: string,
		commentId: string,
		viewerLiked: boolean
	): Promise<void> {
		this.togglingCommentLikeId = commentId;
		try {
			const result = await launchShowcaseRepository.toggleProductUpdateCommentLike(
				commentId,
				viewerLiked
			);
			if (!result.ok) {
				toast.error(result.error);
				return;
			}
			await this.load(slug);
		} finally {
			this.togglingCommentLikeId = null;
		}
	}

	async addComment(slug: string, updateId: string, body: string): Promise<boolean> {
		const trimmed = body.trim();
		if (!trimmed) return false;
		this.submittingCommentUpdateId = updateId;
		try {
			const result = await launchShowcaseRepository.createProductUpdateComment(updateId, trimmed);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Comment posted.');
			await this.load(slug);
			return true;
		} finally {
			this.submittingCommentUpdateId = null;
		}
	}

	async addReply(slug: string, commentId: string, body: string): Promise<boolean> {
		const trimmed = body.trim();
		if (!trimmed) return false;
		this.submittingReplyCommentId = commentId;
		try {
			const result = await launchShowcaseRepository.createProductUpdateCommentReply(
				commentId,
				trimmed
			);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Reply posted.');
			await this.load(slug);
			return true;
		} finally {
			this.submittingReplyCommentId = null;
		}
	}

	async publishUpdate(params: {
		entryId: string;
		organizationId: string;
		slug: string;
		title?: string | null;
		body: string;
		captureMetricsSnapshot?: boolean;
	}): Promise<boolean> {
		this.creatingUpdate = true;
		try {
			const body = sanitizeLaunchShowcaseProductUpdateBodyHtml(params.body);
			const result = await launchShowcaseRepository.createProductUpdate({
				entryId: params.entryId,
				organizationId: params.organizationId,
				title: params.title,
				body,
				captureMetricsSnapshot: params.captureMetricsSnapshot
			});
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Update published. Followers were notified in-app.');
			await this.load(params.slug);
			return true;
		} finally {
			this.creatingUpdate = false;
		}
	}

	async saveUpdate(
		slug: string,
		updateId: string,
		patch: { title?: string | null; body?: string }
	): Promise<boolean> {
		this.patchingUpdateId = updateId;
		try {
			const sanitizedPatch =
				patch.body !== undefined
					? { ...patch, body: sanitizeLaunchShowcaseProductUpdateBodyHtml(patch.body) }
					: patch;
			const result = await launchShowcaseRepository.patchProductUpdate(updateId, sanitizedPatch);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Update saved.');
			await this.load(slug);
			return true;
		} finally {
			this.patchingUpdateId = null;
		}
	}

	async removeUpdate(slug: string, updateId: string): Promise<boolean> {
		this.deletingUpdateId = updateId;
		try {
			const result = await launchShowcaseRepository.deleteProductUpdate(updateId);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Update removed.');
			await this.load(slug);
			return true;
		} finally {
			this.deletingUpdateId = null;
		}
	}
}

export const launchShowcaseProductUpdatesPresenter = new LaunchShowcaseProductUpdatesPresenter();