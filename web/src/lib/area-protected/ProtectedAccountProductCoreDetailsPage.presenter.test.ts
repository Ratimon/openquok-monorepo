import type { AutoLaunchProductsPresenter } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
import type { LaunchShowcaseOwnerPresenter } from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';
import type { WorkspaceSettingsPresenter } from '$lib/settings/WorkspaceSettings.presenter.svelte';

import { describe, expect, it, vi } from 'vitest';

import { ProtectedAccountProductCoreDetailsPagePresenter } from '$lib/area-protected/ProtectedAccountProductCoreDetailsPage.presenter.svelte';

import { GetSuccessfulProductProfileForComposerStub } from '$tests/utils/GetSuccessfulProductProfileForComposerStub';

const approvedChartListingOverview: LaunchShowcaseOwnerPresenter['overview'] = {
	entry: {
		id: 'entry-1',
		slug: 'openquok-chart-demo',
		status: 'approved',
		productProfileId: 'profile-1',
		productName: 'OpenQuok Chart Demo',
		launchSku: 'standard',
		approvedAt: '2026-03-01T00:00:00.000Z',
		websiteFollow: true
	}
};

describe('ProtectedAccountProductCoreDetailsPagePresenter', () => {
	function makePresenter(overrides?: {
		workspaceId?: string | null;
		overview?: LaunchShowcaseOwnerPresenter['overview'];
	}) {
		const workspaceSettingsPresenter = {
			currentWorkspaceId: overrides?.workspaceId ?? 'org-1'
		} as WorkspaceSettingsPresenter;

		const launchShowcaseOwnerPresenter = {
			overview: overrides?.overview ?? approvedChartListingOverview,
			loadOverview: vi.fn()
		} as unknown as LaunchShowcaseOwnerPresenter;

		const autoLaunchProductsPresenter = {
			editingProfileVm: null,
			composerSubmitting: false,
			loadProfiles: vi.fn(),
			selectProfileForEditing: vi.fn(),
			saveProfile: vi.fn()
		} as unknown as AutoLaunchProductsPresenter;

		const pagePresenter = new ProtectedAccountProductCoreDetailsPagePresenter(
			autoLaunchProductsPresenter,
			launchShowcaseOwnerPresenter,
			workspaceSettingsPresenter
		);

		return { pagePresenter, autoLaunchProductsPresenter, launchShowcaseOwnerPresenter };
	}

	describe('when a founder opens Core details for an approved chart listing', () => {
		it('should expose listing context tied to the live product slug and workspace', () => {
			const { pagePresenter } = makePresenter();

			expect(pagePresenter.coreDetailsListingContextVm).toEqual({
				profileId: 'profile-1',
				publicListingSlug: 'openquok-chart-demo',
				listingEntryStatus: 'approved',
				listingEntryId: 'entry-1',
				workspaceId: 'org-1'
			});
		});
	});

	describe('when the core details tab mounts', () => {
		it('should load workspace profiles for the composer', () => {
			const { pagePresenter, autoLaunchProductsPresenter } = makePresenter();
			pagePresenter.syncProfilesLoad();
			expect(autoLaunchProductsPresenter.loadProfiles).toHaveBeenCalled();
		});

		it('should open the linked profile on the general tab when a profile id is known', () => {
			const { pagePresenter, autoLaunchProductsPresenter } = makePresenter();
			pagePresenter.syncEditingProfile('profile-1');
			expect(autoLaunchProductsPresenter.selectProfileForEditing).toHaveBeenCalledWith(
				'profile-1',
				'general'
			);
		});

		it('should not select a profile when the listing has no profile id yet', () => {
			const { pagePresenter, autoLaunchProductsPresenter } = makePresenter({
				overview: {
					entry: {
						...approvedChartListingOverview!.entry,
						productProfileId: null
					}
				}
			});
			pagePresenter.syncEditingProfile(null);
			expect(autoLaunchProductsPresenter.selectProfileForEditing).not.toHaveBeenCalled();
		});
	});

	describe('when the founder saves core details successfully', () => {
		it('should refresh owner overview for the public chart slug', async () => {
			const { pagePresenter, autoLaunchProductsPresenter, launchShowcaseOwnerPresenter } =
				makePresenter();
			const savedProfile = GetSuccessfulProductProfileForComposerStub({
				id: 'profile-1',
				name: 'OpenQuok Chart Demo',
				profileData: {
					...GetSuccessfulProductProfileForComposerStub().profileData,
					slug: 'openquok-chart-demo'
				}
			});
			(autoLaunchProductsPresenter.saveProfile as ReturnType<typeof vi.fn>).mockResolvedValue({
				ok: true,
				created: false,
				profileId: 'profile-1',
				shouldRefreshChannelGroups: true
			});

			const result = await pagePresenter.saveCoreDetails({
				name: savedProfile.name ?? 'OpenQuok Chart Demo',
				tagline: savedProfile.tagline ?? null,
				description: savedProfile.description ?? null,
				websiteUrl: savedProfile.websiteUrl ?? null,
				logoUrl: savedProfile.logoUrl ?? null,
				profileData: savedProfile.profileData ?? { slug: 'openquok-chart-demo' }
			});

			expect(result.ok).toBe(true);
			expect(launchShowcaseOwnerPresenter.loadOverview).toHaveBeenCalledWith(
				'org-1',
				'openquok-chart-demo'
			);
		});
	});
});