import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
import { emptyLaunchProductPricingPageVm } from '$lib/launch-showcase/utils/product/launchProductPricingPage';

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

/** Guard public product page rendering when API fields are partial. */
export function normalizeLaunchShowcaseProductPageViewModel(
	raw: LaunchShowcaseProductPageViewModel
): LaunchShowcaseProductPageViewModel {
	const profile = raw.profile ?? ({} as LaunchShowcaseProductPageViewModel['profile']);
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
					posts: Array.isArray(group.posts) ? group.posts : [],
					communityNotes: Array.isArray(group.communityNotes) ? group.communityNotes : []
				}))
			: []
	};
}