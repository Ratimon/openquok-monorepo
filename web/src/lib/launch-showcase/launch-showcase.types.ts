import { z } from 'zod';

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

export type LaunchShowcaseChartPostVm = {
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	mediaKind: 'video' | 'text' | 'image';
};

export type LaunchShowcaseChartTopNoteVm = {
	id: string;
	promptKey?: string;
	questionText?: string;
	excerpt: string;
	score: number;
	ratingCount: number;
};

export type LaunchShowcaseChartRowVm = {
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
	leadPost: LaunchShowcaseChartPostVm | null;
	topNote: LaunchShowcaseChartTopNoteVm | null;
	communityNotes: LaunchShowcaseNoteVm[];
	viewerIsOwner: boolean;
	viewerIsFollowing: boolean;
	weekCommunityNoteCount: number;
};

export type LaunchShowcaseChartVm = {
	windowDays: number;
	tab: LaunchShowcaseChartTab;
	platform: LaunchShowcasePlatformFilter | null;
	rows: LaunchShowcaseChartRowVm[];
	totalCount: number;
};

export type SocialChartHubFilters = {
	windowDays: 7 | 30 | 90;
	tab: LaunchShowcaseChartTab;
	platform: LaunchShowcasePlatformFilter | 'all';
	search: string;
};

export type LaunchShowcaseEntryStatus = 'draft' | 'queued' | 'approved' | 'rejected' | 'unpublished';

export type LaunchShowcaseSku = 'free' | 'standard' | 'premium';

export type LaunchShowcaseProductSocialLinkVm = {
	key: string;
	label: string;
	url: string;
};

