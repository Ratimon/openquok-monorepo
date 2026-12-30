import type { MetaTagsProps } from 'svelte-meta-tags';

import { prepareBlogRichTextForDisplay } from '$lib/blogs/utils/blogContent';
import { createPublicFaqSEOSchema } from '$lib/content/utils/createPublicFaqSEOSchema';
import type { LaunchShowcaseCommunityPresenter } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import {
	LaunchShowcasePostGroupCommunityPresenter,
	type LaunchShowcasePostGroupCommunityHandlers,
	type LaunchShowcasePostGroupCommunityPanelViewModel
} from '$lib/launch-showcase/LaunchShowcasePostGroupCommunity.presenter.svelte';
import type { LaunchShowcaseProductReviewsPageViewModel } from '$lib/launch-showcase/LaunchShowcaseProductReviews.presenter.svelte';
import type { LaunchShowcaseProductUpdatesPageViewModel } from '$lib/launch-showcase/LaunchShowcaseProductUpdates.presenter.svelte';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import {
	buildLaunchProductFaqIntroDescription,
	buildLaunchProductFaqSectionTitle,
	launchProductFaqItemsToPublicFaqItems,
	resolveLaunchProductPageFaqItems
} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';
import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
import type {
	LaunchShowcaseEntryStatus,
	LaunchShowcasePlatformFilter,
	LaunchShowcaseSku
} from '$lib/launch-showcase/launch-showcase.types';
import {
	createLaunchProductDetailSchema,
	resolveLaunchProductSeoDescription
} from '$lib/launch-showcase/utils/seo/createLaunchProductsSeoSchema';
import { CONFIG_SCHEMA_COMPANY } from '$lib/config/constants/config';
import { createMetaData } from '$lib/seo/createMetaData';
import { buildCanonicalUrl, withCanonicalMetaTags } from '$lib/seo/buildCanonicalUrl';
import { createJsonLdGraph, filterNonEmptyJsonLdNodes } from '$lib/seo/jsonLdSchema';
import type { PublicCmsFetchInput } from '$lib/public-cms';
import { stripHtmlToPlainText } from '$lib/utils/plainTextFromHtml';
import { authenticationRepository } from '$lib/user-auth/index';
import { workspaceSettingsPresenter } from '$lib/settings';
import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
import { absoluteUrl } from '$lib/utils/path';

export type LaunchShowcaseProductSocialLinkViewModel = {
	key: string;
	label: string;
	url: string;
};

export type LaunchShowcasePublicConnectedChannelViewModel = {
	identifier: string;
	platform: LaunchShowcasePlatformFilter | null;
	label: string;
	displayHandle: string | null;
	profileUrl: string | null;
	pictureUrl: string | null;
};

export type LaunchShowcaseProductPricingPlanViewModel = {
	name: string;
	priceAmount: number | null;
	priceCurrency: string | null;
	pricePeriod: 'month' | 'year' | 'one_time' | 'free' | 'custom' | null;
	priceDisplay: string | null;
	description: string | null;
	features: string[];
	highlighted: boolean;
	sortOrder: number;
};

export type LaunchShowcaseProductPricingPageViewModel = {
	summary: string | null;
	sourceUrl: string | null;
	verifiedAt: string | null;
	plans: LaunchShowcaseProductPricingPlanViewModel[];
};

export type LaunchShowcaseProductPageFaqItemViewModel = {
	question: string;
	answer: string;
};

export type LaunchShowcaseProductPublicProfileViewModel = {
	name: string;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	galleryUrls: string[];
	pricingLabel: string | null;
	pricingType: 'free' | 'freemium' | 'paid' | null;
	pricingPage: LaunchShowcaseProductPricingPageViewModel;
	tags: string[];
	launchVideoUrl: string | null;
	categories: string[];
	useCases: string[];
	targetAudiences: string[];
	platforms: string[];
	techStack: string[];
	alternatives: string[];
	isOpenSource: boolean;
	repositoryUrl: string | null;
	socialLinks: LaunchShowcaseProductSocialLinkViewModel[];
	acquisitionListed: boolean;
	askingPriceUsd: number | null;
	sellingReason: string | null;
	productPageFaq: LaunchShowcaseProductPageFaqItemViewModel[];
};

