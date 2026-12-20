import type { HttpGateway } from '$lib/core/HttpGateway';
import { HttpMethod, withNotFoundFallback, withOptionalCmsFallback } from '$lib/core/HttpGateway';
import {
	publicCmsServerRequestOptions,
	type PublicCmsFetchInput,
	type PublicCmsServerFetchOptions
} from '$lib/public-cms';

import type { LaunchShowcaseConfig } from '$lib/launch-showcase/constants/config';
import { normalizeLaunchShowcaseChartVm } from '$lib/launch-showcase/utils/normalizeLaunchShowcaseChartVm';
import { normalizeLaunchShowcaseProductPageVm } from '$lib/launch-showcase/utils/normalizeLaunchShowcaseProductPageVm';
import type {
	LaunchShowcaseAdminQueueRowVm,
	LaunchShowcaseChartTab,
	LaunchShowcaseChartVm,
	LaunchShowcasePlatformFilter,
	LaunchShowcaseProductCatalogVm,
	LaunchShowcaseProductPageVm,
	LaunchShowcaseProductTagVm,
	LaunchProductsHubSort,
	LaunchShowcaseSku,
	LaunchShowcaseNoteRatingVm,
	LaunchShowcaseNoteVm,
	LaunchShowcaseSubmitGateVm,
	LaunchShowcaseWorkspaceEntryVm,
	LaunchShowcaseImportPostResultVm,
	LaunchShowcaseWorkspaceSettingsVm,
	LaunchShowcaseOwnerOverviewVm,
	LaunchShowcaseEntryPreviewShareStatusVm,
	LaunchShowcaseEntryPreviewShareRotateResultVm,
	LaunchShowcaseCreatorTopPostVm,
	LaunchShowcaseCreatorHelpfulNoteVm,
	LaunchShowcaseAdminClaimRowVm,
	LaunchShowcaseAdminCreateClaimResultVm,
	LaunchShowcasePublicClaimPageVm,
	LaunchShowcaseAdminCreateClaimFormValues
} from '$lib/launch-showcase/launch-showcase.types';

type ApiResponseDto<T> = {
	success: boolean;
	data: T;
	message?: string;
};

type ChartResponseDto = ApiResponseDto<LaunchShowcaseChartVm>;

export type GetLaunchShowcaseChartParams = {
	fetch?: typeof fetch | PublicCmsServerFetchOptions;
	windowDays: number;
	tab?: LaunchShowcaseChartTab;
	platform?: LaunchShowcasePlatformFilter;
	search?: string;
	limit?: number;
	offset?: number;
};

export class LaunchShowcaseRepository {
	constructor(
		private readonly httpGateway: HttpGateway,
		private readonly config: LaunchShowcaseConfig
	) {}

