import type { HttpGateway } from '$lib/core/HttpGateway';
import {
	HttpMethod,
	messageFromApiError,
	withNotFoundFallback,
	withOptionalCmsFallback
} from '$lib/core/HttpGateway';
import {
	publicCmsServerRequestOptions,
	type PublicCmsFetchInput,
	type PublicCmsServerFetchOptions
} from '$lib/public-cms';

import type { LaunchShowcaseConfig } from '$lib/launch-showcase/constants/config';
import type {
	LaunchShowcaseAdminClaimRowViewModel,
	LaunchShowcaseAdminCreateClaimResultViewModel,
	LaunchShowcasePublicClaimPageViewModel
} from '$lib/launch-showcase/LaunchShowcaseClaimsAdmin.presenter.svelte';
import type { LaunchShowcaseAdminCreateClaimFormValues } from '$lib/launch-showcase/launch-showcase.types';
import type {
	LaunchShowcaseChartRowViewModel,
	LaunchShowcaseChartViewModel,
	LaunchShowcaseNoteRating,
	LaunchShowcaseNoteViewModel
} from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type {
	LaunchShowcaseChartTab,
	LaunchShowcasePlatformFilter,
	LaunchProductsHubSort,
	LaunchShowcaseSku
} from '$lib/launch-showcase/launch-showcase.types';
import type { LaunchShowcaseAdminQueueRowViewModel } from '$lib/launch-showcase/LaunchShowcaseAdmin.presenter.svelte';
import type {
	LaunchShowcaseCreatorHelpfulNoteViewModel,
	LaunchShowcaseCreatorTopPostViewModel,
	LaunchShowcaseEntryPreviewShareRotateResultViewModel,
	LaunchShowcaseEntryPreviewShareStatusViewModel,
	LaunchShowcaseImportPostResultViewModel,
	LaunchShowcaseOwnedPostPreviewViewModel,
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type {
	LaunchShowcaseProductReviewReplyViewModel,
	LaunchShowcaseProductReviewsPageViewModel,
	LaunchShowcaseProductReviewViewModel
} from '$lib/launch-showcase/LaunchShowcaseProductReviews.presenter.svelte';
import type {
	LaunchShowcaseProductUpdatesPageViewModel,
	LaunchShowcaseProductUpdateViewModel
} from '$lib/launch-showcase/LaunchShowcaseProductUpdates.presenter.svelte';
import type { LaunchShowcaseSubmitGateViewModel } from '$lib/launch-showcase/LaunchShowcaseSubmit.presenter.svelte';
import type {
	LaunchShowcaseProductCatalogViewModel,
	LaunchShowcaseProductTagViewModel
} from '$lib/area-public/PublicLaunchProductsHubPage.presenter.svelte';
import type { LaunchShowcaseProductPageViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import { normalizeLaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/utils/product/normalizeLaunchShowcaseProductPageVm';

type ApiResponseDto<T> = {
	success: boolean;
	data: T;
	message?: string;
};

type ChartResponseDto = ApiResponseDto<LaunchShowcaseChartViewModel>;

export type GetLaunchShowcaseChartParams = {
	fetch?: typeof fetch | PublicCmsServerFetchOptions;
	windowDays: number;
	tab?: LaunchShowcaseChartTab;
	platform?: LaunchShowcasePlatformFilter;
	search?: string;
	limit?: number;
	offset?: number;
};

function normalizeChartLeadPost(
	raw: LaunchShowcaseChartRowViewModel['leadPost']
): LaunchShowcaseChartRowViewModel['leadPost'] {
	if (!raw) return null;
	return {
		...raw,
		previewImageUrl: raw.previewImageUrl?.trim() || null
	};
}

function normalizeChartRow(raw: LaunchShowcaseChartRowViewModel): LaunchShowcaseChartRowViewModel {
	return {
		...raw,
		leadPost: normalizeChartLeadPost(raw.leadPost),
		listingOrganizationId: raw.listingOrganizationId ?? '',
		communityNotes: Array.isArray(raw.communityNotes) ? raw.communityNotes : [],
		viewerIsOwner: raw.viewerIsOwner === true,
		viewerIsFollowing: raw.viewerIsFollowing === true,
		weekCommunityNoteCount: Number(raw.weekCommunityNoteCount ?? 0)
	};
}

function normalizeLaunchShowcaseChartViewModel(
	raw: LaunchShowcaseChartViewModel
): LaunchShowcaseChartViewModel {
	const rows = (raw.rows ?? []).map(normalizeChartRow);
	return {
		...raw,
		rows,
		totalCount: Number(raw.totalCount ?? rows.length)
	};
}

export class LaunchShowcaseRepository {
	constructor(
		private readonly httpGateway: HttpGateway,
		private readonly config: LaunchShowcaseConfig
	) {}

	async getChart(params: GetLaunchShowcaseChartParams): Promise<LaunchShowcaseChartViewModel> {
		const query = new URLSearchParams();
		query.set('windowDays', String(params.windowDays));
		if (params.tab) query.set('tab', params.tab);
		if (params.platform) query.set('platform', params.platform);
		if (params.search) query.set('search', params.search);
		if (params.limit != null) query.set('limit', String(params.limit));
		if (params.offset != null) query.set('offset', String(params.offset));

		const url = `${this.config.endpoints.getChart}?${query.toString()}`;

		const empty: LaunchShowcaseChartViewModel = {
			windowDays: params.windowDays,
			tab: params.tab ?? 'top',
			platform: params.platform ?? null,
			rows: [],
			totalCount: 0
		};

		return withOptionalCmsFallback(async () => {
			const { data: chartDto, ok } = await this.httpGateway.get<ChartResponseDto>(
				url,
				undefined,
				publicCmsServerRequestOptions(params.fetch)
			);

			if (ok && chartDto?.success && chartDto.data) {
				return normalizeLaunchShowcaseChartViewModel(chartDto.data);
			}
			return empty;
		}, empty);
	}

	async getProductBySlug(
		slug: string,
		options?: { fetch?: PublicCmsFetchInput; organizationId?: string | null }
	): Promise<LaunchShowcaseProductPageViewModel | null> {
		const query =
			options?.organizationId != null && options.organizationId !== ''
				? `?organizationId=${encodeURIComponent(options.organizationId)}`
				: '';
		const url = `${this.config.endpoints.getProductBySlug(slug)}${query}`;
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		return withNotFoundFallback(async () => {
			const { data: productDto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseProductPageViewModel>
			>(url, undefined, reqOpts);
			if (ok && productDto?.success && productDto.data) {
				return normalizeLaunchShowcaseProductPageViewModel(productDto.data);
			}
			return null;
		}, null);
	}

	async fetchPostEmbed(
		publicUrl: string,
		options?: { fetch?: PublicCmsFetchInput }
	): Promise<{ html: string; providerName: string } | null> {
		const trimmed = publicUrl.trim();
		if (!trimmed) return null;
		const url = `${this.config.endpoints.postEmbed}?url=${encodeURIComponent(trimmed)}`;
		const reqOpts = {
			timeout: 20_000,
			...(options?.fetch ? publicCmsServerRequestOptions(options.fetch) : {})
		};
		try {
			const { data: embedDto, ok } = await this.httpGateway.get<
				ApiResponseDto<{ html: string; providerName: string }>
			>(url, undefined, reqOpts);
			if (ok && embedDto?.success && embedDto.data?.html?.trim()) {
				return embedDto.data;
			}
			return null;
		} catch {
			return null;
		}
	}

	async listPublicProducts(
		params: {
			fetch?: PublicCmsFetchInput;
			search?: string;
			tagSlug?: string;
			tagSlugs?: string[];
			sort: LaunchProductsHubSort;
			limit: number;
			offset: number;
		}
	): Promise<LaunchShowcaseProductCatalogViewModel> {
		const query = new URLSearchParams();
		if (params.search?.trim()) query.set('q', params.search.trim());
		if (params.tagSlug?.trim()) query.set('tag', params.tagSlug.trim());
		if (params.tagSlugs?.length) query.set('tags', params.tagSlugs.join(','));
		query.set('sort', params.sort);
		query.set('limit', String(params.limit));
		query.set('offset', String(params.offset));

		const url = `${this.config.endpoints.listProducts}?${query.toString()}`;
		const empty: LaunchShowcaseProductCatalogViewModel = {
			items: [],
			total: 0,
			limit: params.limit,
			offset: params.offset,
			sort: params.sort
		};

		return withOptionalCmsFallback(async () => {
			const { data: catalogDto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseProductCatalogViewModel>
			>(
				url,
				undefined,
				params.fetch ? publicCmsServerRequestOptions(params.fetch) : { withCredentials: false }
			);
			if (ok && catalogDto?.success && catalogDto.data) {
				return catalogDto.data;
			}
			return empty;
		}, empty);
	}

	async listPublicProductTags(
		params?: { fetch?: PublicCmsFetchInput; limit?: number }
	): Promise<LaunchShowcaseProductTagViewModel[]> {
		const query = new URLSearchParams();
		if (params?.limit != null) query.set('limit', String(params.limit));
		const qs = query.toString();
		const url = qs
			? `${this.config.endpoints.listProductTags}?${qs}`
			: this.config.endpoints.listProductTags;

		return withOptionalCmsFallback(async () => {
			const { data: tagsDto, ok } = await this.httpGateway.get<
				ApiResponseDto<{ tags: LaunchShowcaseProductTagViewModel[] }>
			>(
				url,
				undefined,
				params?.fetch ? publicCmsServerRequestOptions(params.fetch) : { withCredentials: false }
			);
			if (ok && tagsDto?.success && tagsDto.data?.tags) {
				return tagsDto.data.tags;
			}
			return [];
		}, []);
	}

	async getProductByPreviewToken(
		token: string,
		options?: { fetch?: PublicCmsFetchInput }
	): Promise<LaunchShowcaseProductPageViewModel | null> {
		const trimmed = token.trim();
		if (!trimmed) {
			return null;
		}
		const url = this.config.endpoints.getProductByPreviewToken(trimmed);
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: false };
		const { data: productDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseProductPageViewModel>
		>(url, undefined, reqOpts);
		if (ok && productDto?.success && productDto.data) {
			return normalizeLaunchShowcaseProductPageViewModel(productDto.data);
		}
		return null;
	}

	async isSlugAvailable(
		slug: string,
		excludeEntryId?: string
	): Promise<boolean> {
		const { data: availabilityDto, ok } = await this.httpGateway.get<
			ApiResponseDto<{ available: boolean }>
		>(
			this.config.endpoints.slugAvailability,
			{
				slug,
				...(excludeEntryId ? { excludeEntryId } : {})
			},
			{ withCredentials: true }
		);
		if (ok && availabilityDto?.data) {
			return availabilityDto.data.available;
		}
		return false;
	}

	async listWorkspaceEntries(organizationId: string): Promise<LaunchShowcaseWorkspaceEntryViewModel[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryViewModel[]>
		>(this.config.endpoints.entries, { organizationId }, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data.map((row) => this.normalizeWorkspaceEntry(row));
		}
		return [];
	}

	private normalizeWorkspaceEntry(
		row: LaunchShowcaseWorkspaceEntryViewModel
	): LaunchShowcaseWorkspaceEntryViewModel {
		const lastRejectionReason =
			row.status === 'rejected' ? row.lastRejectionReason?.trim() || null : null;
		return {
			...row,
			targetLaunchSku: row.targetLaunchSku ?? row.launchSku ?? 'standard',
			draftLeadPostUrl: row.draftLeadPostUrl?.trim() || null,
			draftIntegrationId: row.draftIntegrationId ?? null,
			lastRejectionReason,
			weeklyNewListingsUsed: row.weeklyNewListingsUsed ?? 0,
			weeklyNewListingsLimit: row.weeklyNewListingsLimit ?? null
		};
	}

	async getSubmitGate(organizationId: string, entryId?: string): Promise<LaunchShowcaseSubmitGateViewModel | null> {
		const { data: gateDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcaseSubmitGateViewModel>>(
			this.config.endpoints.submitGate,
			{
				organizationId,
				...(entryId ? { entryId } : {})
			},
			{ withCredentials: true }
		);
		if (ok && gateDto?.data) {
			return gateDto.data;
		}
		return null;
	}

	async upsertWorkspaceEntry(params: {
		organizationId: string;
		productProfileId: string;
		slug: string;
		targetLaunchSku: LaunchShowcaseSku;
		integrationIds: string[];
		postUrls: string[];
	}): Promise<LaunchShowcaseWorkspaceEntryViewModel | null> {
		const { data: upsertDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryViewModel>
		>({
			method: HttpMethod.PUT,
			url: `${this.config.endpoints.entries}?organizationId=${encodeURIComponent(params.organizationId)}`,
			data: {
				productProfileId: params.productProfileId,
				slug: params.slug,
				targetLaunchSku: params.targetLaunchSku,
				integrationIds: params.integrationIds,
				postUrls: params.postUrls
			},
			withCredentials: true
		});
		if (ok && upsertDto?.success && upsertDto.data) {
			return this.normalizeWorkspaceEntry(upsertDto.data);
		}
		return null;
	}

	async previewOwnedPostForSubmit(params: {
		organizationId: string;
		postUrl: string;
		integrationId: string;
	}): Promise<
		| { ok: true; preview: LaunchShowcaseOwnedPostPreviewViewModel }
		| { ok: false; error: string }
	> {
		try {
			const { data: previewDto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<LaunchShowcaseOwnedPostPreviewViewModel>
			>({
				method: HttpMethod.POST,
				url: `${this.config.endpoints.previewOwnedPost}?organizationId=${encodeURIComponent(params.organizationId)}`,
				data: {
					postUrl: params.postUrl,
					integrationId: params.integrationId
				},
				withCredentials: true
			});
			if (ok && previewDto?.success && previewDto.data) {
				return { ok: true, preview: previewDto.data };
			}
			return {
				ok: false,
				error:
					previewDto?.message?.trim() ||
					message?.trim() ||
					'Could not load post caption from your connected channel.'
			};
		} catch (error) {
			return {
				ok: false,
				error: messageFromApiError(error, 'Could not load post caption from your connected channel.')
			};
		}
	}

	async importPostToWorkspaceEntry(params: {
		organizationId: string;
		entryId: string;
		postUrl: string;
		integrationId: string;
	}): Promise<LaunchShowcaseImportPostResultViewModel | null> {
		const { data: importDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseImportPostResultViewModel>
		>({
			method: HttpMethod.POST,
			url: `${this.config.endpoints.importPostToEntry(params.entryId)}?organizationId=${encodeURIComponent(params.organizationId)}`,
			data: {
				postUrl: params.postUrl,
				integrationId: params.integrationId
			},
			withCredentials: true
		});
		if (ok && importDto?.success && importDto.data) {
			return importDto.data;
		}
		return null;
	}

	async deleteListedShowcasePost(params: {
		organizationId: string;
		entryId: string;
		showcasePostId: string;
	}): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { data: deleteDto, ok, message } = await this.httpGateway.request<ApiResponseDto<unknown>>({
				method: HttpMethod.DELETE,
				url: `${this.config.endpoints.deleteListedShowcasePost(params.entryId, params.showcasePostId)}?organizationId=${encodeURIComponent(params.organizationId)}`,
				withCredentials: true
			});
			if (ok && deleteDto?.success) {
				return { ok: true };
			}
			return {
				ok: false,
				error: deleteDto?.message ?? message ?? 'Could not remove listed post.'
			};
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not remove listed post.') };
		}
	}

	async deleteWorkspaceEntry(
		organizationId: string,
		entryId: string
	): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { data: deleteDto, ok, message } = await this.httpGateway.request<ApiResponseDto<unknown>>({
				method: HttpMethod.DELETE,
				url: `${this.config.endpoints.deleteWorkspaceEntry(entryId)}?organizationId=${encodeURIComponent(organizationId)}`,
				withCredentials: true
			});
			if (ok && deleteDto?.success) {
				return { ok: true };
			}
			return {
				ok: false,
				error: deleteDto?.message ?? message ?? 'Could not delete product listing.'
			};
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not delete product listing.') };
		}
	}

	async queueWorkspaceEntry(
		organizationId: string,
		entryId: string,
		launchSku?: LaunchShowcaseSku
	): Promise<LaunchShowcaseWorkspaceEntryViewModel | null> {
		const { data: queueDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryViewModel>
		>({
			method: HttpMethod.POST,
			url: `${this.config.endpoints.queueEntry(entryId)}?organizationId=${encodeURIComponent(organizationId)}`,
			data: launchSku ? { launchSku } : {},
			withCredentials: true
		});
		if (ok && queueDto?.success && queueDto.data) {
			return queueDto.data;
		}
		return null;
	}

	async listAdminQueue(): Promise<LaunchShowcaseAdminQueueRowViewModel[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseAdminQueueRowViewModel[]>
		>(this.config.endpoints.adminEntries, undefined, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async reviewAdminEntry(
		entryId: string,
		status: 'approved' | 'rejected',
		options?: { rejectionReason?: string }
	): Promise<boolean> {
		const { data: reviewDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.PATCH,
			url: this.config.endpoints.adminReviewEntry(entryId),
			data: {
				status,
				...(options?.rejectionReason ? { rejectionReason: options.rejectionReason } : {})
			},
			withCredentials: true
		});
		return ok && reviewDto?.success === true;
	}

	async followEntry(entryId: string): Promise<boolean> {
		const { data: followDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.POST,
			url: this.config.endpoints.followEntry(entryId),
			withCredentials: true
		});
		return ok && followDto?.success === true;
	}

	async unfollowEntry(entryId: string): Promise<boolean> {
		const { data: unfollowDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.DELETE,
			url: this.config.endpoints.followEntry(entryId),
			withCredentials: true
		});
		return ok && unfollowDto?.success === true;
	}

	async rateNote(noteId: string, rating: LaunchShowcaseNoteRating): Promise<boolean> {
		const { data: rateDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.POST,
			url: this.config.endpoints.rateNote(noteId),
			data: { rating },
			withCredentials: true
		});
		return ok && rateDto?.success === true;
	}

	async listPostGroupNotes(postGroupId: string): Promise<LaunchShowcaseNoteViewModel[]> {
		const { data: listDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcaseNoteViewModel[]>>(
			this.config.endpoints.postGroupNotes(postGroupId),
			undefined,
			{ withCredentials: true }
		);
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async createPostGroupNote(
		organizationId: string,
		postGroupId: string,
		payload: {
			promptKey: string;
			questionText?: string;
			body: string;
		}
	): Promise<LaunchShowcaseNoteViewModel | null> {
		const { data: createDto, ok } = await this.httpGateway.request<ApiResponseDto<LaunchShowcaseNoteViewModel>>(
			{
				method: HttpMethod.POST,
				url: `${this.config.endpoints.postGroupNotes(postGroupId)}?organizationId=${encodeURIComponent(organizationId)}`,
				data: payload,
				withCredentials: true
			}
		);
		if (ok && createDto?.success && createDto.data) {
			return createDto.data;
		}
		return null;
	}

	async getWorkspaceSettings(organizationId: string): Promise<LaunchShowcaseWorkspaceSettingsViewModel | null> {
		const { data: settingsDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseWorkspaceSettingsViewModel>
		>(this.config.endpoints.workspaceSettings, { organizationId }, { withCredentials: true });
		if (ok && settingsDto?.data) {
			return settingsDto.data;
		}
		return null;
	}

	async updateWorkspaceSettings(
		organizationId: string,
		patch: { defaultImportProductProfileId: string | null }
	): Promise<LaunchShowcaseWorkspaceSettingsViewModel | null> {
		const { data: settingsDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceSettingsViewModel>
		>({
			method: HttpMethod.PATCH,
			url: `${this.config.endpoints.workspaceSettings}?organizationId=${encodeURIComponent(organizationId)}`,
			data: patch,
			withCredentials: true
		});
		if (ok && settingsDto?.success && settingsDto.data) {
			return settingsDto.data;
		}
		return null;
	}

	async getEntryPreviewShareStatus(
		organizationId: string,
		entryId: string
	): Promise<LaunchShowcaseEntryPreviewShareStatusViewModel | null> {
		const { data: statusDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareStatusViewModel>
		>(
			`${this.config.endpoints.entryPreviewShare(entryId)}?organizationId=${encodeURIComponent(organizationId)}`,
			undefined,
			{ withCredentials: true }
		);
		if (ok && statusDto?.success && statusDto.data) {
			return statusDto.data;
		}
		return null;
	}

	async createOrRotateEntryPreviewShare(
		organizationId: string,
		entryId: string
	): Promise<LaunchShowcaseEntryPreviewShareRotateResultViewModel | null> {
		const { data: rotateDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareRotateResultViewModel>
		>({
			method: HttpMethod.POST,
			url: `${this.config.endpoints.entryPreviewShare(entryId)}?organizationId=${encodeURIComponent(organizationId)}`,
			data: {},
			withCredentials: true
		});
		if (ok && rotateDto?.success && rotateDto.data) {
			return rotateDto.data;
		}
		return null;
	}

	async disableEntryPreviewShare(
		organizationId: string,
		entryId: string
	): Promise<LaunchShowcaseEntryPreviewShareStatusViewModel | null> {
		const { data: disableDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareStatusViewModel>
		>({
			method: HttpMethod.DELETE,
			url: `${this.config.endpoints.entryPreviewShare(entryId)}?organizationId=${encodeURIComponent(organizationId)}`,
			withCredentials: true
		});
		if (ok && disableDto?.success && disableDto.data) {
			return disableDto.data;
		}
		return null;
	}

	async getOwnerOverview(
		organizationId: string,
		slug: string
	): Promise<LaunchShowcaseOwnerOverviewViewModel | null> {
		return withNotFoundFallback(async () => {
			const { data: overviewDto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseOwnerOverviewViewModel>
			>(this.config.endpoints.ownerOverview(slug), { organizationId }, { withCredentials: true });
			if (ok && overviewDto?.data) {
				return overviewDto.data;
			}
			return null;
		}, null);
	}

	async getCreatorTopPosts(
		username: string,
		options?: { fetch?: typeof fetch }
	): Promise<LaunchShowcaseCreatorTopPostViewModel[]> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseCreatorTopPostViewModel[]>
		>(this.config.endpoints.creatorTopPosts(username), undefined, reqOpts);
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async getCreatorHelpfulNotes(
		username: string,
		options?: { fetch?: typeof fetch }
	): Promise<LaunchShowcaseCreatorHelpfulNoteViewModel[]> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseCreatorHelpfulNoteViewModel[]>
		>(this.config.endpoints.creatorHelpfulNotes(username), undefined, reqOpts);
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async getPublicClaim(
		claimId: string,
		token: string,
		options?: { fetch?: typeof fetch }
	): Promise<LaunchShowcasePublicClaimPageViewModel | null> {
		const query = new URLSearchParams({ token });
		const url = `${this.config.endpoints.getPublicClaim(claimId)}?${query.toString()}`;
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: claimDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcasePublicClaimPageViewModel>>(
			url,
			undefined,
			reqOpts
		);
		if (ok && claimDto?.success && claimDto.data) {
			return claimDto.data;
		}
		return null;
	}

	async listAdminClaims(): Promise<LaunchShowcaseAdminClaimRowViewModel[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseAdminClaimRowViewModel[]>
		>(this.config.endpoints.adminClaims, undefined, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async createAdminClaim(
		body: LaunchShowcaseAdminCreateClaimFormValues
	): Promise<LaunchShowcaseAdminCreateClaimResultViewModel | null> {
		const payload = {
			recipientEmail: body.recipientEmail,
			businessName: body.businessName,
			...(body.tagline?.trim() ? { tagline: body.tagline.trim() } : {}),
			...(body.logoUrl?.trim() ? { logoUrl: body.logoUrl.trim() } : {}),
			...(body.sourceUrl?.trim() ? { sourceUrl: body.sourceUrl.trim() } : {})
		};
		const { data: createDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseAdminCreateClaimResultViewModel>
		>({
			method: HttpMethod.POST,
			url: this.config.endpoints.adminClaims,
			data: payload,
			withCredentials: true
		});
		if (ok && createDto?.success && createDto.data) {
			return createDto.data;
		}
		return null;
	}

	async markAdminClaimSent(claimId: string): Promise<LaunchShowcaseAdminClaimRowViewModel | null> {
		const { data: markDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseAdminClaimRowViewModel>
		>({
			method: HttpMethod.PATCH,
			url: this.config.endpoints.adminMarkClaimSent(claimId),
			withCredentials: true
		});
		if (ok && markDto?.success && markDto.data) {
			return markDto.data;
		}
		return null;
	}

	async getProductReviews(
		slug: string,
		options?: { fetch?: PublicCmsFetchInput }
	): Promise<LaunchShowcaseProductReviewsPageViewModel | null> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		return withNotFoundFallback(async () => {
			const { data: dto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseProductReviewsPageViewModel>
			>(this.config.endpoints.listProductReviews(slug), undefined, reqOpts);
			if (ok && dto?.success && dto.data) {
				return dto.data;
			}
			return null;
		}, null);
	}

	async upsertProductReview(
		slug: string,
		payload: { rating: number; body?: string | null }
	): Promise<{ ok: true; review: LaunchShowcaseProductReviewViewModel } | { ok: false; error: string }> {
		const trimmedBody = payload.body?.trim() ?? '';
		const data: { rating: number; body?: string } = { rating: payload.rating };
		if (trimmedBody.length > 0) {
			data.body = trimmedBody;
		}
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<LaunchShowcaseProductReviewViewModel>
			>({
				method: HttpMethod.PUT,
				url: this.config.endpoints.upsertProductReview(slug),
				data,
				withCredentials: true
			});
			if (ok && dto?.success && dto.data) {
				return { ok: true, review: dto.data };
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not save review.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not save review.') };
		}
	}

	async replyToProductReview(
		reviewId: string,
		body: string
	): Promise<{ ok: true; reply: LaunchShowcaseProductReviewReplyViewModel } | { ok: false; error: string }> {
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<LaunchShowcaseProductReviewReplyViewModel>
			>({
				method: HttpMethod.POST,
				url: this.config.endpoints.replyProductReview(reviewId),
				data: { body },
				withCredentials: true
			});
			if (ok && dto?.success && dto.data) {
				return { ok: true, reply: dto.data };
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not save reply.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not save reply.') };
		}
	}

	async reportProductReview(
		reviewId: string,
		reason?: string | null
	): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const trimmedReason = reason?.trim() ?? '';
			const { data: dto, ok, message } = await this.httpGateway.request<ApiResponseDto<unknown>>({
				method: HttpMethod.POST,
				url: this.config.endpoints.reportProductReview(reviewId),
				data: trimmedReason.length > 0 ? { reason: trimmedReason } : {},
				withCredentials: true
			});
			if (ok && dto?.success) {
				return { ok: true };
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not report review.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not report review.') };
		}
	}

	async getProductUpdates(
		slug: string,
		options?: { fetch?: PublicCmsFetchInput; limit?: number; offset?: number }
	): Promise<LaunchShowcaseProductUpdatesPageViewModel | null> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const query =
			options?.limit != null || options?.offset != null
				? {
						...(options.limit != null ? { limit: String(options.limit) } : {}),
						...(options.offset != null ? { offset: String(options.offset) } : {})
					}
				: undefined;
		return withNotFoundFallback(async () => {
			const { data: dto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseProductUpdatesPageViewModel>
			>(this.config.endpoints.listProductUpdates(slug), query, reqOpts);
			if (ok && dto?.success && dto.data) {
				return dto.data;
			}
			return null;
		}, null);
	}

	async toggleProductUpdateLike(
		updateId: string,
		viewerLiked: boolean
	): Promise<
		| { ok: true; likeCount: number; viewerLiked: boolean }
		| { ok: false; error: string }
	> {
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<{ likeCount: number; viewerLiked: boolean }>
			>({
				method: viewerLiked ? HttpMethod.DELETE : HttpMethod.POST,
				url: this.config.endpoints.likeProductUpdate(updateId),
				withCredentials: true
			});
			if (ok && dto?.success && dto.data) {
				return {
					ok: true,
					likeCount: dto.data.likeCount,
					viewerLiked: dto.data.viewerLiked
				};
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not update like.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not update like.') };
		}
	}

	async createProductUpdateComment(
		updateId: string,
		body: string
	): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<ApiResponseDto<unknown>>({
				method: HttpMethod.POST,
				url: this.config.endpoints.createProductUpdateComment(updateId),
				data: { body },
				withCredentials: true
			});
			if (ok && dto?.success) {
				return { ok: true };
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not post comment.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not post comment.') };
		}
	}

	async createProductUpdateCommentReply(
		commentId: string,
		body: string
	): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<ApiResponseDto<unknown>>({
				method: HttpMethod.POST,
				url: this.config.endpoints.createProductUpdateCommentReply(commentId),
				data: { body },
				withCredentials: true
			});
			if (ok && dto?.success) {
				return { ok: true };
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not post reply.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not post reply.') };
		}
	}

	async toggleProductUpdateCommentLike(
		commentId: string,
		viewerLiked: boolean
	): Promise<
		| { ok: true; likeCount: number; viewerLiked: boolean }
		| { ok: false; error: string }
	> {
		try {
			const { data: dto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<{ likeCount: number; viewerLiked: boolean }>
			>({
				method: viewerLiked ? HttpMethod.DELETE : HttpMethod.POST,
				url: this.config.endpoints.likeProductUpdateComment(commentId),
				withCredentials: true
			});
			if (ok && dto?.success && dto.data) {
				return {
					ok: true,
					likeCount: dto.data.likeCount,
					viewerLiked: dto.data.viewerLiked
				};
			}
			return { ok: false, error: dto?.message ?? message ?? 'Could not update like.' };
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not update like.') };
		}
	}

	async createProductUpdate(params: {
		entryId: string;
		organizationId: string;
		title?: string | null;
		body: string;
		captureMetricsSnapshot?: boolean;
	}): Promise<
		| { ok: true; update: LaunchShowcaseProductUpdateViewModel }
		| { ok: false; error: string }
	> {
		try {
			const titleText = params.title?.trim() ?? '';
			const { data: createProductUpdateDto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<LaunchShowcaseProductUpdateViewModel>
			>({
				method: HttpMethod.POST,
				url: `${this.config.endpoints.createProductUpdate(params.entryId)}?organizationId=${encodeURIComponent(params.organizationId)}`,
				data: {
					body: params.body,
					...(titleText.length > 0 ? { title: titleText } : {}),
					...(params.captureMetricsSnapshot !== undefined
						? { captureMetricsSnapshot: params.captureMetricsSnapshot }
						: {})
				},
				withCredentials: true
			});
			if (ok && createProductUpdateDto?.success && createProductUpdateDto.data) {
				return { ok: true, update: createProductUpdateDto.data };
			}
			return {
				ok: false,
				error: createProductUpdateDto?.message ?? message ?? 'Could not publish update.'
			};
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not publish update.') };
		}
	}

	async patchProductUpdate(
		updateId: string,
		patch: { title?: string | null; body?: string }
	): Promise<
		| { ok: true; update: LaunchShowcaseProductUpdateViewModel }
		| { ok: false; error: string }
	> {
		try {
			const bodyPayload: { title?: string | null; body?: string } = {};
			if (patch.title !== undefined) {
				const titleText = patch.title?.trim() ?? '';
				bodyPayload.title = titleText.length > 0 ? titleText : null;
			}
			if (patch.body !== undefined) {
				bodyPayload.body = patch.body;
			}
			const { data: patchProductUpdateDto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<LaunchShowcaseProductUpdateViewModel>
			>({
				method: HttpMethod.PATCH,
				url: this.config.endpoints.patchProductUpdate(updateId),
				data: bodyPayload,
				withCredentials: true
			});
			if (ok && patchProductUpdateDto?.success && patchProductUpdateDto.data) {
				return { ok: true, update: patchProductUpdateDto.data };
			}
			return {
				ok: false,
				error: patchProductUpdateDto?.message ?? message ?? 'Could not save changes.'
			};
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not save changes.') };
		}
	}

	async deleteProductUpdate(
		updateId: string
	): Promise<{ ok: true } | { ok: false; error: string }> {
		try {
			const { data: deleteProductUpdateDto, ok, message } = await this.httpGateway.request<
				ApiResponseDto<unknown>
			>({
				method: HttpMethod.DELETE,
				url: this.config.endpoints.deleteProductUpdate(updateId),
				withCredentials: true
			});
			if (ok && deleteProductUpdateDto?.success) {
				return { ok: true };
			}
			return {
				ok: false,
				error: deleteProductUpdateDto?.message ?? message ?? 'Could not delete update.'
			};
		} catch (error) {
			return { ok: false, error: messageFromApiError(error, 'Could not delete update.') };
		}
	}
}