export type LaunchShowcaseProductPostDisplayMode = 'embed' | 'apiFallback';

export type LaunchShowcaseProductPostViewModel = {
	id: string;
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	mediaKind: 'video' | 'text' | 'image';
	previewImageUrl: string | null;
	displayMode: LaunchShowcaseProductPostDisplayMode;
};

export type LaunchShowcaseProductPageViewModel = {
	slug: string;
	status: LaunchShowcaseEntryStatus;
	launchSku: LaunchShowcaseSku;
	approvedAt: string | null;
	websiteFollow: boolean;
	isOwnerPreview: boolean;
	isSharePreview: boolean;
	entryId: string;
	listingOrganizationId: string;
	viewerIsOwner: boolean;
	viewerIsFollowing: boolean;
	connectedChannels: LaunchShowcasePublicConnectedChannelViewModel[];
	profile: LaunchShowcaseProductPublicProfileViewModel;
	postGroups: Array<{
		id: string;
		onChart: boolean;
		publishedAt: string;
		posts: LaunchShowcaseProductPostViewModel[];
		communityNotes: LaunchShowcaseNoteViewModel[];
	}>;
};

export type PublicLaunchProductBySlugOwnerPreviewLoadResult = {
	productVm: LaunchShowcaseProductPageViewModel;
	pageMetaTags: MetaTagsProps;
	schemaData: Record<string, unknown>;
};

export type PublicLaunchProductBySlugPublicDetailLoadResult = {
	productVm: LaunchShowcaseProductPageViewModel;
	productReviewsVm: LaunchShowcaseProductReviewsPageViewModel | null;
	productUpdatesVm: LaunchShowcaseProductUpdatesPageViewModel | null;
	deferOwnerPreviewLoad: false;
	pageMetaTags: MetaTagsProps;
	schemaData: Record<string, unknown>;
	noindex: boolean;
};

export type PublicLaunchProductPostGroupCommunityBindingViewModel = {
	panelVm: LaunchShowcasePostGroupCommunityPanelViewModel;
	handlers: LaunchShowcasePostGroupCommunityHandlers;
};

export class PublicLaunchProductBySlugPagePresenter {
	clientProductVm = $state<LaunchShowcaseProductPageViewModel | null>(null);
	clientPreviewLoading = $state(false);
	clientPreviewFailed = $state(false);
	postGroupCommunitySyncEpoch = $state(0);

	private postGroupPresenters = new Map<string, LaunchShowcasePostGroupCommunityPresenter>();

	/** Reactive map for routes/templates; reads child presenter `panelVm` after `syncPostGroupPanels`. */
	postGroupCommunityBindingsByPostGroupId = $derived.by((): Record<
		string,
		PublicLaunchProductPostGroupCommunityBindingViewModel
	> => {
		void this.postGroupCommunitySyncEpoch;
		const bindings: Record<string, PublicLaunchProductPostGroupCommunityBindingViewModel> = {};
		for (const [postGroupId, presenter] of this.postGroupPresenters) {
			const panelVm = presenter.panelVm;
			if (!panelVm) continue;
			bindings[postGroupId] = { panelVm, handlers: presenter.toHandlers() };
		}
		return bindings;
	});

	constructor(
		private readonly launchShowcaseRepository: LaunchShowcaseRepository,
		private readonly launchShowcaseCommunityPresenter: LaunchShowcaseCommunityPresenter
	) {}

	readonly submitHref = absoluteUrl(getRootPathPublicSubmit());

	resolveIsLoggedIn(serverIsLoggedIn: boolean): boolean {
		return authenticationRepository.isAuthenticated() || serverIsLoggedIn === true;
	}

