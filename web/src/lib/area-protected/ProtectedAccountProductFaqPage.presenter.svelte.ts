import type {
	AutoLaunchProductsPresenter,
	AutoLaunchProfileSavePayload
} from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';
import { businessProfileDataFormSchema } from '$lib/auto-launch/auto-launch.types';
import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type {
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseOwnerPresenter
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';
import {
	buildAccountLaunchProductFaqSeedItems,
	type LaunchProductFaqItem,
	type LaunchProductFaqReviewsSummary
} from '$lib/launch-showcase/utils/product/buildLaunchProductBasicFaq';
import {
	buildLiveProductHref,
	isLaunchShowcaseListingPublic
} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
import { url } from '$lib/utils/path';

export type ProtectedAccountProductFaqEditorRow = LaunchProductFaqItem;

export type ProtectedAccountProductFaqPageViewModel = {
	publicFaqHref: string | null;
};

/**
 * Account → product listing → FAQ tab.
 */
export class ProtectedAccountProductFaqPagePresenter {
	reviewsSummary = $state<LaunchProductFaqReviewsSummary | null>(null);
	faqEditorKey = $state('');
	faqRows = $state<ProtectedAccountProductFaqEditorRow[]>([]);
	saving = $state(false);

	private reviewsLoadSeq = 0;

	constructor(
		private readonly launchShowcaseRepository: LaunchShowcaseRepository,
		private readonly autoLaunchProductsPresenter: AutoLaunchProductsPresenter,
		private readonly launchShowcaseOwnerPresenter: LaunchShowcaseOwnerPresenter
	) {}

	get editingProfileVm(): AutoLaunchProductProfileDto | null {
		return this.autoLaunchProductsPresenter.editingProfileVm;
	}

	faqPageVm(params: {
		listingSlug: string;
		entryStatus: LaunchShowcaseEntryStatus | null | undefined;
	}): ProtectedAccountProductFaqPageViewModel {
		const { listingSlug, entryStatus } = params;
		const isApproved =
			entryStatus != null && isLaunchShowcaseListingPublic(entryStatus);
		const publicFaqHref =
			isApproved && listingSlug
				? url(`${buildLiveProductHref(listingSlug)}#product-faq`)
				: null;
		return { publicFaqHref };
	}

	syncProfilesLoad(): void {
		void this.autoLaunchProductsPresenter.loadProfiles();
	}

	syncOpenEditComposer(profileId: string | null): void {
		if (!profileId) return;
		this.autoLaunchProductsPresenter.openEditComposer(profileId);
	}

	async loadProductReviews(listingSlug: string): Promise<void> {
		const loadSeq = ++this.reviewsLoadSeq;
		const slug = listingSlug.trim().toLowerCase();
		if (!slug) {
			this.reviewsSummary = null;
			return;
		}
		const vm = await this.launchShowcaseRepository.getProductReviews(slug);
		if (loadSeq !== this.reviewsLoadSeq) return;
		if (vm?.summary?.reviewCount) {
			this.reviewsSummary = {
				reviewCount: vm.summary.reviewCount,
				averageRating: vm.summary.averageRating
			};
		} else {
			this.reviewsSummary = null;
		}
	}

	syncFaqEditorSeed(params: {
		profile: AutoLaunchProductProfileDto;
		entry: LaunchShowcaseOwnerOverviewViewModel['entry'];
		reviewsSummary: LaunchProductFaqReviewsSummary | null;
	}): void {
		const { profile, entry, reviewsSummary } = params;
		const savedFaqs = profile.profileData.chart_product_faq;
		const hasSaved =
			Array.isArray(savedFaqs) && savedFaqs.some((row) => row.question.trim().length > 0);
		const reviewsKey = hasSaved
			? 'saved'
			: `${reviewsSummary?.reviewCount ?? 0}:${reviewsSummary?.averageRating ?? 'none'}`;
		const nextKey = `${profile.id}:${profile.updatedAt}:${reviewsKey}`;
		if (nextKey === this.faqEditorKey) return;

		this.faqEditorKey = nextKey;
		this.faqRows = buildAccountLaunchProductFaqSeedItems({
			productName: profile.name,
			slug: entry.slug,
			approvedAt: entry.approvedAt,
			websiteFollow: entry.websiteFollow,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			profileData: profile.profileData,
			reviewsSummary
		});
	}

	profileToSavePayload(
		profile: AutoLaunchProductProfileDto,
		faqRows: readonly ProtectedAccountProductFaqEditorRow[]
	): AutoLaunchProfileSavePayload {
		return {
			name: profile.name,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			logoUrl: profile.logoUrl,
			profileData: businessProfileDataFormSchema.parse({
				...profile.profileData,
				chart_product_faq:
					faqRows.length > 0
						? faqRows.map((row) => ({
								question: row.question,
								answer: row.answer
							}))
						: null
			}),
			integrationCustomerId: profile.integrationCustomerId
		};
	}

	async saveFaq(
		faqRows: readonly ProtectedAccountProductFaqEditorRow[],
		workspaceId: string | null
	): Promise<{ ok: true } | { ok: false; error: string }> {
		const profile = this.editingProfileVm;
		if (!profile) {
			return { ok: false, error: 'Profile not loaded yet.' };
		}
		this.saving = true;
		try {
			const result = await this.autoLaunchProductsPresenter.saveProfile(
				this.profileToSavePayload(profile, faqRows)
			);
			if (result.ok) {
				const overview = this.launchShowcaseOwnerPresenter.overview;
				if (workspaceId && overview?.entry.slug) {
					void this.launchShowcaseOwnerPresenter.loadOverview(
						workspaceId,
						overview.entry.slug
					);
				}
				return { ok: true };
			}
			return { ok: false, error: result.error };
		} finally {
			this.saving = false;
		}
	}
}