export type LaunchShowcaseProductPricingPlanVm = {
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

export type LaunchShowcaseProductPricingPageVm = {
	summary: string | null;
	sourceUrl: string | null;
	verifiedAt: string | null;
	plans: LaunchShowcaseProductPricingPlanVm[];
};

export type LaunchShowcaseProductPublicProfileVm = {
	name: string;
	tagline: string | null;
	description: string | null;
	websiteUrl: string | null;
	logoUrl: string | null;
	galleryUrls: string[];
	pricingLabel: string | null;
	pricingType: 'free' | 'freemium' | 'paid' | null;
	pricingPage: LaunchShowcaseProductPricingPageVm;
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
	socialLinks: LaunchShowcaseProductSocialLinkVm[];
	acquisitionListed: boolean;
	askingPriceUsd: number | null;
	sellingReason: string | null;
};

export type LaunchShowcaseProductPostVm = {
	id: string;
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	mediaKind: 'video' | 'text' | 'image';
};

export type LaunchShowcaseProductPageVm = {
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
	profile: LaunchShowcaseProductPublicProfileVm;
	postGroups: Array<{
		id: string;
		onChart: boolean;
		publishedAt: string;
		posts: LaunchShowcaseProductPostVm[];
		communityNotes: LaunchShowcaseNoteVm[];
	}>;
};

export type LaunchProductsHubSort = 'newest' | 'name';

export type LaunchProductsHubFilters = {
	sort: LaunchProductsHubSort;
	search?: string;
	category?: string;
	tags?: string[];
};

export type LaunchShowcaseProductCatalogItemVm = {
	slug: string;
	name: string;
	tagline: string | null;
	logoUrl: string | null;
	tags: string[];
	approvedAt: string;
	pricingLabel: string | null;
};

export type LaunchShowcaseProductCatalogVm = {
	items: LaunchShowcaseProductCatalogItemVm[];
	total: number;
	limit: number;
	offset: number;
	sort: LaunchProductsHubSort;
};

export type LaunchShowcaseProductTagVm = {
	slug: string;
	label: string;
	count: number;
};

export type LaunchProductsHubCategorySidebarVm = {
	slug: string;
	name: string;
	count: number;
};

export type LaunchShowcaseWorkspaceEntryVm = {
	id: string;
	slug: string;
	status: LaunchShowcaseEntryStatus;
	launchSku: LaunchShowcaseSku;
	productProfileId: string;
	productName: string | null;
	approvedAt: string | null;
};

export type LaunchShowcaseImportPostResultVm = {
	showcasePostId: string;
	postGroupId: string;
};

export type LaunchShowcaseSubmitGateVm = {
	followSatisfied: boolean;
	noteSatisfied: boolean;
	ratingSatisfied: boolean;
	waived: boolean;
	canQueue: boolean;
	noteRequiredAfter: string | null;
};

export type LaunchShowcaseNoteRatingVm = 'not_helpful' | 'somewhat_helpful' | 'helpful';

export type LaunchShowcaseNoteVm = {
	id: string;
	promptKey?: string;
	questionText?: string;
	body: string;
	authorUserId: string;
	authorProductProfileId: string | null;
	createdAt: string;
	score: number;
	ratingCount: number;
	viewerRating: LaunchShowcaseNoteRatingVm | null;
};

export type LaunchShowcaseWorkspaceSettingsVm = {
	defaultImportProductProfileId: string | null;
	creditBalance: number;
	bundledLaunchSku: 'standard' | 'premium' | null;
	bundledLaunchGrantConsumed: boolean;
	primaryListingSlug: string | null;
	primaryLaunchSku: LaunchShowcaseSku | null;
	chartSlotsUsed: number;
	chartSlotsCap: number;
	websiteDofollow: boolean;
	nextQualifyingNoteBy: string | null;
};

export type LaunchShowcaseEntryPreviewShareStatusVm = {
	enabled: boolean;
	/** Route prefix when enabled; full URL is returned only from create/rotate. */
	previewPath: string | null;
};

export type LaunchShowcaseEntryPreviewShareRotateResultVm =
	LaunchShowcaseEntryPreviewShareStatusVm & {
		token: string;
		rotatedAt: string;
	};

export type LaunchShowcaseOwnerOverviewVm = {
	entry: {
		id: string;
		slug: string;
		status: LaunchShowcaseEntryStatus;
		launchSku: LaunchShowcaseSku;
		productProfileId: string;
		productName: string | null;
		approvedAt: string | null;
		websiteFollow: boolean;
	};
	chartSlotsUsed: number;
	chartSlotsCap: number;
	totalPostGroups: number;
	changelog: string | null;
};

export type LaunchShowcaseCreatorTopPostVm = {
	id: string;
	listingSlug: string;
	productName: string;
	platform: LaunchShowcasePlatformFilter;
	title: string | null;
	caption: string | null;
	postUrl: string;
	viewCount: number;
	publishedAt: string;
	onChart: boolean;
	websiteFollow: boolean;
};

export type LaunchShowcaseCreatorHelpfulNoteVm = {
	id: string;
	body: string;
	createdAt: string;
	score: number;
	ratingCount: number;
	listingSlug: string;
	productName: string;
	postTitle: string | null;
};

export type LaunchShowcaseAdminQueueRowVm = {
	id: string;
	slug: string;
	status: LaunchShowcaseEntryStatus;
	launchSku: LaunchShowcaseSku;
	organizationId: string;
	productProfileId: string;
	productName: string | null;
	tagline: string | null;
	websiteUrl: string | null;
};

export type LaunchShowcaseAdminClaimRowVm = {
	id: string;
	recipientEmail: string;
	businessName: string;
	tagline: string | null;
	logoUrl: string | null;
	sourceUrl: string | null;
	outreachSentAt: string | null;
	claimedAt: string | null;
	claimedByUserId: string | null;
	createdAt: string;
	expiresAt: string | null;
	isExpired: boolean;
};

export type LaunchShowcaseAdminCreateClaimResultVm = {
	claim: LaunchShowcaseAdminClaimRowVm;
	outreachToken: string;
};

export type LaunchShowcasePublicClaimPageVm = {
	claimId: string;
	businessName: string;
	tagline: string | null;
	logoUrl: string | null;
	sourceUrl: string | null;
	alreadyClaimed: boolean;
	isExpired: boolean;
};

const optionalHttpUrl = z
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
	logoUrl: optionalHttpUrl,
	sourceUrl: optionalHttpUrl
});

export type LaunchShowcaseAdminCreateClaimFormValues = z.infer<
	typeof launchShowcaseAdminCreateClaimFormSchema
>;