	workspaceOrganizationId = $derived.by(() => {
		if (!this.isLoggedInActive) return null;
		return workspaceSettingsPresenter.currentWorkspaceId ?? null;
	});

	private isLoggedInActive = $state(false);

	setLoggedInContext(isLoggedIn: boolean): void {
		if (this.isLoggedInActive === isLoggedIn) return;
		this.isLoggedInActive = isLoggedIn;
		if (isLoggedIn) {
			void workspaceSettingsPresenter.load({ includeTeam: false });
		}
	}

	viewerOwnsListingFor(productVm: LaunchShowcaseProductPageViewModel): boolean {
		const workspaceOrganizationId = this.workspaceOrganizationId;
		return Boolean(
			workspaceOrganizationId &&
				productVm.listingOrganizationId &&
				workspaceOrganizationId === productVm.listingOrganizationId
		);
	}

	showInternalBadgesFor(productVm: LaunchShowcaseProductPageViewModel): boolean {
		return (
			productVm.isOwnerPreview || productVm.isSharePreview || productVm.status !== 'approved'
		);
	}

	resetOwnerPreviewClientState(): void {
		this.clientPreviewLoading = false;
		this.clientPreviewFailed = false;
		this.clientProductVm = null;
	}

	shouldLoadOwnerPreviewOnClient(params: {
		browser: boolean;
		deferOwnerPreviewLoad: boolean;
		serverProductVm: LaunchShowcaseProductPageViewModel | null;
	}): boolean {
		return params.browser && params.deferOwnerPreviewLoad && params.serverProductVm == null;
	}

	async loadOwnerPreviewOnClient(params: {
		listingSlug: string;
		organizationId?: string;
	}): Promise<void> {
		this.clientPreviewLoading = true;
		this.clientPreviewFailed = false;
		this.clientProductVm = null;
		try {
			await authenticationRepository.checkAuth();
			if (!authenticationRepository.isAuthenticated()) {
				this.clientPreviewFailed = true;
				return;
			}
			const productVm = await this.launchShowcaseRepository.getProductBySlug(params.listingSlug, {
				organizationId: params.organizationId
			});
			if (!productVm) {
				this.clientPreviewFailed = true;
				return;
			}
			this.clientProductVm = productVm;
		} catch {
			this.clientPreviewFailed = true;
		} finally {
			this.clientPreviewLoading = false;
		}
	}

	async loadOwnerPreviewForPageStateless(params: {
		listingSlug: string;
		organizationId?: string;
		companyInformationPm: { config?: { NAME?: string } } | null;
		marketingInformationPm: unknown;
		requestUrl: URL;
	}): Promise<PublicLaunchProductBySlugOwnerPreviewLoadResult | null> {
		const productVm = await this.launchShowcaseRepository.getProductBySlug(params.listingSlug, {
			organizationId: params.organizationId
		});
		if (!productVm) return null;

		const companyName =
			params.companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;
		const customTitle = productVm.profile.name;
		const customDescription = resolveLaunchProductSeoDescription(productVm.profile);

		const metaTags = await createMetaData({
			companyInformation: params.companyInformationPm,
			marketingInformation: params.marketingInformationPm,
			customTitle: `${customTitle} | ${companyName}`,
			customDescription,
			customSlug: `products/${params.listingSlug}`,
			requestUrl: params.requestUrl
		});

		const canonical = buildCanonicalUrl(params.requestUrl);
		const pageMetaTags = withCanonicalMetaTags(
			{ ...metaTags, robots: 'noindex, nofollow' },
			canonical,
			{
				openGraph: { title: customTitle, description: customDescription },
				twitter: { title: customTitle, description: customDescription }
			}
		) satisfies MetaTagsProps;

		const schemaData = createJsonLdGraph(
			createLaunchProductDetailSchema({
				canonical,
				origin: params.requestUrl.origin,
				companyName,
				pageTitle: customTitle,
				pageDescription: customDescription,
				productVm
			})
		);

		return { productVm, pageMetaTags, schemaData };
	}

