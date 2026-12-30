import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseChartTab,
	LaunchShowcasePlatformFilter
} from '$lib/launch-showcase/launch-showcase.types';

export type LaunchShowcaseNoteRating = 'not_helpful' | 'somewhat_helpful' | 'helpful';

export type LaunchShowcaseNoteAuthorViewModel = {
	userId: string;
	username: string | null;
	fullName: string | null;
	avatarUrl: string | null;
};

export type LaunchShowcaseNoteViewModel = {
	id: string;
	promptKey?: string;
	questionText?: string;
	body: string;
	authorUserId: string;
	author?: LaunchShowcaseNoteAuthorViewModel;
	authorProductProfileId: string | null;
	createdAt: string;
	score: number;
	ratingCount: number;
	viewerRating: LaunchShowcaseNoteRating | null;
};

export type LaunchShowcaseChartPostViewModel = {
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	mediaKind: 'video' | 'text' | 'image';
	previewImageUrl: string | null;
	/** Owner preview only — proxied in session; never use as public `<img src>`. */
	previewImageSourceUrl?: string | null;
};

export type LaunchShowcaseChartTopNoteViewModel = {
	id: string;
	promptKey?: string;
	questionText?: string;
	excerpt: string;
	score: number;
	ratingCount: number;
};

export type LaunchShowcaseChartRowViewModel = {
	postGroupId: string;
	entryId: string;
	listingSlug: string;
	listingOrganizationId: string;
	businessName: string;
	businessLogoUrl: string | null;
	rank: number;
	rankDelta: number | null;
	viewGain: number;
	commentGain: number;
	shareGain: number;
	likeGain: number;
	gainIsLifetime: boolean;
	groupPublishedAt: string;
	showShareMetric: boolean;
	leadPost: LaunchShowcaseChartPostViewModel | null;
	topNote: LaunchShowcaseChartTopNoteViewModel | null;
	communityNotes: LaunchShowcaseNoteViewModel[];
	viewerIsOwner: boolean;
	viewerIsFollowing: boolean;
	weekCommunityNoteCount: number;
};

export type LaunchShowcaseChartViewModel = {
	windowDays: number;
	tab: LaunchShowcaseChartTab;
	platform: LaunchShowcasePlatformFilter | null;
	rows: LaunchShowcaseChartRowViewModel[];
	totalCount: number;
};

export type SocialChartHubFilters = {
	windowDays: 7 | 30 | 90;
	tab: LaunchShowcaseChartTab;
	platform: LaunchShowcasePlatformFilter | 'all';
	search: string;
};
import {
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_ANSWER_MAX_TOAST,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_ANSWER_MIN_TOAST,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_TOAST,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_TOAST,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_POST_FAILED_TOAST,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_POST_SUCCESS_TOAST
} from '$lib/launch-showcase/utils/submit/submitCommunitySharedMessages';
import { ApiError, userFacingApiErrorMessage } from '$lib/core/HttpGateway';
import { toast } from '$lib/ui/sonner';

export type LaunchShowcaseCommunityActionResult = 'ok' | 'auth_required' | 'failed';

export class LaunchShowcaseCommunityPresenter {
	submitting = $state(false);

	constructor(private readonly launchShowcaseRepository: LaunchShowcaseRepository) {}

	private isUnauthorized(error: unknown): boolean {
		return error instanceof ApiError && error.status === 401;
	}

	async followListing(entryId: string): Promise<LaunchShowcaseCommunityActionResult> {
		try {
			const ok = await this.launchShowcaseRepository.followEntry(entryId);
			if (!ok) {
				toast.error('Could not follow this business.');
				return 'failed';
			}
			toast.success('Following this listing.');
			return 'ok';
		} catch (error) {
			if (this.isUnauthorized(error)) return 'auth_required';
			toast.error('Could not follow this business.');
			return 'failed';
		}
	}

	async unfollowListing(entryId: string): Promise<LaunchShowcaseCommunityActionResult> {
		try {
			const ok = await this.launchShowcaseRepository.unfollowEntry(entryId);
			if (!ok) {
				toast.error('Could not unfollow this listing.');
				return 'failed';
			}
			toast.success('Unfollowed.');
			return 'ok';
		} catch (error) {
			if (this.isUnauthorized(error)) return 'auth_required';
			toast.error('Could not unfollow this listing.');
			return 'failed';
		}
	}

	async postNote(params: {
		organizationId: string;
		postGroupId: string;
		promptKey: string;
		questionText?: string;
		body: string;
	}): Promise<LaunchShowcaseCommunityActionResult> {
		const body = params.body.trim();
		if (body.length < 20) {
			toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_ANSWER_MIN_TOAST);
			return 'failed';
		}
		if (body.length > 4000) {
			toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_ANSWER_MAX_TOAST);
			return 'failed';
		}
		if (params.promptKey === 'custom') {
			const question = params.questionText?.trim() ?? '';
			if (question.length < 10) {
				toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_TOAST);
				return 'failed';
			}
			if (question.length > 200) {
				toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_TOAST);
				return 'failed';
			}
		}
		this.submitting = true;
		try {
			const note = await this.launchShowcaseRepository.createPostGroupNote(
				params.organizationId,
				params.postGroupId,
				{
					promptKey: params.promptKey,
					...(params.promptKey === 'custom' && params.questionText
						? { questionText: params.questionText.trim() }
						: {}),
					body
				}
			);
			if (!note) {
				toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_POST_FAILED_TOAST);
				return 'failed';
			}
			toast.success(LAUNCH_SHOWCASE_COMMUNITY_NOTE_POST_SUCCESS_TOAST);
			return 'ok';
		} catch (error) {
			if (this.isUnauthorized(error)) return 'auth_required';
			toast.error(LAUNCH_SHOWCASE_COMMUNITY_NOTE_POST_FAILED_TOAST);
			return 'failed';
		} finally {
			this.submitting = false;
		}
	}

	async rateTopNote(noteId: string, rating: LaunchShowcaseNoteRating): Promise<LaunchShowcaseCommunityActionResult> {
		const ratingFailedToast = 'Could not save your rating.';
		try {
			const ok = await this.launchShowcaseRepository.rateNote(noteId, rating);
			if (!ok) {
				toast.error(ratingFailedToast);
				return 'failed';
			}
			toast.success('Thanks for rating this note.');
			return 'ok';
		} catch (error) {
			if (this.isUnauthorized(error)) return 'auth_required';
			toast.error(userFacingApiErrorMessage(error, ratingFailedToast));
			return 'failed';
		}
	}
}