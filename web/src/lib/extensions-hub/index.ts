import { httpGateway } from '$lib/core/index';
import { ActionVerificationModalPresenter } from '$lib/core/ActionVerificationModal.presenter.svelte';
import { ListingRepository } from '$lib/extensions-hub/ExtensionsHub.repository.svelte';
import { ExtensionsHubPresenter } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import { PublicExtensionsHubBookmarksPresenter } from '$lib/extensions-hub/PublicExtensionsHubBookmarks.presenter.svelte';
import { UpsertExtensionsHubCategoryModalPresenter } from '$lib/extensions-hub/UpsertExtensionsHubCategoryModal.presenter.svelte';
import { UpsertExtensionsHubTagModalPresenter } from '$lib/extensions-hub/UpsertExtensionsHubTagModal.presenter.svelte';
import { UpsertExtensionsHubTagGroupModalPresenter } from '$lib/extensions-hub/UpsertExtensionsHubTagGroupModal.presenter.svelte';

const extensionsHubConfig = {
	endpoints: {
		getPublishedListings: '/api/v1/listings/published',
		getPublishedBySlug: (slug: string) => `/api/v1/listings/published/${slug}`,
		getPublishedStacks: '/api/v1/listings/stacks/published',
		getPublishedStackBySlug: (slug: string) => `/api/v1/listings/stacks/published/${slug}`,
		getListingCreators: '/api/v1/listings/creators',
		getCreatorListings: (username: string) => `/api/v1/listings/creators/${encodeURIComponent(username)}`,
		getAdminListings: '/api/v1/listings/all-full',
		getListingById: (id: string) => `/api/v1/listings/${id}`,
		createListing: '/api/v1/listings',
		updateListing: (id: string) => `/api/v1/listings/${id}`,
		deleteListing: (id: string) => `/api/v1/listings/${id}`,
		getAllCategories: '/api/v1/listings/categories/all-full',
		getActiveCategories: '/api/v1/listings/categories/active-full',
		createCategory: '/api/v1/listings/categories',
		updateCategory: (id: string) => `/api/v1/listings/categories/${id}`,
		deleteCategory: (id: string) => `/api/v1/listings/categories/${id}`,
		getAllTags: '/api/v1/listings/tags/all-full',
		getActiveTags: '/api/v1/listings/tags/active-full',
		getAllTagGroups: '/api/v1/listings/tags/groups',
		createTag: '/api/v1/listings/tags',
		updateTag: (id: string) => `/api/v1/listings/tags/${id}`,
		deleteTag: (id: string) => `/api/v1/listings/tags/${id}`,
		createTagGroup: '/api/v1/listings/tags/groups',
		updateTagGroup: (id: string) => `/api/v1/listings/tags/groups/${id}`,
		deleteTagGroup: (id: string) => `/api/v1/listings/tags/groups/${id}`,
		getAdminComments: '/api/v1/listings/admin/comments',
		getAdminActivities: '/api/v1/listings/admin/activities',
		approveComment: (id: string) => `/api/v1/listings/comments/${id}/approve`,
		deleteComment: (id: string) => `/api/v1/listings/comments/${id}`,
		trackView: (listingId: string) => `/api/v1/listings/stats/views/${listingId}`,
		trackLike: (listingId: string) => `/api/v1/listings/stats/likes/${listingId}`,
		trackClick: (listingId: string) => `/api/v1/listings/stats/clicks/${listingId}`,
		importFromGithub: '/api/v1/listings/import/github',
		syncFromGithub: (id: string) => `/api/v1/listings/${id}/sync-github`,
		getListingComments: (listingId: string) => `/api/v1/listings/${listingId}/comments`,
		createListingComment: '/api/v1/listings/comments',
		upsertListingRating: (listingId: string) => `/api/v1/listings/${listingId}/ratings`,
		getMyBookmarks: '/api/v1/listings/me/bookmarks',
		getMyListingStats: '/api/v1/listings/me/stats',
		getMyListings: '/api/v1/listings/me/listings',
		getMyListingById: (id: string) => `/api/v1/listings/me/listings/${id}`,
		createMyListing: '/api/v1/listings/me/listings',
		updateMyListing: (id: string) => `/api/v1/listings/me/listings/${id}`,
		deleteMyListing: (id: string) => `/api/v1/listings/me/listings/${id}`,
		addBookmark: (listingId: string) => `/api/v1/listings/${listingId}/bookmark`,
		removeBookmark: (listingId: string) => `/api/v1/listings/${listingId}/bookmark`
	}
};

const extensionsHubRepository = new ListingRepository(httpGateway, extensionsHubConfig);
const extensionsHubPresenter = new ExtensionsHubPresenter(extensionsHubRepository);
export const publicExtensionsHubBookmarksPresenter = new PublicExtensionsHubBookmarksPresenter(extensionsHubRepository);
const upsertExtensionsHubCategoryModalPresenter = new UpsertExtensionsHubCategoryModalPresenter(extensionsHubRepository);
const upsertExtensionsHubTagModalPresenter = new UpsertExtensionsHubTagModalPresenter(extensionsHubRepository);
const upsertExtensionsHubTagGroupModalPresenter = new UpsertExtensionsHubTagGroupModalPresenter(extensionsHubRepository);

const deleteListingVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { listingId: string; listingTitle: string };
	const resultPm = await extensionsHubRepository.deleteListing(d.listingId);
	if (resultPm.ok) return { success: true, message: 'Listing deleted.' };
	return { success: false, message: resultPm.error };
});

const deleteMyListingVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { listingId: string; listingTitle: string };
	const resultPm = await extensionsHubRepository.deleteMyListing(d.listingId);
	if (resultPm.ok) return { success: true, message: 'Listing deleted.' };
	return { success: false, message: resultPm.error };
});

const deleteListingCategoryVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { categoryId: string; categoryName: string };
	const resultPm = await extensionsHubRepository.deleteCategory(d.categoryId);
	if (resultPm.ok) return { success: true, message: 'Category deleted.' };
	return { success: false, message: resultPm.error };
});

const deleteListingTagVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { tagId: string; tagName: string };
	const resultPm = await extensionsHubRepository.deleteTag(d.tagId);
	if (resultPm.ok) return { success: true, message: 'Tag deleted.' };
	return { success: false, message: resultPm.error };
});

const deleteListingTagGroupVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { tagGroupId: string; tagGroupName: string };
	const resultPm = await extensionsHubRepository.deleteTagGroup(d.tagGroupId);
	if (resultPm.ok) return { success: true, message: 'Tag group deleted.' };
	return { success: false, message: resultPm.error };
});

const deleteListingCommentVerificationPresenter = new ActionVerificationModalPresenter(async (data: unknown) => {
	const d = data as { commentId: string };
	const resultPm = await extensionsHubRepository.deleteComment(d.commentId);
	if (resultPm.ok) return { success: true, message: 'Comment deleted.' };
	return { success: false, message: resultPm.error };
});

export {
	deleteListingCategoryVerificationPresenter,
	deleteListingCommentVerificationPresenter,
	deleteListingTagGroupVerificationPresenter,
	deleteListingTagVerificationPresenter,
	deleteListingVerificationPresenter,
	deleteMyListingVerificationPresenter,
	extensionsHubPresenter,
	extensionsHubConfig,
	extensionsHubRepository,
	upsertExtensionsHubCategoryModalPresenter,
	upsertExtensionsHubTagGroupModalPresenter,
	upsertExtensionsHubTagModalPresenter
};

export type {
	AdminListingCommentVm,
	CategoryChoice,
	ExtensionSort,
	ExtensionTypeFilter,
	ExtensionTagFilterChip,
	ExtensionTagGroupFilterChip,
	ExtensionCategoryOverviewItemViewModel,
	ExtensionsHubFilters,
	ExtensionsTagFilterViewModel,
	StacksHubFilters,
	ListingCategoryFormSchemaType,
	ListingExtensionFormSchemaType,
	ListingFaqItemProgrammerModel,
	ListingFormSchemaType,
	ListingStackFormSchemaType,
	ListingTagFormSchemaType,
	ListingTagGroupFormSchemaType,
	TagChoice
} from '$lib/extensions-hub/extensions-hub.types';
export type {
	AdminListingActivityProgrammerModel,
	AdminListingCommentProgrammerModel,
	ListingCategoryProgrammerModel,
	ListingCreatorProgrammerModel,
	ListingConfig,
	ListingGithubImportPreviewProgrammerModel,
	ListingGithubSyncResultProgrammerModel,
	ListingMutationProgrammerModel,
	ListingProgrammerModel,
	ListingTagProgrammerModel,
	ListingTagGroupProgrammerModel,
	ListingUpsertProgrammerModel,
	McpExtensionFieldsProgrammerModel,
	McpToolProgrammerModel,
	McpTransport,
	SkillsExtensionFieldsProgrammerModel
} from '$lib/extensions-hub/ExtensionsHub.repository.svelte';
export type {
	CategoryViewModel,
	ExtensionCardViewModel,
	ExtensionCategoryViewModel,
	ExtensionDetailViewModel,
	ExtensionsHubStatsViewModel,
	ExtensionsHubViewModel,
	ListingCategoryViewModel,
	ListingCreatorViewModel,
	ListingDetailPublicViewModel,
	ListingEditorViewModel,
	ListingPublicViewModel,
	ListingTagViewModel,
	ListingViewModel,
	SkillCommandViewModel,
	StackCardViewModel,
	StackDetailViewModel,
	StacksHubViewModel,
	TagViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
export { LISTING_IMAGES_BUCKET } from '$lib/config/constants/config';
export { markdownToHtml } from '$lib/extensions-hub/utils/catalogListingMarkdown';
export { mergeListingSchemaIntoGraph } from '$lib/extensions-hub/utils/catalogListingSchema';
export { createSortedCategoryChoices } from '$lib/extensions-hub/utils/catalogListingCategories';
export {
	showExtensionsHubBookmarkToast,
	type ListingBookmarkKind,
	type ListingBookmarkToggleResultViewModel
} from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
