<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
	import type {
		AutoLaunchProductProfileDto,
		BusinessProfileDataFormValues
	} from '$lib/auto-launch/auto-launch.types';
	import type { DeleteBusinessProfileModalData, DeleteBusinessProfileModalResult } from '$lib/auto-launch/deleteBusinessProfileModal.types';
	import type { IntegrationCatalogItemProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseWorkspaceEntryViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { icons } from '$data/icons';
	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';
	import { autoLaunchProductsPresenter, getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { formatBusinessProfileCompactLabel } from '$lib/auto-launch/utils/formatBusinessProfileCompactLabel';
	import { suggestBusinessProfileSlug } from '$lib/auto-launch/utils/suggestBusinessProfileSlug';
	import { integrationsRepository } from '$lib/integrations';
	import { integrationOAuthCallbackPath } from '$lib/integrations/utils/oauthCallbackPath';
	import {
		launchShowcaseOwnerPresenter,
		launchShowcaseRepository,
		launchShowcaseSubmitPresenter
	} from '$lib/launch-showcase/index';
	import {
		rankSubmitCommunityChartRows,
		takeTopSubmitCommunityRows,
		type SubmitCommunityChartSort
	} from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';
	import {
		LAUNCH_SHOWCASE_SUBMIT_BLOCKED_BY_GATE_MESSAGE,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_NOTE_TOAST,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_TOAST,
		LAUNCH_SHOWCASE_SUBMIT_FOR_REVIEW_GATE_TOOLTIP
	} from '$lib/launch-showcase/constants/launchShowcaseSubmitCommunityGateCopy';
	import { launchShowcaseSubmittedToastMessage } from '$lib/launch-showcase/utils/format/launchShowcaseReviewWaitLabel';
	import {
		parseSocialPostUrl,
		providerIdentifierToShowcasePlatform,
		showcasePlatformLabel
	} from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import { billingPresenter, type LaunchShowcaseCheckoutProduct } from '$lib/billing/index';
	import {
		accountLaunchesHref,
		FREE_LAUNCH_LIMIT_ERROR_CODE,
		LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE,
		LAUNCH_CHECKOUT_REQUIRED_ERROR_CODE,
		isFreeLaunchSkuSelectable
	} from '$lib/launch-showcase/utils/submit/freeLaunchSkuGating';
	import { workspaceEntryForLaunchCheckoutCta } from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';
	import {
		SUBMIT_WIZARD_BROWSER_PROGRESS_HINT,
		SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL,
		SUBMIT_WIZARD_SAVE_DRAFT_CHECKPOINT_TOAST,
		SUBMIT_WIZARD_WORKSPACE_DRAFT_HINT,
		submitLaunchPrimaryActionLabel,
		submitLaunchStep4ListingActionHint
	} from '$lib/launch-showcase/utils/submit/submitLaunchWizardCopy';
	import {
		clearSubmitWizardDraftCheckpoint,
		readSubmitWizardDraftCheckpoint,
		writeSubmitWizardDraftCheckpoint,
		type SubmitWizardDraftCheckpoint
	} from '$lib/launch-showcase/utils/submit/submitWizardDraftStorage';
	import { isMainProfileEligibleForNewLaunch } from '$lib/launch-showcase/utils/submit/isMainProfileEligibleForNewLaunch';
	import { isLaunchListingResumable } from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
	import {
		clearSubmitWizardOAuthResume,
		peekSubmitWizardOAuthResume,
		persistSubmitWizardOAuthResume
	} from '$lib/launch-showcase/utils/submit/submitWizardOAuthStorage';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import BusinessProfilePickerModal from '$lib/ui/components/auto-launch/BusinessProfilePickerModal.svelte';
	import LaunchShowcaseSubmitCommunityBrowseModal from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityBrowseModal.svelte';
	import LaunchShowcaseSubmitCommunityStep from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityStep.svelte';
	import OnboardingChannelStep from '$lib/ui/components/onboarding/OnboardingChannelStep.svelte';
	import ProductProfileComposer from '$lib/ui/components/auto-launch/ProductProfileComposer.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import CircularProgressBar from '$lib/ui/circular-progress-bar/CircularProgressBar.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	type ProfileSourceMode = 'existing' | 'new' | null;

	const STEP_LABELS = ['Post URL', 'Connect channel', 'Helpful note', 'Business profile'] as const;
	const TOTAL_STEPS = STEP_LABELS.length;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const composerSubmitting = $derived(autoLaunchProductsPresenter.composerSubmitting);
	const editingProfile = $derived(autoLaunchProductsPresenter.editingProfileVm);
	const submitGate = $derived(launchShowcaseSubmitPresenter.submitGate);
	const listingSlug = $derived(launchShowcaseSubmitPresenter.listingSlug);
	const launchSku = $derived(launchShowcaseSubmitPresenter.launchSku);
	const saving = $derived(launchShowcaseSubmitPresenter.submitting);
	const mainProfiles = $derived(
		autoLaunchProductsPresenter.profilesVm.filter((profile) => profile.profileKind === 'main')
	);

	let step = $state(1);
	let postUrlInput = $state('');
	let parsedPost = $state<ReturnType<typeof parseSocialPostUrl>>(null);

	let channelCatalogLoading = $state(false);
	let socialProviders = $state<IntegrationCatalogItemProgrammerModel[]>([]);
	let connectedChannels = $state<ConnectedIntegrationProgrammerModel[]>([]);
	let selectedIntegrationId = $state('');

	let profilesLoading = $state(true);
	let workspaceEntries = $state<LaunchShowcaseWorkspaceEntryViewModel[]>([]);
	let profileSourceMode = $state<ProfileSourceMode>(null);
	let selectedProfileId = $state('');
	let listingBlocked = $state<{ slug: string; status: LaunchShowcaseWorkspaceEntryViewModel['status'] } | null>(
		null
	);
	let bootstrapOrgId = $state<string | null>(null);
	/** Ensures entry resume from `?entryId=` / `?slug=` runs once per first workspace bootstrap. */
	let resumeEntryQueryHandled = $state(false);
	/** Ensures OAuth return runs once after {@link workspaceId} is bound (not in onMount). */
	let oauthReturnResumeScheduled = $state(false);

	let composerRef: ProductProfileComposer | undefined = $state();
	let composerOpen = $state(false);
	let profilePickerOpen = $state(false);
	let queueOnNextSave = $state(false);
	let slugCheckStatus = $state<'idle' | 'checking' | 'available' | 'taken'>('idle');
	let submitFlowModalOpen = $state(false);
	let submitFlowLoading = $state(false);
	let submitFlowError = $state<string | null>(null);
	let submitProgressValue = $state(40);
	let submitProgressTimer: ReturnType<typeof setInterval> | null = null;
	let communityChartLoading = $state(false);
	let communitySort = $state<SubmitCommunityChartSort>('top');
	let communityTopRows = $state<LaunchShowcaseChartRowViewModel[]>([]);
	let communityBrowseOpen = $state(false);
	let communityBrowseLoading = $state(false);
	let communityBrowseRows = $state<LaunchShowcaseChartRowViewModel[]>([]);
	let communityBrowseTotal = $state(0);
	let communityBrowseSort = $state<SubmitCommunityChartSort>('top');

	const communityOwnEntryIds = $derived(new Set(workspaceEntries.map((entry) => entry.id)));

	function submitCommunityChartRankOptions():
		| { preferRowsWithNotes: boolean }
		| undefined {
		const gate = launchShowcaseSubmitPresenter.submitGate;
		if (gate && !gate.waived && gate.noteSatisfied && !gate.ratingSatisfied) {
			return { preferRowsWithNotes: true };
		}
		return undefined;
	}

	const accountProductsHref = $derived(route(`${getRootPathAccount()}/${getRootPathProducts()}`));
	const workspaceLaunchSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const launchesManageHref = $derived(url(accountLaunchesHref()));
	const billingLaunchHrefForEntry = (entryId: string) =>
		url(accountLaunchesHref({ entryId }));

	function startSubmitProgressAnimation(): void {
		stopSubmitProgressAnimation();
		submitProgressValue = 36;
		submitProgressTimer = setInterval(() => {
			submitProgressValue = Math.min(92, submitProgressValue + 5);
		}, 450);
	}

	function stopSubmitProgressAnimation(): void {
		if (submitProgressTimer) {
			clearInterval(submitProgressTimer);
			submitProgressTimer = null;
		}
	}

	function openSubmitFlowModal(): void {
		submitFlowError = null;
		submitFlowLoading = true;
		submitFlowModalOpen = true;
		startSubmitProgressAnimation();
	}

	function closeSubmitFlowModal(): void {
		stopSubmitProgressAnimation();
		submitFlowModalOpen = false;
		submitFlowLoading = false;
		submitFlowError = null;
	}

	function showSubmitFlowError(message: string): void {
		stopSubmitProgressAnimation();
		submitFlowLoading = false;
		submitFlowError = message;
		submitFlowModalOpen = true;
	}

	onDestroy(() => {
		stopSubmitProgressAnimation();
	});

	const expectedPlatform = $derived(parsedPost?.platform ?? null);

	const filteredCatalogProviders = $derived.by(() => {
		const platform = expectedPlatform;
		if (!platform) return [];
		return socialProviders.filter((p) => providerIdentifierToShowcasePlatform(p.identifier) === platform);
	});

	const matchingConnectedChannels = $derived.by(() => {
		const platform = expectedPlatform;
		if (!platform) return [];
		return connectedChannels.filter(
			(row) => providerIdentifierToShowcasePlatform(row.identifier) === platform
		);
	});

	const selectedIntegration = $derived(
		matchingConnectedChannels.find((row) => row.id === selectedIntegrationId) ?? null
	);

	const selectedProfile = $derived(
		mainProfiles.find((row) => row.id === selectedProfileId) ?? null
	);

	const selectedProfileCompactLabel = $derived(
		selectedProfile
			? formatBusinessProfileCompactLabel(selectedProfile.name, selectedProfile.tagline)
			: 'Select profile'
	);

	/** Saved business profile selected for this listing (create flow sets this after Save profile). */
	const profileReady = $derived(Boolean(selectedProfileId) && !listingBlocked);

	const canSaveOrSubmitListing = $derived(
		profileReady || (composerOpen && profileSourceMode === 'new' && !selectedProfileId)
	);

	const formDisabled = $derived(
		Boolean(listingBlocked) || composerSubmitting || saving || submitFlowLoading
	);

	const listingEntryForCheckoutCta = $derived(
		workspaceEntryForLaunchCheckoutCta({
			listingSlug,
			lastSavedEntry: launchShowcaseSubmitPresenter.lastSavedEntry,
			profileEntry: selectedProfileId ? entryForProfile(selectedProfileId) : undefined,
			workspaceEntries
		})
	);

	const submitPrimaryActionLabel = $derived(
		submitLaunchPrimaryActionLabel(launchSku, listingEntryForCheckoutCta, workspaceLaunchSettings)
	);

	const submitStep4ListingActionHint = $derived(
		submitLaunchStep4ListingActionHint(launchSku, listingEntryForCheckoutCta, workspaceLaunchSettings)
	);

	const submitForReviewDisabled = $derived(
		formDisabled ||
			submitFlowLoading ||
			!canSaveOrSubmitListing ||
			(submitGate != null && !submitGate.canQueue && !submitGate.waived)
	);

	const saveDraftDisabled = $derived(
		formDisabled || Boolean(listingBlocked) || (step === TOTAL_STEPS && !canSaveOrSubmitListing)
	);

	const saveDraftDisabledTitle = $derived(
		step === TOTAL_STEPS && !canSaveOrSubmitListing
			? 'Create or select a business profile and save it in the editor first.'
			: listingBlocked
				? 'This profile already has a live or in-review listing.'
				: undefined
	);

	const listingManageHref = $derived(
		listingBlocked
			? route(`${getRootPathAccount()}/products/${listingBlocked.slug}`)
			: route(`${getRootPathAccount()}/products`)
	);

	const listingAddPostHref = $derived(
		listingBlocked?.status === 'approved'
			? route(`${getRootPathAccount()}/products/${listingBlocked.slug}/add-post`)
			: null
	);

	const submitNewReturnTo = $derived(route('submit/new'));

	function entryForProfile(profileId: string): LaunchShowcaseWorkspaceEntryViewModel | undefined {
		return workspaceEntries.find((entry) => entry.productProfileId === profileId);
	}

	const freeLaunchEntryContext = $derived(
		launchShowcaseSubmitPresenter.lastSavedEntry ??
			(selectedProfileId ? entryForProfile(selectedProfileId) : undefined)
	);
	const freeLaunchSkuSelectable = $derived(
		isFreeLaunchSkuSelectable(workspaceLaunchSettings, freeLaunchEntryContext ?? null)
	);

	const eligibleMainProfiles = $derived(
		mainProfiles.filter((profile) =>
			isMainProfileEligibleForNewLaunch(entryForProfile(profile.id))
		)
	);

	const ineligibleMainProfiles = $derived(
		mainProfiles
			.map((profile) => ({ profile, entry: entryForProfile(profile.id) }))
			.filter(
				(row): row is {
					profile: (typeof mainProfiles)[number];
					entry: LaunchShowcaseWorkspaceEntryViewModel;
				} => Boolean(row.entry) && !isMainProfileEligibleForNewLaunch(row.entry)
			)
	);

	const deemphasizeCreateNewProfile = $derived(eligibleMainProfiles.length > 0);

	function addPostHrefForEntrySlug(slug: string): string {
		return route(`${getRootPathAccount()}/products/${slug}/add-post`);
	}

	function manageListingHrefForSlug(slug: string): string {
		return route(`${getRootPathAccount()}/products/${slug}`);
	}

	async function loadCommunityStep(): Promise<void> {
		communityChartLoading = true;
		try {
			const chart = await launchShowcaseRepository.getChart({
				windowDays: 7,
				tab: communitySort,
				limit: 50,
				offset: 0,
				fetch: { forwardSessionCredentials: true }
			});
			const ranked = rankSubmitCommunityChartRows(
				chart.rows,
				communityOwnEntryIds,
				communitySort,
				submitCommunityChartRankOptions()
			);
			communityTopRows = takeTopSubmitCommunityRows(ranked, 5);
			if (workspaceId) {
				await launchShowcaseSubmitPresenter.refreshSubmitGate(
					workspaceId,
					launchShowcaseSubmitPresenter.lastSavedEntry?.id
				);
			}
		} finally {
			communityChartLoading = false;
		}
	}

	function onCommunitySortChange(sort: SubmitCommunityChartSort): void {
		communitySort = sort;
		communityBrowseSort = sort;
		void loadCommunityStep();
	}

	function onCommunityBrowseSortChange(sort: SubmitCommunityChartSort): void {
		communityBrowseSort = sort;
	}

	async function loadCommunityBrowse(params: {
		page: number;
		itemsPerPage: number;
		search: string;
		sort: SubmitCommunityChartSort;
	}): Promise<void> {
		communityBrowseLoading = true;
		try {
			const offset = (params.page - 1) * params.itemsPerPage;
			const chart = await launchShowcaseRepository.getChart({
				windowDays: 7,
				tab: params.sort,
				search: params.search || undefined,
				limit: params.itemsPerPage,
				offset,
				fetch: { forwardSessionCredentials: true }
			});
			communityBrowseRows = rankSubmitCommunityChartRows(
				chart.rows,
				communityOwnEntryIds,
				params.sort,
				submitCommunityChartRankOptions()
			);
			communityBrowseTotal = chart.totalCount;
		} finally {
			communityBrowseLoading = false;
		}
	}

	function openCommunityBrowse(): void {
		communityBrowseSort = communitySort;
		communityBrowseOpen = true;
	}

	async function refreshCommunitySubmitGate(): Promise<void> {
		if (!workspaceId) return;
		await launchShowcaseSubmitPresenter.refreshSubmitGate(
			workspaceId,
			launchShowcaseSubmitPresenter.lastSavedEntry?.id
		);
	}

	async function validateCommunityStep(): Promise<boolean> {
		await refreshCommunitySubmitGate();
		const gate = launchShowcaseSubmitPresenter.submitGate;
		if (gate?.waived || gate?.canQueue) return true;
		toast.error(
			gate && !gate.canQueue
				? LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_NOTE_TOAST
				: LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_TOAST
		);
		return false;
	}

	function initializeStep4ProfileSelection(): void {
		if (profileSourceMode) return;
		if (eligibleMainProfiles.length === 0) return;
		const profileIdParam = page.url.searchParams.get('profileId');
		const preferredId =
			profileIdParam && eligibleMainProfiles.some((profile) => profile.id === profileIdParam)
				? profileIdParam
				: eligibleMainProfiles[0].id;
		applyExistingProfile(preferredId);
	}

	function syncPostUrlToPresenter(): void {
		const url = postUrlInput.trim();
		launchShowcaseSubmitPresenter.postUrlsText = url;
	}

	function integrationMatchesExpected(integration: ConnectedIntegrationProgrammerModel): boolean {
		const platform = expectedPlatform;
		if (!platform) return false;
		return providerIdentifierToShowcasePlatform(integration.identifier) === platform;
	}

	function applyIntegrationSelection(integrationId: string, options?: { silent?: boolean }): boolean {
		const row = connectedChannels.find((r) => r.id === integrationId);
		if (!row) {
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
			return false;
		}
		if (!integrationMatchesExpected(row)) {
			if (!options?.silent) {
				toast.error(
					`That channel is not a ${showcasePlatformLabel(expectedPlatform!)} account. Connect the matching platform for your post URL.`
				);
			}
			return false;
		}
		selectedIntegrationId = integrationId;
		launchShowcaseSubmitPresenter.integrationIds = [integrationId];
		return true;
	}

	async function loadChannelContext(): Promise<void> {
		const orgId = workspaceId;
		if (!orgId) {
			connectedChannels = [];
			socialProviders = [];
			return;
		}
		channelCatalogLoading = true;
		try {
			const [catalog, connected] = await Promise.all([
				integrationsRepository.getCatalog(),
				integrationsRepository.listConnectedIntegrations(orgId)
			]);
			socialProviders = catalog;
			connectedChannels = connected.filter((row) => !row.disabled && !row.inBetweenSteps);
		} catch {
			socialProviders = [];
			connectedChannels = [];
			toast.error('Could not load connected channels.');
		} finally {
			channelCatalogLoading = false;
		}
	}

	function autoSelectMatchingIntegration(options?: { toastOnMismatch?: boolean }): void {
		const matches = matchingConnectedChannels;
		if (matches.length === 1) {
			applyIntegrationSelection(matches[0].id, { silent: true });
			return;
		}
		if (selectedIntegrationId) {
			const stillValid = matches.some((row) => row.id === selectedIntegrationId);
			if (stillValid) {
				applyIntegrationSelection(selectedIntegrationId, { silent: true });
				return;
			}
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
		}
		if (options?.toastOnMismatch && matches.length === 0 && connectedChannels.length > 0) {
			toast.error(
				`No connected channel matches ${showcasePlatformLabel(expectedPlatform!)}. Connect the correct account or pick another post URL.`
			);
		}
	}

	async function loadWorkspaceContext(organizationId: string) {
		profilesLoading = true;
		try {
			await autoLaunchProductsPresenter.loadProfiles();
			workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(organizationId);
		} finally {
			profilesLoading = false;
		}
	}

	function firstShowcasePostUrlFromProduct(
		productVm: Awaited<ReturnType<typeof launchShowcaseRepository.getProductBySlug>>
	): string {
		if (!productVm?.postGroups?.length) return '';
		for (const group of productVm.postGroups) {
			for (const post of group.posts) {
				const url = post.postUrl?.trim();
				if (url) return url;
			}
		}
		return '';
	}

	async function tryResumeWorkspaceEntryFromQuery(
		organizationId: string,
		entryId: string | null,
		slug: string | null
	): Promise<boolean> {
		if (!entryId && !slug) return false;

		workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(organizationId);

		const entry =
			(entryId ? workspaceEntries.find((row) => row.id === entryId) : undefined) ??
			(slug ? workspaceEntries.find((row) => row.slug === slug) : undefined);

		if (!entry || !isLaunchListingResumable(entry.status)) {
			toast.error('Could not resume that listing. Open it from Account → Products.');
			return false;
		}

		launchShowcaseSubmitPresenter.applyWorkspaceEntry(entry);

		const profileInList = mainProfiles.find((row) => row.id === entry.productProfileId);
		if (profileInList) {
			applyExistingProfile(entry.productProfileId);
		} else {
			toast.error('Link or finish your business profile from step 4 to continue this launch.');
			step = TOTAL_STEPS;
			return true;
		}

		const productVm = await launchShowcaseRepository.getProductBySlug(entry.slug, {
			organizationId
		});
		const showcasePostUrl = firstShowcasePostUrlFromProduct(productVm);
		if (showcasePostUrl) {
			postUrlInput = showcasePostUrl;
			parsedPost = parseSocialPostUrl(showcasePostUrl);
			syncPostUrlToPresenter();
		}

		step = TOTAL_STEPS;
		await loadChannelContext();
		autoSelectMatchingIntegration({ silent: true });
		workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(organizationId);
		await launchShowcaseSubmitPresenter.refreshSubmitGate(organizationId, entry.id);
		return true;
	}

	function buildSubmitWizardDraftCheckpoint(): SubmitWizardDraftCheckpoint | null {
		if (!workspaceId) return null;
		return {
			organizationId: workspaceId,
			step,
			postUrlInput,
			selectedIntegrationId,
			...(listingSlug.trim() ? { listingSlug: listingSlug.trim() } : {}),
			launchSku,
			...(selectedProfileId ? { selectedProfileId } : {}),
			profileSourceMode,
			savedAt: new Date().toISOString()
		};
	}

	/** Session checkpoint only — no workspace API save (steps 1–3 auto-save on Next). */
	function persistSubmitWizardDraftCheckpointSilent(): void {
		if (listingBlocked) return;
		const checkpoint = buildSubmitWizardDraftCheckpoint();
		if (!checkpoint) return;
		if (checkpoint.step < 2 && !checkpoint.postUrlInput.trim()) return;
		writeSubmitWizardDraftCheckpoint(checkpoint);
	}

	function restoreSubmitWizardDraftCheckpoint(organizationId: string): void {
		if (launchShowcaseSubmitPresenter.lastSavedEntry) return;
		const checkpoint = readSubmitWizardDraftCheckpoint(organizationId);
		if (!checkpoint) return;

		postUrlInput = checkpoint.postUrlInput;
		parsedPost = parseSocialPostUrl(checkpoint.postUrlInput);
		if (checkpoint.listingSlug) {
			launchShowcaseSubmitPresenter.listingSlug = checkpoint.listingSlug;
		}
		if (checkpoint.launchSku) {
			launchShowcaseSubmitPresenter.launchSku = checkpoint.launchSku;
		}
		step = checkpoint.step;
		syncPostUrlToPresenter();

		if (checkpoint.selectedProfileId) {
			applyExistingProfile(checkpoint.selectedProfileId);
		} else if (checkpoint.profileSourceMode === 'new') {
			profileSourceMode = 'new';
		}

		if (checkpoint.selectedIntegrationId) {
			selectedIntegrationId = checkpoint.selectedIntegrationId;
			launchShowcaseSubmitPresenter.integrationIds = [checkpoint.selectedIntegrationId];
		}
	}

	function applyExistingProfile(profileId: string) {
		profileSourceMode = 'existing';
		selectedProfileId = profileId;
		listingBlocked = null;

		const profile = mainProfiles.find((row) => row.id === profileId);
		if (!profile) return;

		autoLaunchProductsPresenter.selectProfileForEditing(profileId);
		const entry = entryForProfile(profileId);
		if (entry) {
			if (!isMainProfileEligibleForNewLaunch(entry)) {
				listingBlocked = { slug: entry.slug, status: entry.status };
				launchShowcaseSubmitPresenter.applyWorkspaceEntry(entry);
				return;
			}
			launchShowcaseSubmitPresenter.applyWorkspaceEntry(entry);
		} else {
			launchShowcaseSubmitPresenter.resetListingDraftFields();
			launchShowcaseSubmitPresenter.listingSlug = suggestBusinessProfileSlug(profile.name);
		}
		syncPostUrlToPresenter();
		launchShowcaseSubmitPresenter.launchSku = launchShowcaseSubmitPresenter.launchSku;
	}

	function openCreateProfile() {
		profileSourceMode = 'new';
		selectedProfileId = '';
		listingBlocked = null;
		autoLaunchProductsPresenter.openCreateComposer();
		launchShowcaseSubmitPresenter.resetListingDraftFields();
		syncPostUrlToPresenter();
		composerOpen = true;
	}

	function openEditSelectedProfile() {
		if (!selectedProfileId) return;
		autoLaunchProductsPresenter.selectProfileForEditing(selectedProfileId);
		composerOpen = true;
	}

	function promptSaveBusinessProfileFirst() {
		toast.error('Save your business profile in the editor first (product name is required).');
		if (selectedProfileId) {
			openEditSelectedProfile();
			return;
		}
		if (profileSourceMode === 'new' || profileSourceMode === null) {
			if (profileSourceMode !== 'new') {
				profileSourceMode = 'new';
			}
			autoLaunchProductsPresenter.openCreateComposer();
			composerOpen = true;
		}
	}

	function validateStep1(): boolean {
		const url = postUrlInput.trim();
		if (!url) {
			toast.error('Paste a post URL from X, YouTube, Facebook, Instagram, Threads, or TikTok.');
			return false;
		}
		const parsed = parseSocialPostUrl(url);
		if (!parsed) {
			toast.error('That URL is not a supported post link. Use a direct post URL (not stories or profile pages).');
			return false;
		}
		parsedPost = parsed;
		syncPostUrlToPresenter();
		return true;
	}

	function validateStep2(): boolean {
		if (!expectedPlatform) return false;
		if (!selectedIntegrationId || !selectedIntegration) {
			toast.error(`Connect or select a ${showcasePlatformLabel(expectedPlatform)} channel that owns this post.`);
			return false;
		}
		if (!integrationMatchesExpected(selectedIntegration)) {
			toast.error(
				`Wrong account type. This post needs a ${showcasePlatformLabel(expectedPlatform)} connection, not ${showcasePlatformLabel(providerIdentifierToShowcasePlatform(selectedIntegration.identifier) ?? expectedPlatform)}.`
			);
			return false;
		}
		return true;
	}

	async function ensureListingSlugAvailable(): Promise<boolean> {
		const slug = listingSlug.trim();
		if (!slug) {
			slugCheckStatus = 'idle';
			toast.error('Choose a listing slug for your product page.');
			return false;
		}
		slugCheckStatus = 'checking';
		const available = await launchShowcaseSubmitPresenter.checkSlugAvailability(
			slug,
			launchShowcaseSubmitPresenter.lastSavedEntry?.id
		);
		slugCheckStatus = available ? 'available' : 'taken';
		if (!available) {
			toast.error('That listing slug is already taken.');
			return false;
		}
		return true;
	}

	function validateProfileComposerSave(): boolean {
		if (!selectedProfileId && profileSourceMode !== 'new') {
			toast.error('Create a new business profile or select an existing one.');
			return false;
		}
		if (listingBlocked) {
			toast.error('This listing is already live. Manage it from Account → Products.');
			return false;
		}
		return true;
	}

	async function validateStep4ForListing(): Promise<boolean> {
		if (!validateProfileComposerSave()) return false;
		return ensureListingSlugAvailable();
	}

	async function persistBusinessProfileOnly(
		values: AutoLaunchProfileSavePayload
	): Promise<boolean> {
		if (!workspaceId) {
			toast.error('Select a workspace first.');
			return false;
		}
		if (!validateProfileComposerSave()) return false;

		const uploadFn = async (profileId: string) => {
			await tick();
			return (await composerRef?.uploadMediaForProfile(profileId)) ?? {};
		};

		if (profileSourceMode === 'existing' && selectedProfileId) {
			autoLaunchProductsPresenter.selectProfileForEditing(selectedProfileId);
			const result = await autoLaunchProductsPresenter.saveProfile(values, uploadFn);
			if (!result.ok) {
				toast.error(result.error);
				return false;
			}
			await autoLaunchProductsPresenter.loadProfiles();
		} else {
			const profileId = await resolveSaveProfile(values, uploadFn);
			if (!profileId) return false;
		}

		toast.success('Business profile saved.');
		return true;
	}

	async function goNext() {
		if (step === 1) {
			if (!workspaceId) {
				toast.error('Select a workspace first.');
				return;
			}
			if (!validateStep1()) return;
			step = 2;
			await loadChannelContext();
			autoSelectMatchingIntegration();
			persistSubmitWizardDraftCheckpointSilent();
			return;
		}
		if (step === 2) {
			if (!validateStep2()) return;
			step = 3;
			await loadCommunityStep();
			persistSubmitWizardDraftCheckpointSilent();
			return;
		}
		if (step === 3) {
			if (!(await validateCommunityStep())) return;
			step = 4;
			initializeStep4ProfileSelection();
			if (workspaceId) {
				workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(workspaceId);
			}
			persistSubmitWizardDraftCheckpointSilent();
			return;
		}
	}

	function goBack() {
		step = Math.max(1, step - 1);
	}

	function goToStep(target: number) {
		if (target < 1 || target > TOTAL_STEPS || target > step) return;
		step = target;
	}

	function savePayloadFromProfile(profile: AutoLaunchProductProfileDto): AutoLaunchProfileSavePayload {
		return {
			name: profile.name,
			tagline: profile.tagline,
			description: profile.description,
			websiteUrl: profile.websiteUrl,
			logoUrl: profile.logoUrl,
			profileData: profile.profileData as BusinessProfileDataFormValues,
			integrationCustomerId: profile.integrationCustomerId
		};
	}

	function onStepKeydown(target: number, event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			goToStep(target);
		}
	}

	function onPickProvider(identifier: string) {
		if (!workspaceId || !expectedPlatform) {
			toast.error('Select a workspace before connecting a channel.');
			return;
		}
		const providerPlatform = providerIdentifierToShowcasePlatform(identifier);
		if (providerPlatform !== expectedPlatform) {
			toast.error(
				`Connect ${showcasePlatformLabel(expectedPlatform)} for this post, not a different platform.`
			);
			return;
		}
		persistSubmitWizardOAuthResume({
			postUrl: postUrlInput.trim(),
			expectedPlatform
		});
		const connectPath = integrationOAuthCallbackPath(identifier);
		const qs = new URLSearchParams({
			organizationId: workspaceId,
			returnTo: submitNewReturnTo
		});
		void goto(absoluteUrl(`${connectPath}?${qs}`));
	}

	function stripChannelConnectedSearchParam(): void {
		if (typeof window === 'undefined') return;
		const channelConnected = page.url.searchParams.get('channelConnected');
		if (!channelConnected) return;
		const cleanParams = new URLSearchParams(page.url.searchParams);
		cleanParams.delete('channelConnected');
		const qs = cleanParams.toString();
		const newUrl = qs ? `${page.url.pathname}?${qs}` : page.url.pathname;
		window.history.replaceState(window.history.state, '', newUrl);
	}

	async function tryResumeAfterOAuth(): Promise<void> {
		const resume = peekSubmitWizardOAuthResume();
		const channelConnected = page.url.searchParams.get('channelConnected');

		if (!resume && !channelConnected) return;

		if (resume) {
			postUrlInput = resume.postUrl;
			parsedPost = parseSocialPostUrl(resume.postUrl);
			if (!parsedPost || parsedPost.platform !== resume.expectedPlatform) {
				toast.error('Could not restore your launch draft after connecting a channel.');
				return;
			}
			syncPostUrlToPresenter();
		} else if (!postUrlInput.trim()) {
			toast.error('Paste your post URL again, then confirm the connected channel.');
			step = 1;
			return;
		}

		step = 2;
		await loadChannelContext();
		autoSelectMatchingIntegration({ toastOnMismatch: true });
		clearSubmitWizardOAuthResume();

		if (channelConnected) {
			toast.success(`${socialProviderDisplayLabel(channelConnected)} connected.`);
			stripChannelConnectedSearchParam();
		}
	}

	$effect(() => {
		const orgId = workspaceId;
		const channelConnected = page.url.searchParams.get('channelConnected');
		const hasOAuthResume =
			typeof window !== 'undefined' && peekSubmitWizardOAuthResume() !== null;
		if (!orgId || oauthReturnResumeScheduled || (!channelConnected && !hasOAuthResume)) {
			return;
		}
		oauthReturnResumeScheduled = true;
		void tryResumeAfterOAuth();
	});

	onMount(() => {
		if (!workspaceId) {
			profilesLoading = false;
		}
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void launchShowcaseOwnerPresenter.loadWorkspaceSettings(orgId);
	});

	$effect(() => {
		if (freeLaunchSkuSelectable || launchSku !== 'free') return;
		launchShowcaseSubmitPresenter.launchSku = 'standard';
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void launchShowcaseSubmitPresenter.refreshSubmitGate(
			orgId,
			launchShowcaseSubmitPresenter.lastSavedEntry?.id
		);
	});

	$effect(() => {
		const slug = listingSlug.trim();
		if (!slug || listingBlocked) {
			slugCheckStatus = 'idle';
			return;
		}
		const timer = setTimeout(() => {
			slugCheckStatus = 'checking';
			void launchShowcaseSubmitPresenter
				.checkSlugAvailability(slug, launchShowcaseSubmitPresenter.lastSavedEntry?.id)
				.then((available) => {
					if (listingSlug.trim() !== slug) return;
					slugCheckStatus = available ? 'available' : 'taken';
				});
		}, 400);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		if (orgId === bootstrapOrgId) return;
		const previousBootstrap = bootstrapOrgId;
		void (async () => {
			await loadWorkspaceContext(orgId);
			bootstrapOrgId = orgId;
			if (previousBootstrap === null) {
				const channelConnected = page.url.searchParams.get('channelConnected');
				const hasOAuthResume =
					typeof window !== 'undefined' && peekSubmitWizardOAuthResume() !== null;
				if (channelConnected || hasOAuthResume) {
					if (step === 2) {
						await loadChannelContext();
						autoSelectMatchingIntegration({ toastOnMismatch: true });
					}
					return;
				}

				const resumeEntryId = page.url.searchParams.get('entryId')?.trim() || null;
				const resumeSlug = page.url.searchParams.get('slug')?.trim() || null;
				if ((resumeEntryId || resumeSlug) && !resumeEntryQueryHandled) {
					resumeEntryQueryHandled = true;
					const resumed = await tryResumeWorkspaceEntryFromQuery(
						orgId,
						resumeEntryId,
						resumeSlug
					);
					if (resumed) return;
				}

				launchShowcaseSubmitPresenter.resetListingDraftFields();
				restoreSubmitWizardDraftCheckpoint(orgId);
				if (step >= 2 && parsedPost) {
					await loadChannelContext();
					autoSelectMatchingIntegration({ silent: true });
				}
				return;
			}
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
			step = 1;
		})();
	});

	async function resolveSaveProfile(
		values: AutoLaunchProfileSavePayload,
		uploadMediaForProfile?: (profileId: string) => Promise<{ logoUrl?: string | null; galleryUrls?: string[] } | undefined>
	): Promise<string | null> {
		if (profileSourceMode === 'existing' && selectedProfileId) {
			return selectedProfileId;
		}
		const result = await autoLaunchProductsPresenter.saveProfile(values, uploadMediaForProfile);
		if (!result.ok) {
			toast.error(result.error);
			return null;
		}
		if (workspaceId) {
			workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(workspaceId);
		}
		if (profileSourceMode === 'new') {
			profileSourceMode = 'existing';
			selectedProfileId = result.profileId;
			autoLaunchProductsPresenter.selectProfileForEditing(result.profileId);
		}
		return result.profileId;
	}

	async function startPaidLaunchCheckout(
		entryId: string,
		product: LaunchShowcaseCheckoutProduct
	): Promise<boolean> {
		const result = await billingPresenter.checkoutLaunchShowcase({
			product,
			entryId
		});
		if (result.type === 'redirect') {
			return true;
		}
		toast.error('Checkout could not be started. Complete payment from Account billing.');
		void goto(absoluteUrl(billingLaunchHrefForEntry(entryId)));
		return false;
	}

	async function persistListing(values: AutoLaunchProfileSavePayload, queueAfterSave: boolean) {
		if (!validateStep2()) return;
		if (listingBlocked) {
			toast.error('This listing is already live. Manage it from Account → Products.');
			return;
		}
		if (!workspaceId) {
			toast.error('Select a workspace first.');
			return;
		}
		syncPostUrlToPresenter();
		launchShowcaseSubmitPresenter.integrationIds = selectedIntegrationId ? [selectedIntegrationId] : [];

		openSubmitFlowModal();
		const result = await launchShowcaseSubmitPresenter.saveDraftAndQueue({
			organizationId: workspaceId,
			workspaceSettings: workspaceLaunchSettings,
			profilePayload: values,
			queueAfterSave,
			onSaveProfile: resolveSaveProfile,
			uploadMediaForProfile:
				profileSourceMode === 'new' && !editingProfile
					? async (profileId) => {
							await tick();
							return (await composerRef?.uploadMediaForProfile(profileId)) ?? {};
						}
					: async () => undefined
		});

		if (!result.ok) {
			showSubmitFlowError(result.message);
			toast.error(result.message);
			if (
				result.errorCode === FREE_LAUNCH_LIMIT_ERROR_CODE ||
				result.errorCode === LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE ||
				result.errorCode === LAUNCH_CHECKOUT_REQUIRED_ERROR_CODE
			) {
				closeSubmitFlowModal();
				const entryId = result.entry?.id;
				void goto(
					absoluteUrl(
						entryId ? billingLaunchHrefForEntry(entryId) : launchesManageHref
					)
				);
			} else if (result.entry?.id) {
				closeSubmitFlowModal();
				toast.message('Draft saved. Complete checkout to submit for review.');
				void goto(absoluteUrl(billingLaunchHrefForEntry(result.entry.id)));
			}
			return;
		}

		closeSubmitFlowModal();
		clearSubmitWizardDraftCheckpoint();

		const productHref = route(
			`${getRootPathAccount()}/${getRootPathProducts()}/${result.entry.slug}`
		);

		if (workspaceId) {
			workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(workspaceId);
		}

		if (result.mode === 'checkout' && result.checkoutProduct) {
			toast.success('Draft saved.');
			toast.message('Complete checkout, then return here and submit for review.');
			await startPaidLaunchCheckout(result.entry.id, result.checkoutProduct);
			return;
		}

		if (result.mode === 'queued') {
			toast.success(launchShowcaseSubmittedToastMessage(launchSku));
			void goto(absoluteUrl(productHref));
			return;
		}

		if (result.submitBlockedByGate) {
			toast.success('Draft saved.');
			toast.message(LAUNCH_SHOWCASE_SUBMIT_BLOCKED_BY_GATE_MESSAGE);
			void goto(absoluteUrl(productHref));
			return;
		}

		toast.success('Draft saved.');
		void goto(absoluteUrl(productHref));
	}

	async function handleComposerSubmit(values: AutoLaunchProfileSavePayload) {
		const queue = queueOnNextSave;
		queueOnNextSave = false;
		try {
			if (queue) {
				if (!(await validateStep4ForListing())) return;
				composerOpen = false;
				await persistListing(values, true);
				return;
			}
			const saved = await persistBusinessProfileOnly(values);
			if (saved) composerOpen = false;
		} catch (error) {
			console.error(error);
			toast.error(error instanceof Error ? error.message : 'Could not save business profile.');
		}
	}

	async function requestSaveDraft() {
		if (!workspaceId) {
			toast.error('Select a workspace first.');
			return;
		}
		if (listingBlocked) {
			toast.error('This listing is already live. Manage it from Account → Products.');
			return;
		}
		if (!validateStep1()) return;
		if (step >= 2 && !validateStep2()) return;

		if (step === TOTAL_STEPS) {
			await requestSave(false);
			return;
		}

		const workspaceEntry =
			launchShowcaseSubmitPresenter.lastSavedEntry ??
			(selectedProfile ? entryForProfile(selectedProfile.id) : undefined);
		const profile =
			selectedProfile ??
			(workspaceEntry
				? (mainProfiles.find((row) => row.id === workspaceEntry.productProfileId) ?? null)
				: null);

		if (
			workspaceEntry &&
			profile &&
			isMainProfileEligibleForNewLaunch(workspaceEntry)
		) {
			if (!launchShowcaseSubmitPresenter.lastSavedEntry) {
				launchShowcaseSubmitPresenter.applyWorkspaceEntry(workspaceEntry);
			}
			await persistListing(savePayloadFromProfile(profile), false);
			return;
		}

		const checkpoint = buildSubmitWizardDraftCheckpoint();
		if (!checkpoint) return;
		writeSubmitWizardDraftCheckpoint(checkpoint);
		toast.success(SUBMIT_WIZARD_SAVE_DRAFT_CHECKPOINT_TOAST);
	}

	async function requestSave(queueAfterSave: boolean) {
		if (!validateStep2()) return;
		if (!(await ensureListingSlugAvailable())) return;
		if (composerOpen && !selectedProfileId) {
			queueOnNextSave = queueAfterSave;
			await tick();
			composerRef?.requestComposerSubmit();
			return;
		}
		if (!profileReady || !selectedProfile) {
			promptSaveBusinessProfileFirst();
			return;
		}
		await persistListing(savePayloadFromProfile(selectedProfile), queueAfterSave);
	}

	async function deleteBusinessProfileForModal(
		data: DeleteBusinessProfileModalData
	): Promise<DeleteBusinessProfileModalResult> {
		const result = await autoLaunchProductsPresenter.deleteProfile(data.profileId);
		if (!result.ok) {
			return { success: false, message: result.error };
		}
		if (workspaceId) {
			await loadWorkspaceContext(workspaceId);
			if (selectedProfileId === data.profileId) {
				profileSourceMode = null;
				selectedProfileId = '';
			}
		}
		return { success: true, message: 'Profile deleted.' };
	}
</script>

<div class="space-y-6">
	<div class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-5">
		<p class="text-sm text-base-content/70">
			Step {step} of {TOTAL_STEPS}
		</p>
		<ul class="steps steps-vertical mt-4 w-full sm:steps-horizontal" aria-label="Launch submission progress">
			{#each STEP_LABELS as label, index (label)}
				{@const stepNumber = index + 1}
				<li
					class={cn(
						'step group relative cursor-pointer',
						step >= stepNumber && 'step-primary',
						step < stepNumber && 'opacity-70'
					)}
					aria-current={step === stepNumber ? 'step' : undefined}
				>
					<button
						type="button"
						class="absolute inset-0 z-10 cursor-pointer border-0 bg-transparent p-0 focus-visible:rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-default"
						aria-label={`Go to step ${stepNumber}: ${label}`}
						disabled={stepNumber > step}
						onclick={() => goToStep(stepNumber)}
						onkeydown={(event) => onStepKeydown(stepNumber, event)}
					></button>
					<span class="pointer-events-none text-xs sm:text-sm">{label}</span>
				</li>
			{/each}
		</ul>
		{#if step < TOTAL_STEPS}
			<p class="mt-3 text-xs text-base-content/55">{SUBMIT_WIZARD_BROWSER_PROGRESS_HINT}</p>
		{:else if !launchShowcaseSubmitPresenter.lastSavedEntry}
			<p class="mt-3 text-xs text-base-content/55">{SUBMIT_WIZARD_WORKSPACE_DRAFT_HINT}</p>
		{/if}
	</div>

	{#if step === 1}
		<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
			<h2 class="text-lg font-semibold text-base-content">Post URL</h2>
			<p class="mt-1 text-sm text-base-content/70">
				Paste a direct link to the post you want on the chart. We detect the platform and ask you to connect
				the matching account next.
			</p>
			<label class="form-control mt-4 w-full">
				<span class="label-text font-medium">Post URL</span>
				<input
					class="input input-bordered w-full font-mono text-sm"
					placeholder="https://x.com/you/status/..."
					value={postUrlInput}
					oninput={(e) => {
						postUrlInput = e.currentTarget.value;
						parsedPost = null;
					}}
				/>
			</label>
			{#if parsedPost}
				<p class="mt-2 text-sm text-base-content/70">
					Detected platform:
					<span class="badge badge-sm badge-outline ml-1">{showcasePlatformLabel(parsedPost.platform)}</span>
				</p>
			{/if}
		</section>
	{:else if step === 2}
		<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
			<h2 class="text-lg font-semibold text-base-content">Connect channel</h2>
			<p class="mt-1 text-sm text-base-content/70">
				{#if expectedPlatform}
					Connect or choose the <strong>{showcasePlatformLabel(expectedPlatform)}</strong> account that published
					this post. Ownership is verified with your OAuth connection.
				{:else}
					Go back and enter a valid post URL.
				{/if}
			</p>

			{#if channelCatalogLoading}
				<p class="mt-4 flex items-center gap-2 text-sm text-base-content/70">
					<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
					Loading channels…
				</p>
			{:else if expectedPlatform}
				{#if matchingConnectedChannels.length > 0}
					<fieldset class="mt-4 space-y-2">
						<legend class="text-sm font-medium text-base-content">Connected accounts</legend>
						{#each matchingConnectedChannels as channel (channel.id)}
							<label
								class={cn(
									'flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors',
									selectedIntegrationId === channel.id
										? 'border-primary bg-primary/5'
										: 'border-base-300 hover:border-base-content/20'
								)}
							>
								<input
									type="radio"
									class="radio radio-primary radio-sm"
									name="submit-channel"
									checked={selectedIntegrationId === channel.id}
									onchange={() => applyIntegrationSelection(channel.id)}
								/>
								<IntegrationChannelPicture
									profilePictureUrl={channel.picture}
									integrationId={channel.id}
									alt=""
									class="size-9 rounded-full object-cover"
									fallbackIcon={socialProviderIcon(channel.identifier)}
								/>
								<span class="min-w-0 flex-1 truncate text-sm font-medium">{channel.display ?? channel.name}</span>
								<AbstractIcon
									name={socialProviderIcon(channel.identifier)}
									class="size-4 shrink-0 opacity-70"
									width="16"
									height="16"
								/>
							</label>
						{/each}
					</fieldset>
				{:else}
					<p class="mt-4 text-sm text-base-content/70">
						No {showcasePlatformLabel(expectedPlatform)} channel connected yet. Connect one below.
					</p>
				{/if}

				<div class="mt-6 border-t border-base-300 pt-4">
					{#if filteredCatalogProviders.length > 0}
						<OnboardingChannelStep
							providers={filteredCatalogProviders}
							directoryTiles={[]}
							loading={false}
							onPickProvider={onPickProvider}
							onPickDirectoryTile={() => {}}
						/>
					{:else}
						<p class="text-sm text-warning">
							This platform is not available for OAuth connect in your workspace right now.
						</p>
					{/if}
				</div>
			{/if}
		</section>
	{:else if step === 3}
		<LaunchShowcaseSubmitCommunityStep
			workspaceId={workspaceId}
			loading={communityChartLoading}
			chartRows={communityTopRows}
			sort={communitySort}
			onSortChange={onCommunitySortChange}
			onOpenBrowse={openCommunityBrowse}
			{submitGate}
			onRefreshGate={refreshCommunitySubmitGate}
		/>
	{:else if step === 4}
		<section class="space-y-4">
			<div class="grid gap-4 rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
				<div>
					<h2 class="text-lg font-semibold text-base-content">Product page & launch plan</h2>
					<p class="mt-1 text-sm text-base-content/70">
						{submitStep4ListingActionHint}
					</p>
				</div>
				<label class="form-control w-full">
					<span class="label-text font-medium">Listing slug</span>
					<input
						class="input input-bordered w-full"
						placeholder="acme-analytics"
						value={listingSlug}
						disabled={formDisabled}
						oninput={(e) => {
							launchShowcaseSubmitPresenter.listingSlug = e.currentTarget.value
								.toLowerCase()
								.replace(/[^a-z0-9-]/g, '');
						}}
					/>
					<span class="label-text-alt text-base-content/60">
						Public page: <code class="text-xs">/products/{listingSlug || 'your-slug'}</code>
					</span>
					{#if slugCheckStatus === 'checking'}
						<span class="label-text-alt text-base-content/50">Checking slug…</span>
					{:else if slugCheckStatus === 'taken'}
						<span class="label-text-alt text-error">This slug is already taken. Pick another.</span>
					{:else if slugCheckStatus === 'available' && listingSlug.trim()}
						<span class="label-text-alt text-success">
							This URL is available.
						</span>
					{/if}
				</label>
				<label class="form-control w-full">
					<span class="label-text font-medium">Selected launch plan</span>
					<select
						class="select select-bordered w-full"
						value={launchSku}
						disabled={formDisabled}
						onchange={(e) => {
							launchShowcaseSubmitPresenter.launchSku = e.currentTarget.value as typeof launchSku;
						}}
					>
						<option value="free" disabled={!freeLaunchSkuSelectable}>
							Free queue{freeLaunchSkuSelectable ? '' : ' (used in this workspace)'}
						</option>
						<option value="standard">Standard ($19)</option>
						<option value="premium">Premium ($59)</option>
					</select>
					{#if listingEntryForCheckoutCta}
						<span class="label-text-alt text-base-content/65">
							Listing tier on file:
							<span class="capitalize font-medium text-base-content">{listingEntryForCheckoutCta.launchSku}</span>
							{#if listingEntryForCheckoutCta.launchSku !== launchSku && (launchSku === 'standard' || launchSku === 'premium')}
								— checkout applies <span class="capitalize">{launchSku}</span> when you continue.
							{/if}
						</span>
					{/if}
					{#if !freeLaunchSkuSelectable}
						<span class="label-text-alt text-base-content/65">
							Your workspace already used its one free listing. Pick Standard or Premium, or
							<InternalLink href={launchesManageHref} class="link link-primary">
								manage launches
							</InternalLink>
							to buy credits.
						</span>
					{/if}
				</label>
			</div>

			<div class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
				<h2 class="text-lg font-semibold text-base-content">Link business profile</h2>
				<p class="mt-1 text-sm text-base-content/70">
					Each main business profile powers one public product page at
					<code class="text-xs">/products/{listingSlug.trim() || 'your-slug'}</code>. This wizard opens that
					page—not another post on an existing listing.
				</p>
				<p class="mt-2 text-sm text-base-content/65">
					Already listed? Open your product in
					<InternalLink href={accountProductsHref} class="text-primary">Account → Products</InternalLink>
					and use <span class="font-medium">List another post</span> to add more showcased posts on the same page.
				</p>

				{#if listingBlocked}
					<div class="mt-4 rounded-lg border border-info/40 bg-info/10 px-4 py-3 text-sm">
						<p class="font-medium">
							This profile is already on the chart as
							<code class="text-xs">/products/{listingBlocked.slug}</code>
							({listingBlocked.status}).
						</p>
						<p class="mt-1 text-base-content/75">
							{#if listingBlocked.status === 'approved'}
								Add another social post from your listing dashboard instead of creating a second product page.
							{:else if listingBlocked.status === 'queued'}
								This listing is waiting for review—finish or manage it from Account → Products.
							{:else}
								Manage this listing from Account → Products instead of starting a duplicate page here.
							{/if}
						</p>
						<div class="mt-3 flex flex-wrap gap-3">
							<InternalLink href={listingManageHref} class="text-primary font-medium">
								Manage {listingBlocked.slug}
							</InternalLink>
							{#if listingAddPostHref}
								<InternalLink href={listingAddPostHref} class="text-primary font-medium">
									List another post
								</InternalLink>
							{/if}
						</div>
					</div>
				{:else if profilesLoading}
					<p class="mt-4 flex items-center gap-2 text-sm text-base-content/70">
						<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
						Loading profiles…
					</p>
				{:else}
					<div class="mt-6 grid gap-4 md:grid-cols-2">
						<article
							class={cn(
								'rounded-2xl border p-5 shadow-sm transition-colors',
								deemphasizeCreateNewProfile && 'md:order-2',
								profileSourceMode === 'new'
									? 'border-primary bg-primary/5 ring-1 ring-primary/25'
									: 'border-base-300 bg-base-100',
								deemphasizeCreateNewProfile &&
									profileSourceMode !== 'new' &&
									'border-base-300/80 bg-base-200/20'
							)}
						>
							<div
								class={cn(
									'flex items-center gap-2',
									deemphasizeCreateNewProfile ? 'text-base-content/70' : 'text-primary'
								)}
							>
								<AbstractIcon name={icons.Plus.name} width="20" height="20" aria-hidden="true" />
								<h3 class="text-base font-semibold text-base-content">Another product brand</h3>
							</div>
							<p class="mt-2 text-sm text-base-content/70">
								{#if deemphasizeCreateNewProfile}
									Only when this launch is a separate company or product—not another social post on a page you
									already listed.
								{:else}
									Open the business profile editor with name, tagline, site, and discovery fields for this launch.
								{/if}
							</p>
							<Button
								type="button"
								variant={deemphasizeCreateNewProfile ? 'outline' : 'primary'}
								class="mt-4 w-full"
								onclick={openCreateProfile}
							>
								Create new profile
							</Button>
						</article>

						<article
							class={cn(
								'rounded-2xl border p-5 shadow-sm transition-colors',
								deemphasizeCreateNewProfile && 'md:order-1',
								profileSourceMode === 'existing'
									? 'border-primary bg-primary/5 ring-1 ring-primary/25'
									: 'border-base-300 bg-base-100',
								eligibleMainProfiles.length === 0 && mainProfiles.length > 0 && 'opacity-80'
							)}
						>
							<div class="flex items-center gap-2 text-primary">
								<AbstractIcon name={icons.Users.name} width="20" height="20" aria-hidden="true" />
								<h3 class="text-base font-semibold text-base-content">Use existing profile</h3>
							</div>
							<p class="mt-2 text-sm text-base-content/70">
								Pick a main profile that does not already have a live or in-review product listing.
							</p>
							{#if mainProfiles.length === 0}
								<p class="mt-3 text-sm text-base-content/60">No profiles yet — create one first.</p>
							{:else if eligibleMainProfiles.length === 0}
								<p class="mt-3 text-sm text-base-content/60">
									Every saved profile is already tied to a product listing. Add posts from Account → Products or
									create a profile for another brand.
								</p>
							{:else}
								<Button
									type="button"
									variant={deemphasizeCreateNewProfile ? 'primary' : 'outline'}
									class="mt-4 w-full"
									disabled={formDisabled}
									onclick={() => (profilePickerOpen = true)}
								>
									<span class="truncate">{selectedProfileCompactLabel}</span>
								</Button>
							{/if}
						</article>
					</div>

					{#if ineligibleMainProfiles.length > 0}
						<div class="mt-6 rounded-xl border border-base-300 bg-base-200/25 p-4">
							<h3 class="text-sm font-semibold text-base-content">Already listed on the chart</h3>
							<p class="mt-1 text-sm text-base-content/65">
								These profiles already have a product page. Manage them or add another post instead of selecting
								them here.
							</p>
							<ul class="mt-3 space-y-2">
								{#each ineligibleMainProfiles as { profile, entry } (profile.id)}
									<li
										class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm"
									>
										<span class="font-medium text-base-content">
											{formatBusinessProfileCompactLabel(profile.name, profile.tagline)}
										</span>
										<span class="text-base-content/60">
											Listed as <code class="text-xs">{entry.slug}</code>
											<span class="text-base-content/45">· {entry.status}</span>
										</span>
										<span class="flex flex-wrap gap-2">
											<InternalLink
												href={manageListingHrefForSlug(entry.slug)}
												class="text-primary text-xs font-medium"
											>
												Manage
											</InternalLink>
											{#if entry.status === 'approved'}
												<InternalLink
													href={addPostHrefForEntrySlug(entry.slug)}
													class="text-primary text-xs font-medium"
												>
													List another post
												</InternalLink>
											{/if}
										</span>
									</li>
								{/each}
							</ul>
						</div>
					{/if}

					<BusinessProfilePickerModal
						bind:open={profilePickerOpen}
						profiles={eligibleMainProfiles}
						selectedProfileId={selectedProfileId}
						title="Choose profile for this product page"
						description="Only profiles without a queued or live product listing appear here. Resume drafts from Account → Products if needed."
						emptyMessage="No eligible profiles. Manage existing listings below or create another product brand."
						onSelect={applyExistingProfile}
					/>

					{#if selectedProfile && !listingBlocked}
						<div
							class="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/35 bg-primary/5 p-4"
						>
							<div class="min-w-0">
								<p class="text-xs font-semibold uppercase tracking-wide text-primary/90">
									Saved profile for this launch
								</p>
								<p class="mt-1 truncate text-sm font-medium text-base-content">
									{selectedProfileCompactLabel}
								</p>
								<p class="mt-1 text-xs text-base-content/65">
									Edit to change copy, then save the listing or {submitPrimaryActionLabel.toLowerCase()}.
								</p>
							</div>
							<Button
								type="button"
								variant="outline"
								size="sm"
								class="shrink-0"
								disabled={formDisabled}
								onclick={openEditSelectedProfile}
							>
								Edit business profile
							</Button>
						</div>
					{:else if profileSourceMode === 'new' && !selectedProfileId}
						<p class="mt-6 text-sm text-base-content/65">
							Open <strong class="font-medium text-base-content">Create new profile</strong>, fill the form,
							and click <strong class="font-medium text-base-content">Save profile</strong> (slug not required).
							Then use <strong class="font-medium text-base-content">{SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL}</strong> or
							<strong class="font-medium text-base-content">{submitPrimaryActionLabel}</strong> below. Closing the
							editor without saving does not keep your answers.
						</p>
					{/if}
				{/if}
			</div>

			{#if selectedProfile && !listingBlocked}
				<p class="text-sm text-base-content/65">
					Listing draft uses your saved business profile. You can also manage profiles under
					<InternalLink href={route(`${getRootPathAccount()}?tab=auto-submit`)} class="text-primary">
						My Dashboard → Auto-submit
					</InternalLink>.
				</p>
			{/if}
		</section>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-2 border-t border-base-300 pt-4">
		<Button type="button" variant="ghost" disabled={step <= 1} onclick={goBack}>Back</Button>
		<div class="flex flex-wrap gap-2">
			<Button
				type="button"
				variant="outline"
				disabled={saveDraftDisabled}
				title={saveDraftDisabledTitle}
				onclick={() => void requestSaveDraft()}
			>
				{SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL}
			</Button>
			{#if step < TOTAL_STEPS}
				<Button type="button" variant="primary" onclick={() => void goNext()}>Next</Button>
			{:else}
				<Button
					type="button"
					variant="primary"
					disabled={submitForReviewDisabled}
					title={!canSaveOrSubmitListing
						? 'Create or select a business profile and save it in the editor first.'
						: submitForReviewDisabled && submitGate && !submitGate.canQueue && !submitGate.waived
							? LAUNCH_SHOWCASE_SUBMIT_FOR_REVIEW_GATE_TOOLTIP
							: undefined}
					onclick={() => void requestSave(true)}
				>
					{submitPrimaryActionLabel}
				</Button>
			{/if}
		</div>
	</div>
</div>

{#if submitFlowModalOpen}
	<div
		class="fixed inset-0 z-[100] flex items-center justify-center bg-base-content/45 p-4 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-labelledby="submit-flow-modal-title"
		aria-busy={submitFlowLoading}
	>
		<div class="w-full max-w-md rounded-xl border border-base-300 bg-base-100 px-8 py-10 text-center shadow-xl">
			{#if submitFlowLoading}
				<div class="flex justify-center">
					<CircularProgressBar value={submitProgressValue} size={108} strokeWidth={8} />
				</div>
				<h2 id="submit-flow-modal-title" class="mt-6 text-lg font-semibold text-base-content">
					{queueOnNextSave ? 'Submitting for review…' : 'Saving your listing…'}
				</h2>
				<p class="mt-2 text-sm text-base-content/70">
					Validating your profile, slug, and showcase post. This can take a moment.
				</p>
			{:else if submitFlowError}
				<h2 id="submit-flow-modal-title" class="text-lg font-semibold text-base-content">
					Could not save listing
				</h2>
				<p class="mt-3 text-sm text-base-content/80">{submitFlowError}</p>
				<Button type="button" variant="primary" class="mt-6" onclick={closeSubmitFlowModal}>
					Back to editor
				</Button>
			{/if}
		</div>
	</div>
{/if}

<LaunchShowcaseSubmitCommunityBrowseModal
	bind:open={communityBrowseOpen}
	sort={communityBrowseSort}
	onSortChange={onCommunityBrowseSortChange}
	rows={communityBrowseRows}
	totalItems={communityBrowseTotal}
	loading={communityBrowseLoading}
	workspaceId={workspaceId}
	{submitGate}
	onRefreshGate={refreshCommunitySubmitGate}
	onRequestLoad={loadCommunityBrowse}
/>

<ProductProfileComposer
	bind:this={composerRef}
	bind:open={composerOpen}
	variant="dialog"
	organizationId={workspaceId}
	initial={editingProfile}
	initialTab={null}
	submitting={composerSubmitting || saving}
	title="Business profile"
	onSubmit={(values) => void handleComposerSubmit(values)}
	onCancel={() => {
		composerOpen = false;
	}}
	{deleteBusinessProfileForModal}
/>