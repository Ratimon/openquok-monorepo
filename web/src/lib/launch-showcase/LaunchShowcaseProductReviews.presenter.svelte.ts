import { launchShowcaseRepository } from '$lib/launch-showcase/index';
import { toast } from '$lib/ui/sonner';

export type LaunchShowcaseProductReviewAuthorViewModel = {
	userId: string;
	username: string | null;
	fullName: string | null;
	avatarUrl: string | null;
};

export type LaunchShowcaseProductReviewReplyViewModel = {
	id: string;
	author: LaunchShowcaseProductReviewAuthorViewModel;
	body: string;
	createdAt: string;
};

export type LaunchShowcaseProductReviewViewModel = {
	id: string;
	rating: number;
	body: string | null;
	author: LaunchShowcaseProductReviewAuthorViewModel;
	createdAt: string;
	makerReply: LaunchShowcaseProductReviewReplyViewModel | null;
	viewerReported: boolean;
};

export type LaunchShowcaseProductReviewsPageViewModel = {
	summary: {
		reviewCount: number;
		ratingCount: number;
		averageRating: number | null;
		makerRepliedReviewCount: number;
	};
	reviews: LaunchShowcaseProductReviewViewModel[];
	viewerReview: { rating: number; body: string | null } | null;
	viewerCanReview: boolean;
	viewerCanReplyAsMaker: boolean;
};

export class LaunchShowcaseProductReviewsPresenter {
	pageVm = $state<LaunchShowcaseProductReviewsPageViewModel | null>(null);
	loading = $state(false);
	loadFailed = $state(false);
	submittingReview = $state(false);
	submittingReplyReviewId = $state<string | null>(null);
	reportingReviewId = $state<string | null>(null);

	seedPageVm(initial: LaunchShowcaseProductReviewsPageViewModel | null | undefined): void {
		if (initial) {
			this.pageVm = initial;
			this.loadFailed = false;
		}
	}

	async load(slug: string): Promise<void> {
		this.loading = true;
		this.loadFailed = false;
		try {
			const next = await launchShowcaseRepository.getProductReviews(slug);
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

	async saveReview(
		slug: string,
		params: { rating: number; body: string }
	): Promise<boolean> {
		this.submittingReview = true;
		try {
			const trimmed = params.body.trim();
			const result = await launchShowcaseRepository.upsertProductReview(slug, {
				rating: params.rating,
				body: trimmed.length > 0 ? trimmed : null
			});
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success(trimmed.length > 0 ? 'Review saved.' : 'Rating saved.');
			await this.load(slug);
			return true;
		} finally {
			this.submittingReview = false;
		}
	}

	async saveMakerReply(slug: string, reviewId: string, body: string): Promise<boolean> {
		const trimmed = body.trim();
		if (!trimmed) return false;
		this.submittingReplyReviewId = reviewId;
		try {
			const result = await launchShowcaseRepository.replyToProductReview(reviewId, trimmed);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			toast.success('Reply published.');
			await this.load(slug);
			return true;
		} finally {
			this.submittingReplyReviewId = null;
		}
	}

	async reportReview(slug: string, reviewId: string): Promise<void> {
		this.reportingReviewId = reviewId;
		try {
			const result = await launchShowcaseRepository.reportProductReview(reviewId);
			if (!result.ok) {
				toast.error(result.error);
				return;
			}
			toast.success('Report submitted. Thanks for helping keep reviews useful.');
			await this.load(slug);
		} finally {
			this.reportingReviewId = null;
		}
	}
}

export const launchShowcaseProductReviewsPresenter = new LaunchShowcaseProductReviewsPresenter();