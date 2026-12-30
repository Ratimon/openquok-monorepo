import type {
	LaunchShowcaseProductPageViewModel,
	LaunchShowcaseProductPostViewModel
} from '$lib/launch-showcase/launch-showcase.types';
import { emptyLaunchProductPricingPageVm } from '$lib/launch-showcase/utils/product/launchProductPricingPage';
import { publicLaunchShowcaseProductPostDisplayMode } from '$lib/launch-showcase/utils/product/publicLaunchShowcaseProductPostDisplayMode';

const emptyProfileFields = {
	launchVideoUrl: null,
	categories: [] as string[],
	useCases: [] as string[],
	targetAudiences: [] as string[],
	platforms: [] as string[],
	techStack: [] as string[],
	alternatives: [] as string[],
	isOpenSource: false,
	repositoryUrl: null,
	socialLinks: [] as LaunchShowcaseProductPageViewModel['profile']['socialLinks'],
	acquisitionListed: false,
	askingPriceUsd: null,
	sellingReason: null,
	productPageFaq: [] as LaunchShowcaseProductPageViewModel['profile']['productPageFaq'],
	pricingType: null as LaunchShowcaseProductPageViewModel['profile']['pricingType'],
	pricingPage: emptyLaunchProductPricingPageVm()
};

type RawLaunchShowcaseProductPost = Omit<LaunchShowcaseProductPostViewModel, 'displayMode'> & {
	displayMode?: LaunchShowcaseProductPostViewModel['displayMode'];
};

function normalizeProductPost(
	post: RawLaunchShowcaseProductPost,
	preferApiFallback: boolean
): LaunchShowcaseProductPostViewModel {
	const displayMode = publicLaunchShowcaseProductPostDisplayMode(post.platform, {
		preferApiFallback
	});
	return {
		...post,
		previewImageUrl: post.previewImageUrl?.trim() || null,
		displayMode
	};
}

/** Guard public product page rendering when API fields are partial. */
export function normalizeLaunchShowcaseProductPageViewModel(
	raw: LaunchShowcaseProductPageViewModel
): LaunchShowcaseProductPageViewModel {
	const profile = raw.profile ?? ({} as LaunchShowcaseProductPageViewModel['profile']);
	const preferApiFallback = raw.isOwnerPreview === true;
	return {
		...raw,
		connectedChannels: Array.isArray(raw.connectedChannels)
			? raw.connectedChannels.map((channel) => ({
					identifier: channel.identifier?.trim() || 'unknown',
					platform: channel.platform ?? null,
					label: channel.label?.trim() || 'Channel',
					displayHandle: channel.displayHandle?.trim() || null,
					profileUrl: channel.profileUrl?.trim() || null,
					pictureUrl: channel.pictureUrl?.trim() || null
				}))
			: [],
		entryId: raw.entryId ?? '',
		listingOrganizationId: raw.listingOrganizationId ?? '',
		viewerIsOwner: raw.viewerIsOwner === true,
		viewerIsFollowing: raw.viewerIsFollowing === true,
		isOwnerPreview: raw.isOwnerPreview === true,
		isSharePreview: raw.isSharePreview === true,
		profile: {
			...emptyProfileFields,
			...profile,
			name: profile.name?.trim() || 'Untitled product',
			tagline: profile.tagline ?? null,
			description: profile.description ?? null,
			websiteUrl: profile.websiteUrl ?? null,
			logoUrl: profile.logoUrl ?? null,
			galleryUrls: Array.isArray(profile.galleryUrls) ? profile.galleryUrls : [],
			pricingLabel: profile.pricingLabel ?? null,
			pricingType: profile.pricingType ?? null,
			pricingPage: profile.pricingPage ?? emptyLaunchProductPricingPageVm(),
			tags: Array.isArray(profile.tags) ? profile.tags : [],
			categories: Array.isArray(profile.categories) ? profile.categories : [],
			useCases: Array.isArray(profile.useCases) ? profile.useCases : [],
			targetAudiences: Array.isArray(profile.targetAudiences) ? profile.targetAudiences : [],
			platforms: Array.isArray(profile.platforms) ? profile.platforms : [],
			techStack: Array.isArray(profile.techStack) ? profile.techStack : [],
			alternatives: Array.isArray(profile.alternatives) ? profile.alternatives : [],
			socialLinks: Array.isArray(profile.socialLinks) ? profile.socialLinks : [],
			isOpenSource: profile.isOpenSource === true,
			acquisitionListed: profile.acquisitionListed === true,
			productPageFaq: Array.isArray(profile.productPageFaq)
				? profile.productPageFaq.filter(
						(row): row is LaunchShowcaseProductPageViewModel['profile']['productPageFaq'][number] =>
							typeof row?.question === 'string' && typeof row?.answer === 'string'
					)
				: []
		},
		postGroups: Array.isArray(raw.postGroups)
			? raw.postGroups.map((group) => ({
					...group,
					posts: Array.isArray(group.posts)
						? group.posts.map((post) => normalizeProductPost(post, preferApiFallback))
						: [],
					communityNotes: Array.isArray(group.communityNotes) ? group.communityNotes : []
				}))
			: []
	};
}