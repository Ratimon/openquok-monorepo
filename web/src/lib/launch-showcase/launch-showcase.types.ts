import { z } from 'zod';

import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';

/** Shared launch-showcase domain literals, validation schemas, and view-model re-exports. */

export type LaunchShowcaseChartTab =
	| 'top'
	| 'rising'
	| 'new'
	| 'video'
	| 'text'
	| 'images'
	| 'useful_insights';

export type LaunchShowcasePlatformFilter =
	| 'x'
	| 'facebook'
	| 'instagram'
	| 'threads'
	| 'tiktok'
	| 'youtube';

export type LaunchShowcaseEntryStatus = 'draft' | 'queued' | 'approved' | 'rejected' | 'unpublished';

export type LaunchShowcaseSku = 'free' | 'standard' | 'premium';

export type LaunchShowcaseAdminSubmissionKind =
	| 'first_listing'
	| 'additional_listing'
	| 'resubmit_after_reject';

export type LaunchProductsHubSort = 'newest' | 'name';

export type LaunchProductsHubFilters = {
	sort: LaunchProductsHubSort;
	search?: string;
	category?: string;
	tags?: string[];
};

export type {
	LaunchShowcaseNoteRating,
	LaunchShowcaseNoteViewModel,
	LaunchShowcaseChartPostViewModel,
	LaunchShowcaseChartTopNoteViewModel,
	LaunchShowcaseChartRowViewModel,
	LaunchShowcaseChartViewModel,
	SocialChartHubFilters
} from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';

export type {
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseImportPostResultViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel,
	LaunchShowcaseEntryPreviewShareStatusViewModel,
	LaunchShowcaseEntryPreviewShareRotateResultViewModel,
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseCreatorTopPostViewModel,
	LaunchShowcaseCreatorHelpfulNoteViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

export type { LaunchShowcaseSubmitGateViewModel } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';

export type { LaunchShowcaseAdminQueueRowViewModel } from '$lib/launch-showcase/LaunchShowcaseAdmin.presenter.svelte';

export type {
	LaunchShowcaseAdminClaimRowViewModel,
	LaunchShowcaseAdminCreateClaimResultViewModel,
	LaunchShowcasePublicClaimPageViewModel
} from '$lib/launch-showcase/LaunchShowcaseClaimsAdmin.presenter.svelte';

const launchShowcaseOptionalHttpUrlFormField = z
	.string()
	.trim()
	.max(2000)
	.optional()
	.refine((v) => !v || v === '' || /^https?:\/\//i.test(v), {
		message: 'Enter a valid http(s) URL or leave blank.'
	});

export const launchShowcaseAdminCreateClaimFormSchema = z.object({
	recipientEmail: z.string().trim().email('Enter a valid recipient email.').max(320),
	businessName: z.string().trim().min(1, 'Business name is required.').max(120),
	tagline: z.string().trim().max(200).optional(),
	logoUrl: launchShowcaseOptionalHttpUrlFormField,
	sourceUrl: launchShowcaseOptionalHttpUrlFormField
});

export type LaunchShowcaseAdminCreateClaimFormValues = z.infer<
	typeof launchShowcaseAdminCreateClaimFormSchema
>;

/** Secret-admin reject modal — must match backend min length (10). */
export const launchShowcaseAdminRejectFormSchema = z.object({
	rejectionReason: z
		.string()
		.trim()
		.min(10, 'Rejection reason must be at least 10 characters.')
		.max(2000, 'Rejection reason must be at most 2000 characters.')
});

export type LaunchShowcaseAdminRejectFormValues = z.infer<typeof launchShowcaseAdminRejectFormSchema>;

export type {
	LaunchShowcaseProductReviewAuthorViewModel,
	LaunchShowcaseProductReviewReplyViewModel,
	LaunchShowcaseProductReviewViewModel,
	LaunchShowcaseProductReviewsPageViewModel
} from '$lib/launch-showcase/LaunchShowcaseProductReviews.presenter.svelte';

export type {
	LaunchShowcaseProductUpdateAuthorViewModel,
	LaunchShowcaseProductUpdateCommentViewModel,
	LaunchShowcaseProductUpdateMetricsSnapshotViewModel,
	LaunchShowcaseProductUpdateViewModel,
	LaunchShowcaseProductUpdatesPageViewModel
} from '$lib/launch-showcase/LaunchShowcaseProductUpdates.presenter.svelte';

const launchShowcaseProductUpdateBodyField = z
	.string()
	.trim()
	.max(20_000, 'Update body is too long.')
	.refine((value) => stripHtmlToPlainText(value).trim().length > 0, {
		message: 'Write an update for your followers.'
	});

export const launchShowcaseProductUpdateComposeFormSchema = z.object({
	title: z.string().trim().max(200, 'Title must be at most 200 characters.').optional(),
	body: launchShowcaseProductUpdateBodyField,
	captureMetricsSnapshot: z.boolean().optional().default(true)
});

export type LaunchShowcaseProductUpdateComposeFormValues = z.infer<
	typeof launchShowcaseProductUpdateComposeFormSchema
>;

export const launchShowcaseProductUpdateEditFormSchema = z.object({
	title: z.string().trim().max(200, 'Title must be at most 200 characters.').optional(),
	body: launchShowcaseProductUpdateBodyField
});

export type LaunchShowcaseProductUpdateEditFormValues = z.infer<
	typeof launchShowcaseProductUpdateEditFormSchema
>;

export type {
	LaunchShowcaseProductSocialLinkViewModel,
	LaunchShowcasePublicConnectedChannelViewModel,
	LaunchShowcaseProductPricingPlanViewModel,
	LaunchShowcaseProductPricingPageViewModel,
	LaunchShowcaseProductPublicProfileViewModel,
	LaunchShowcaseProductPostDisplayMode,
	LaunchShowcaseProductPostViewModel,
	LaunchShowcaseProductPageViewModel
} from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';

export type {
	LaunchShowcaseProductCatalogItemViewModel,
	LaunchShowcaseProductCatalogViewModel,
	LaunchShowcaseProductTagViewModel,
	LaunchProductsHubCategorySidebarViewModel
} from '$lib/area-public/PublicLaunchProductsHubPage.presenter.svelte';