	async loadPublicProductDetailStateless(params: {
		listingSlug: string;
		fetch?: PublicCmsFetchInput;
		requestUrl: URL;
		companyInformationPm: { config?: { NAME?: string } } | null;
		marketingInformationPm: unknown;
	}): Promise<PublicLaunchProductBySlugPublicDetailLoadResult | null> {
		const productVm = await this.launchShowcaseRepository.getProductBySlug(params.listingSlug, {
			fetch: params.fetch
		});
		if (!productVm) return null;

		const fetchOpts = params.fetch ? { fetch: params.fetch } : undefined;

		const productReviewsVm =
			productVm.status === 'approved' && !productVm.isSharePreview
				? await this.launchShowcaseRepository.getProductReviews(params.listingSlug, fetchOpts)
				: null;

		const productUpdatesVm =
			productVm.status === 'approved' && !productVm.isSharePreview
				? await this.launchShowcaseRepository.getProductUpdates(params.listingSlug, {
						...fetchOpts,
						limit: 1,
						offset: 0
					})
				: null;

		const companyName =
			params.companyInformationPm?.config?.NAME ?? CONFIG_SCHEMA_COMPANY.NAME.default;

		const customTitle = productVm.profile.name;
		const customDescription = resolveLaunchProductSeoDescription(productVm.profile);

		const metaTags = await createMetaData({
			companyInformation: params.companyInformationPm,
			marketingInformation: params.marketingInformationPm,
			customTitle: `${customTitle} | ${companyName}`,
			customDescription,
			customSlug: `products/${params.listingSlug}`,
			requestUrl: params.requestUrl
		});

		const canonical = buildCanonicalUrl(params.requestUrl);
		const robots =
			productVm.isOwnerPreview || productVm.status !== 'approved'
				? 'noindex, nofollow'
				: 'index,follow';

		const pageMetaTags = withCanonicalMetaTags(
			{ ...metaTags, robots },
			canonical,
			{
				openGraph: { title: customTitle, description: customDescription },
				twitter: { title: customTitle, description: customDescription }
			}
		) satisfies MetaTagsProps;

		const showProductFaqJsonLd =
			productVm.status === 'approved' && !productVm.isSharePreview;

		const reviewsSchemaInput =
			productReviewsVm?.summary?.reviewCount && productReviewsVm.summary.reviewCount > 0
				? {
						summary: {
							reviewCount: productReviewsVm.summary.reviewCount,
							averageRating: productReviewsVm.summary.averageRating
						},
						reviews: productReviewsVm.reviews.map((row) => ({
							id: row.id,
							rating: row.rating,
							body: row.body,
							createdAt: row.createdAt,
							author: {
								fullName: row.author.fullName,
								username: row.author.username
							}
						}))
					}
				: null;

		const productFaqJsonLd = showProductFaqJsonLd
			? (() => {
					const { profile } = productVm;
					const reviewsSummary =
						productReviewsVm?.summary?.reviewCount
							? {
									reviewCount: productReviewsVm.summary.reviewCount,
									averageRating: productReviewsVm.summary.averageRating
								}
							: null;
					const faqItems = resolveLaunchProductPageFaqItems({
						productName: profile.name,
						slug: productVm.slug,
						approvedAt: productVm.approvedAt,
						websiteFollow: productVm.websiteFollow,
						profile,
						reviewsSummary,
						savedFaqs: profile.productPageFaq
					});
					const introHtml = buildLaunchProductFaqIntroDescription({
						productName: profile.name,
						profile
					});

					return createPublicFaqSEOSchema({
						pageUrl: `${canonical}#product-faq`,
						name: buildLaunchProductFaqSectionTitle(profile.name),
						description: stripHtmlToPlainText(
							prepareBlogRichTextForDisplay(introHtml)
						),
						items: launchProductFaqItemsToPublicFaqItems(faqItems)
					});
				})()
			: {};

		const schemaData = createJsonLdGraph(
			filterNonEmptyJsonLdNodes([
				...createLaunchProductDetailSchema({
					canonical,
					origin: params.requestUrl.origin,
					companyName,
					pageTitle: customTitle,
					pageDescription: customDescription,
					productVm,
					reviewsInput: reviewsSchemaInput,
					hasFaqSection: showProductFaqJsonLd
				}),
				productFaqJsonLd
			])
		);

		return {
			productVm,
			productReviewsVm,
			productUpdatesVm,
			deferOwnerPreviewLoad: false,
			pageMetaTags,
			schemaData,
			noindex: productVm.isOwnerPreview || productVm.status !== 'approved'
		};
	}