	async getChart(params: GetLaunchShowcaseChartParams): Promise<LaunchShowcaseChartVm> {
		const query = new URLSearchParams();
		query.set('windowDays', String(params.windowDays));
		if (params.tab) query.set('tab', params.tab);
		if (params.platform) query.set('platform', params.platform);
		if (params.search) query.set('search', params.search);
		if (params.limit != null) query.set('limit', String(params.limit));
		if (params.offset != null) query.set('offset', String(params.offset));

		const url = `${this.config.endpoints.getChart}?${query.toString()}`;

		const empty: LaunchShowcaseChartVm = {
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
				return normalizeLaunchShowcaseChartVm(chartDto.data);
			}
			return empty;
		}, empty);
	}

	async getProductBySlug(
		slug: string,
		options?: { fetch?: PublicCmsFetchInput; organizationId?: string | null }
	): Promise<LaunchShowcaseProductPageVm | null> {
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
				ApiResponseDto<LaunchShowcaseProductPageVm>
			>(url, undefined, reqOpts);
			if (ok && productDto?.success && productDto.data) {
				return normalizeLaunchShowcaseProductPageVm(productDto.data);
			}
			return null;
		}, null);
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
	): Promise<LaunchShowcaseProductCatalogVm> {
		const query = new URLSearchParams();
		if (params.search?.trim()) query.set('q', params.search.trim());
		if (params.tagSlug?.trim()) query.set('tag', params.tagSlug.trim());
		if (params.tagSlugs?.length) query.set('tags', params.tagSlugs.join(','));
		query.set('sort', params.sort);
		query.set('limit', String(params.limit));
		query.set('offset', String(params.offset));

		const url = `${this.config.endpoints.listProducts}?${query.toString()}`;
		const empty: LaunchShowcaseProductCatalogVm = {
			items: [],
			total: 0,
			limit: params.limit,
			offset: params.offset,
			sort: params.sort
		};

		return withOptionalCmsFallback(async () => {
			const { data: catalogDto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseProductCatalogVm>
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
	): Promise<LaunchShowcaseProductTagVm[]> {
		const query = new URLSearchParams();
		if (params?.limit != null) query.set('limit', String(params.limit));
		const qs = query.toString();
		const url = qs
			? `${this.config.endpoints.listProductTags}?${qs}`
			: this.config.endpoints.listProductTags;

		return withOptionalCmsFallback(async () => {
			const { data: tagsDto, ok } = await this.httpGateway.get<
				ApiResponseDto<{ tags: LaunchShowcaseProductTagVm[] }>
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
	): Promise<LaunchShowcaseProductPageVm | null> {
		const trimmed = token.trim();
		if (!trimmed) {
			return null;
		}
		const url = this.config.endpoints.getProductByPreviewToken(trimmed);
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: false };
		const { data: productDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseProductPageVm>
		>(url, undefined, reqOpts);
		if (ok && productDto?.success && productDto.data) {
			return normalizeLaunchShowcaseProductPageVm(productDto.data);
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

	async listWorkspaceEntries(organizationId: string): Promise<LaunchShowcaseWorkspaceEntryVm[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryVm[]>
		>(this.config.endpoints.entries, { organizationId }, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async getSubmitGate(organizationId: string, entryId?: string): Promise<LaunchShowcaseSubmitGateVm | null> {
		const { data: gateDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcaseSubmitGateVm>>(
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
		launchSku: LaunchShowcaseSku;
		integrationIds: string[];
		postUrls: string[];
	}): Promise<LaunchShowcaseWorkspaceEntryVm | null> {
		const { data: upsertDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryVm>
		>({
			method: HttpMethod.PUT,
			url: `${this.config.endpoints.entries}?organizationId=${encodeURIComponent(params.organizationId)}`,
			data: {
				productProfileId: params.productProfileId,
				slug: params.slug,
				launchSku: params.launchSku,
				integrationIds: params.integrationIds,
				postUrls: params.postUrls
			},
			withCredentials: true
		});
		if (ok && upsertDto?.success && upsertDto.data) {
			return upsertDto.data;
		}
		return null;
	}

	async importPostToWorkspaceEntry(params: {
		organizationId: string;
		entryId: string;
		postUrl: string;
		integrationId: string;
	}): Promise<LaunchShowcaseImportPostResultVm | null> {
		const { data: importDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseImportPostResultVm>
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

	async queueWorkspaceEntry(
		organizationId: string,
		entryId: string,
		launchSku?: LaunchShowcaseSku
	): Promise<LaunchShowcaseWorkspaceEntryVm | null> {
		const { data: queueDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceEntryVm>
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

	async listAdminQueue(): Promise<LaunchShowcaseAdminQueueRowVm[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseAdminQueueRowVm[]>
		>(this.config.endpoints.adminEntries, undefined, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async reviewAdminEntry(
		entryId: string,
		status: 'approved' | 'rejected',
		options?: { rejectionReason?: string; submitGateWaived?: boolean }
	): Promise<boolean> {
		const { data: reviewDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.PATCH,
			url: this.config.endpoints.adminReviewEntry(entryId),
			data: {
				status,
				...(options?.rejectionReason ? { rejectionReason: options.rejectionReason } : {}),
				...(options?.submitGateWaived ? { submitGateWaived: true } : {})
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

	async rateNote(noteId: string, rating: LaunchShowcaseNoteRatingVm): Promise<boolean> {
		const { data: rateDto, ok } = await this.httpGateway.request<ApiResponseDto<unknown>>({
			method: HttpMethod.POST,
			url: this.config.endpoints.rateNote(noteId),
			data: { rating },
			withCredentials: true
		});
		return ok && rateDto?.success === true;
	}

	async listPostGroupNotes(postGroupId: string): Promise<LaunchShowcaseNoteVm[]> {
		const { data: listDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcaseNoteVm[]>>(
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
	): Promise<LaunchShowcaseNoteVm | null> {
		const { data: createDto, ok } = await this.httpGateway.request<ApiResponseDto<LaunchShowcaseNoteVm>>(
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

	async getWorkspaceSettings(organizationId: string): Promise<LaunchShowcaseWorkspaceSettingsVm | null> {
		const { data: settingsDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseWorkspaceSettingsVm>
		>(this.config.endpoints.workspaceSettings, { organizationId }, { withCredentials: true });
		if (ok && settingsDto?.data) {
			return settingsDto.data;
		}
		return null;
	}

	async updateWorkspaceSettings(
		organizationId: string,
		patch: { defaultImportProductProfileId: string | null }
	): Promise<LaunchShowcaseWorkspaceSettingsVm | null> {
		const { data: settingsDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseWorkspaceSettingsVm>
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
	): Promise<LaunchShowcaseEntryPreviewShareStatusVm | null> {
		const { data: statusDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareStatusVm>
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
	): Promise<LaunchShowcaseEntryPreviewShareRotateResultVm | null> {
		const { data: rotateDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareRotateResultVm>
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
	): Promise<LaunchShowcaseEntryPreviewShareStatusVm | null> {
		const { data: disableDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseEntryPreviewShareStatusVm>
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
	): Promise<LaunchShowcaseOwnerOverviewVm | null> {
		return withNotFoundFallback(async () => {
			const { data: overviewDto, ok } = await this.httpGateway.get<
				ApiResponseDto<LaunchShowcaseOwnerOverviewVm>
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
	): Promise<LaunchShowcaseCreatorTopPostVm[]> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseCreatorTopPostVm[]>
		>(this.config.endpoints.creatorTopPosts(username), undefined, reqOpts);
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async getCreatorHelpfulNotes(
		username: string,
		options?: { fetch?: typeof fetch }
	): Promise<LaunchShowcaseCreatorHelpfulNoteVm[]> {
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseCreatorHelpfulNoteVm[]>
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
	): Promise<LaunchShowcasePublicClaimPageVm | null> {
		const query = new URLSearchParams({ token });
		const url = `${this.config.endpoints.getPublicClaim(claimId)}?${query.toString()}`;
		const reqOpts = options?.fetch
			? publicCmsServerRequestOptions(options.fetch)
			: { withCredentials: true };
		const { data: claimDto, ok } = await this.httpGateway.get<ApiResponseDto<LaunchShowcasePublicClaimPageVm>>(
			url,
			undefined,
			reqOpts
		);
		if (ok && claimDto?.success && claimDto.data) {
			return claimDto.data;
		}
		return null;
	}

	async listAdminClaims(): Promise<LaunchShowcaseAdminClaimRowVm[]> {
		const { data: listDto, ok } = await this.httpGateway.get<
			ApiResponseDto<LaunchShowcaseAdminClaimRowVm[]>
		>(this.config.endpoints.adminClaims, undefined, { withCredentials: true });
		if (ok && listDto?.data) {
			return listDto.data;
		}
		return [];
	}

	async createAdminClaim(
		body: LaunchShowcaseAdminCreateClaimFormValues
	): Promise<LaunchShowcaseAdminCreateClaimResultVm | null> {
		const payload = {
			recipientEmail: body.recipientEmail,
			businessName: body.businessName,
			...(body.tagline?.trim() ? { tagline: body.tagline.trim() } : {}),
			...(body.logoUrl?.trim() ? { logoUrl: body.logoUrl.trim() } : {}),
			...(body.sourceUrl?.trim() ? { sourceUrl: body.sourceUrl.trim() } : {})
		};
		const { data: createDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseAdminCreateClaimResultVm>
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

	async markAdminClaimSent(claimId: string): Promise<LaunchShowcaseAdminClaimRowVm | null> {
		const { data: markDto, ok } = await this.httpGateway.request<
			ApiResponseDto<LaunchShowcaseAdminClaimRowVm>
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
}