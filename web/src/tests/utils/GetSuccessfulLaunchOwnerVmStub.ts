import type {
	LaunchShowcaseOwnerOverviewViewModel,
	LaunchShowcaseWorkspaceEntryViewModel,
	LaunchShowcaseWorkspaceSettingsViewModel
} from '$lib/launch-showcase/LaunchShowcaseOwner.presenter.svelte';

export function GetSuccessfulLaunchWorkspaceEntryStub(
	overrides: Partial<LaunchShowcaseWorkspaceEntryViewModel> = {}
): LaunchShowcaseWorkspaceEntryViewModel {
	return {
		id: 'entry-openquok-chart-demo',
		slug: 'openquok-chart-demo',
		status: 'approved',
		launchSku: 'standard',
		targetLaunchSku: 'standard',
		productProfileId: 'profile-1',
		productName: 'OpenQuok Chart Demo',
		approvedAt: '2026-03-01T00:00:00.000Z',
		weeklyNewListingsUsed: 1,
		weeklyNewListingsLimit: 5,
		...overrides
	};
}

export function GetDraftLaunchWorkspaceEntryStub(
	overrides: Partial<LaunchShowcaseWorkspaceEntryViewModel> = {}
): LaunchShowcaseWorkspaceEntryViewModel {
	return GetSuccessfulLaunchWorkspaceEntryStub({
		id: 'entry-draft-acme',
		slug: 'acme-launch',
		status: 'draft',
		launchSku: 'free',
		targetLaunchSku: 'standard',
		approvedAt: null,
		...overrides
	});
}

export function GetSuccessfulLaunchOwnerOverviewStub(
	overrides: Partial<LaunchShowcaseOwnerOverviewViewModel> = {}
): LaunchShowcaseOwnerOverviewViewModel {
	const { entry: entryOverrides, ...rest } = overrides;
	return {
		entry: {
			id: 'entry-openquok-chart-demo',
			slug: 'openquok-chart-demo',
			status: 'approved',
			launchSku: 'standard',
			targetLaunchSku: 'standard',
			productProfileId: 'profile-1',
			productName: 'OpenQuok Chart Demo',
			approvedAt: '2026-03-01T00:00:00.000Z',
			websiteFollow: true,
			...entryOverrides
		},
		weeklyNewListingsUsed: 1,
		weeklyNewListingsLimit: 5,
		onChartPostGroups: 1,
		totalPostGroups: 1,
		changelog: null,
		...rest
	};
}

export function GetSuccessfulLaunchWorkspaceSettingsStub(
	overrides: Partial<LaunchShowcaseWorkspaceSettingsViewModel> = {}
): LaunchShowcaseWorkspaceSettingsViewModel {
	return {
		defaultImportProductProfileId: 'profile-1',
		creditBalance: 0,
		bundledLaunchSku: null,
		bundledLaunchGrantConsumed: false,
		primaryListingSlug: null,
		primaryLaunchSku: null,
		freeLaunchAvailable: true,
		freeLaunchListingSlug: null,
		weeklyNewListingsUsed: 1,
		weeklyNewListingsLimit: 5,
		onChartPostGroups: 1,
		websiteDofollow: false,
		nextQualifyingNoteBy: null,
		chartAutoListIncluded: false,
		schedulerTrialBlocksLaunch: false,
		...overrides
	};
}