	syncPostGroupPanels(params: {
		productVm: LaunchShowcaseProductPageViewModel;
		isLoggedIn: boolean;
		signInReturnPath: string;
		showComposer: boolean;
	}): void {
		const viewerUserId = authenticationRepository.currentUser?.id ?? null;
		const workspaceOrganizationId = this.workspaceOrganizationId;
		const viewerOwnsListing = this.viewerOwnsListingFor(params.productVm);

		const activeIds = new Set<string>();
		let panelsChanged = false;
		for (const group of params.productVm.postGroups) {
			activeIds.add(group.id);
			let presenter = this.postGroupPresenters.get(group.id);
			if (!presenter) {
				presenter = new LaunchShowcasePostGroupCommunityPresenter(
					this.launchShowcaseRepository,
					this.launchShowcaseCommunityPresenter
				);
				this.postGroupPresenters.set(group.id, presenter);
				panelsChanged = true;
			}
			if (
				presenter.syncContext({
					postGroupId: group.id,
					listingOrganizationId: params.productVm.listingOrganizationId,
					initialNotes: group.communityNotes ?? [],
					isLoggedIn: params.isLoggedIn,
					workspaceOrganizationId,
					viewerOwnsListing,
					signInReturnPath: params.signInReturnPath,
					showComposer: params.showComposer,
					viewerUserId
				})
			) {
				panelsChanged = true;
			}
		}

		for (const id of [...this.postGroupPresenters.keys()]) {
			if (!activeIds.has(id)) {
				this.postGroupPresenters.delete(id);
				panelsChanged = true;
			}
		}

		if (panelsChanged) {
			this.postGroupCommunitySyncEpoch += 1;
		}
	}

	postGroupPresenter(postGroupId: string): LaunchShowcasePostGroupCommunityPresenter | undefined {
		return this.postGroupPresenters.get(postGroupId);
	}

	postGroupCommunityPanel(postGroupId: string): LaunchShowcasePostGroupCommunityPanelViewModel | null {
		return this.postGroupPresenters.get(postGroupId)?.panelVm ?? null;
	}

	postGroupCommunityHandlers(postGroupId: string): LaunchShowcasePostGroupCommunityHandlers | null {
		const presenter = this.postGroupPresenters.get(postGroupId);
		return presenter ? presenter.toHandlers() : null;
	}

	loadingPreviewState(params: {
		deferOwnerPreviewLoad: boolean;
		productVm: LaunchShowcaseProductPageViewModel | null;
	}): boolean {
		return Boolean(
			params.deferOwnerPreviewLoad &&
				!params.productVm &&
				(this.clientPreviewLoading || !this.clientPreviewFailed)
		);
	}

	previewUnavailableState(params: {
		deferOwnerPreviewLoad: boolean;
		productVm: LaunchShowcaseProductPageViewModel | null;
	}): boolean {
		return Boolean(
			params.deferOwnerPreviewLoad &&
				!params.productVm &&
				!this.clientPreviewLoading &&
				this.clientPreviewFailed
		);
	}
}