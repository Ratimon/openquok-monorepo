<script lang="ts">
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
	import type { DeleteBusinessProfileModalData, DeleteBusinessProfileModalResult } from '$lib/auto-launch/deleteBusinessProfileModal.types';
	import type { IntegrationCatalogItemProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseWorkspaceEntryViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { onDestroy, onMount, tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { icons } from '$data/icons';
	import { socialProviderDisplayLabel } from '$data/social-providers';
	import { autoLaunchProductsPresenter, getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { formatBusinessProfileCompactLabel } from '$lib/auto-launch/utils/formatBusinessProfileCompactLabel';
	import { suggestBusinessProfileSlug } from '$lib/auto-launch/utils/suggestBusinessProfileSlug';
	import { integrationsRepository } from '$lib/integrations';
	import { removeBrowserExtensionRefreshToken } from '$lib/integrations/browser-extension/extensionRefreshRegistration';
	import { userFacingChannelDeleteError } from '$lib/integrations/utils/userFacingChannelDeleteError';
	import { integrationOAuthCallbackPath } from '$lib/integrations/utils/oauthCallbackPath';
	import {
		launchShowcaseOwnerPresenter,
		launchShowcaseRepository,
		launchShowcaseSubmitPresenter
	} from '$lib/launch-showcase/index';
	import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
	import {
		rankSubmitCommunityChartRows,
		type SubmitCommunityChartSort
	} from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';
	import {
		LAUNCH_SHOWCASE_SUBMIT_BLOCKED_BY_GATE_MESSAGE,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_NOTE_TOAST,
		LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_STEP_VALIDATION_TOAST,
		LAUNCH_SHOWCASE_SUBMIT_FOR_REVIEW_GATE_TOOLTIP
	} from '$lib/launch-showcase/utils/submit/submitCommunitySharedMessages';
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
		isFreeLaunchSkuSelectable
	} from '$lib/launch-showcase/utils/submit/freeLaunchSkuGating';
	import {
		isPaidLaunchSku,
		resolveSubmitWizardListingEntry,
		submitLaunchUiState
	} from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';
	import {
		submitForReviewConfirmationCopy,
		submitForReviewConfirmationKind,
		type SubmitForReviewConfirmKind
	} from '$lib/launch-showcase/utils/submit/submitLaunchReviewConfirmation';
	import {
		applySubmitWizardCheckpointFields as applySubmitWizardCheckpointFieldsFromOps,
		buildSubmitWizardDraftCheckpoint,
		persistSubmitWizardCheckpointForWorkspaceEntry as persistSubmitWizardCheckpointForEntryFromOps,
		type SubmitWizardCheckpointApplyHandlers
	} from '$lib/launch-showcase/utils/submit/submitWizardCheckpointOps';
	import { runSubmitWizardAutoSelectIntegration } from '$lib/launch-showcase/utils/submit/submitWizardChannel';
	import {
		createLaunchShowcaseChannelContextFlight,
		runLaunchShowcaseChannelContextLoad
	} from '$lib/launch-showcase/utils/submit/loadLaunchShowcaseChannelContext';
	import { savePayloadFromBusinessProfile } from '$lib/launch-showcase/utils/submit/submitWizardProfilePayload';
	import {
		parseSubmitWizardPostUrl,
		validateSubmitWizardStep1,
		validateSubmitWizardStep2,
		validateSubmitWizardProfileComposerSave,
		integrationMatchesExpectedPlatform
	} from '$lib/launch-showcase/utils/submit/submitWizardValidation';
	import {
		SUBMIT_WIZARD_BROWSER_PROGRESS_HINT,
		SUBMIT_WIZARD_SAVE_DRAFT_CHECKPOINT_TOAST,
		SUBMIT_WIZARD_START_OVER_BUTTON_LABEL,
		SUBMIT_WIZARD_START_OVER_MODAL_DESCRIPTION,
		SUBMIT_WIZARD_START_OVER_MODAL_TITLE,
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
	import {
		firstShowcasePostUrlFromProduct,
		resolveDraftIntegrationIdForResume,
		resolveLeadPostUrlForResume
	} from '$lib/launch-showcase/utils/submit/submitWizardResumeHelpers';
	import {
		chartPostFromOwnedPostPreview,
		chartPostFromProductPost,
		chartPostFromWizardPostUrl,
		isSubmitWizardLeadPostCaptionUnresolved
	} from '$lib/launch-showcase/utils/submit/buildSubmitWizardOwnListingLeadPost';
	import type { SubmitCommunityOwnListingVm } from '$lib/launch-showcase/utils/submit/submitCommunityOwnListingVm';
	import {
		submitWizardLeadPostHasPreviewImageFields,
		submitWizardLeadPostMissingPreviewImageFields
	} from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';
	import { isSubmitWizardEntryResumable } from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
	import {
		clearSubmitWizardOAuthResume,
		peekSubmitWizardOAuthResume,
		persistSubmitWizardOAuthResume
	} from '$lib/launch-showcase/utils/submit/launchShowcaseOAuthResumeStorage';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import BusinessProfilePickerModal from '$lib/ui/components/auto-launch/BusinessProfilePickerModal.svelte';
	import LaunchShowcaseSubmitChannelStep from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitChannelStep.svelte';
	import LaunchShowcaseSubmitCommunityBrowseModal from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityBrowseModal.svelte';
	import LaunchShowcaseSubmitCommunityStep from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityStep.svelte';
	import LaunchShowcaseSubmitFlowModal from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitFlowModal.svelte';
	import LaunchShowcaseSubmitPostUrlStep from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitPostUrlStep.svelte';
	import LaunchShowcaseSubmitProfileStep from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitProfileStep.svelte';
	import LaunchShowcaseListingRejectionNotice from '$lib/ui/components/launch-showcase/LaunchShowcaseListingRejectionNotice.svelte';
	import LaunchShowcaseSubmitWizardFooter from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitWizardFooter.svelte';
	import ProductProfileComposer from '$lib/ui/components/auto-launch/ProductProfileComposer.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import Button from '$lib/ui/buttons/Button.svelte';
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	type ProfileSourceMode = 'existing' | 'new' | null;

	const STEP_LABELS = ['Post URL', 'Connect channel', 'Helpful note', 'Business profile'] as const;
	const TOTAL_STEPS = STEP_LABELS.length;
	const SUBMIT_WIZARD_POST_PREVIEW_TOAST_ID = 'submit-wizard-post-preview';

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
	let channelLoadError = $state<string | null>(null);
	let socialProviders = $state<IntegrationCatalogItemProgrammerModel[]>([]);
	let connectedChannels = $state<ConnectedIntegrationProgrammerModel[]>([]);
	let selectedIntegrationId = $state('');

	const channelContextFlight = createLaunchShowcaseChannelContextFlight();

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
	const COMMUNITY_CHART_DEFAULT_ITEMS_PER_PAGE = 9;

	let communityChartLoading = $state(false);
	let communitySort = $state<SubmitCommunityChartSort>('top');
	let communityChartRows = $state<LaunchShowcaseChartRowViewModel[]>([]);
	let communityChartTotal = $state(0);
	let communityChartPage = $state(1);
	let communityChartItemsPerPage = $state(COMMUNITY_CHART_DEFAULT_ITEMS_PER_PAGE);
	let communityOwnListingSaved = $state<SubmitCommunityOwnListingVm | null>(null);
	let communityOwnListingPreviewError = $state<string | null>(null);
	let communityOwnListingPreviewRefreshing = $state(false);
	let communityOwnListingPreviewImageResetKey = $state(0);
	let startOverConfirmOpen = $state(false);
	let communityBrowseOpen = $state(false);
	let communityBrowseLoading = $state(false);
	let communityBrowseRows = $state<LaunchShowcaseChartRowViewModel[]>([]);
	let communityBrowseTotal = $state(0);
	let communityBrowseSort = $state<SubmitCommunityChartSort>('top');
	let submitReviewConfirmOpen = $state(false);
	let submitReviewConfirmKind = $state<SubmitForReviewConfirmKind | null>(null);
	let pendingComposerQueuePayload = $state<AutoLaunchProfileSavePayload | null>(null);

	const communityOwnEntryIds = $derived(new Set(workspaceEntries.map((entry) => entry.id)));

	function resolveSubmitWizardBusinessName(): string {
		const fromEditing = editingProfile?.name?.trim();
		if (fromEditing) return fromEditing;
		const profile = mainProfiles.find((row) => row.id === selectedProfileId);
		if (profile?.name?.trim()) return profile.name.trim();
		const slug = listingSlug.trim();
		if (slug) return slug;
		return 'Your listing';
	}

	const communityOwnListingForStep = $derived.by((): SubmitCommunityOwnListingVm | null => {
		if (communityOwnListingSaved) {
			return communityOwnListingSaved;
		}
		return buildCommunityOwnListingSavedFromWizard();
	});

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

	const wizardListingEntry = $derived(
		resolveSubmitWizardListingEntry({
			listingSlug,
			lastSavedEntry: launchShowcaseSubmitPresenter.lastSavedEntry,
			profileEntry: selectedProfileId ? entryForProfile(selectedProfileId) : undefined,
			workspaceEntries
		})
	);

	const rejectedListingResubmitReason = $derived(
		wizardListingEntry?.status === 'rejected' ? wizardListingEntry.lastRejectionReason : null
	);

	const submitPrimaryActionLabel = $derived(
		submitLaunchPrimaryActionLabel(launchSku, wizardListingEntry, workspaceLaunchSettings)
	);

	const submitStep4ListingActionHint = $derived(
		submitLaunchStep4ListingActionHint(launchSku, wizardListingEntry, workspaceLaunchSettings)
	);

	const submitReviewConfirmModalCopy = $derived.by(() => {
		const kind = submitReviewConfirmKind;
		if (!kind) return null;
		return submitForReviewConfirmationCopy(kind, {
			desiredSku: launchSku,
			entitledSku: wizardListingEntry?.launchSku ?? 'free'
		});
	});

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

	const submitForReviewTitle = $derived(
		!canSaveOrSubmitListing
			? 'Create or select a business profile and save it in the editor first.'
			: submitForReviewDisabled && submitGate && !submitGate.canQueue && !submitGate.waived
				? LAUNCH_SHOWCASE_SUBMIT_FOR_REVIEW_GATE_TOOLTIP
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

	const freeLaunchSkuSelectable = $derived(
		isFreeLaunchSkuSelectable(
			workspaceLaunchSettings,
			wizardListingEntry ??
				launchShowcaseSubmitPresenter.lastSavedEntry ??
				(selectedProfileId ? entryForProfile(selectedProfileId) : null)
		)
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

	function resolveSubmitWizardLeadPostUrl(): string {
		return (
			postUrlInput.trim() ||
			launchShowcaseSubmitPresenter.postUrlsText.trim() ||
			launchShowcaseSubmitPresenter.lastSavedEntry?.draftLeadPostUrl?.trim() ||
			''
		);
	}

	function buildCommunityOwnListingSavedFromWizard(): SubmitCommunityOwnListingVm | null {
		const url = resolveSubmitWizardLeadPostUrl();
		if (!url) return null;
		const slug =
			listingSlug.trim() ||
			launchShowcaseSubmitPresenter.lastSavedEntry?.slug?.trim() ||
			'draft';
		return {
			businessName: resolveSubmitWizardBusinessName(),
			listingSlug: slug,
			postGroupId: null,
			leadPost: chartPostFromWizardPostUrl(url, parseSocialPostUrl(url))
		};
	}

	function ownListingPostNeedsImport(leadPost: LaunchShowcaseChartPostViewModel | null | undefined): boolean {
		const url = resolveSubmitWizardLeadPostUrl();
		if (!url) return false;
		if (!leadPost) return true;
		return isSubmitWizardLeadPostCaptionUnresolved(url, leadPost);
	}

	async function tryImportLeadPostForSavedEntry(
		organizationId: string,
		entry: LaunchShowcaseWorkspaceEntryViewModel
	): Promise<void> {
		const url = resolveSubmitWizardLeadPostUrl();
		const integrationId =
			selectedIntegrationId.trim() ||
			entry.draftIntegrationId?.trim() ||
			launchShowcaseSubmitPresenter.integrationIds[0]?.trim() ||
			'';
		if (!url || !integrationId) return;
		try {
			await launchShowcaseRepository.importPostToWorkspaceEntry({
				organizationId,
				entryId: entry.id,
				postUrl: url,
				integrationId
			});
		} catch {
			// Preview import is best-effort — step 4 save retries import.
		}
	}

	function resolveSubmitWizardChannelIntegrationId(
		entry?: LaunchShowcaseWorkspaceEntryViewModel | null
	): string {
		return (
			selectedIntegrationId.trim() ||
			entry?.draftIntegrationId?.trim() ||
			launchShowcaseSubmitPresenter.integrationIds[0]?.trim() ||
			''
		);
	}

	async function hydrateCommunityOwnListingFromChannelPreview(
		organizationId: string,
		vm: SubmitCommunityOwnListingVm | null,
		entry?: LaunchShowcaseWorkspaceEntryViewModel | null,
		options?: { announceSuccess?: boolean; alwaysFetch?: boolean }
	): Promise<SubmitCommunityOwnListingVm | null> {
		if (!vm) return vm;
		const needsCaptionImport = ownListingPostNeedsImport(vm.leadPost);
		if (!needsCaptionImport && !options?.alwaysFetch) {
			communityOwnListingPreviewError = null;
			return vm;
		}
		const postUrl = resolveSubmitWizardLeadPostUrl();
		const integrationId = resolveSubmitWizardChannelIntegrationId(entry);
		if (!postUrl) return vm;
		if (!integrationId) {
			communityOwnListingPreviewError =
				'Connect the matching channel in step 2 to load your post caption.';
			return vm;
		}
		const result = await launchShowcaseRepository.previewOwnedPostForSubmit({
			organizationId,
			postUrl,
			integrationId
		});
		if (!result.ok) {
			communityOwnListingPreviewError = result.error;
			if (options?.announceSuccess) {
				toast.error(result.error, { id: SUBMIT_WIZARD_POST_PREVIEW_TOAST_ID });
			}
			return vm;
		}
		const caption = result.preview.caption?.trim() ?? '';
		if (!caption || isSubmitWizardLeadPostCaptionUnresolved(postUrl, chartPostFromOwnedPostPreview(result.preview))) {
			communityOwnListingPreviewError =
				'Your channel connected, but we could not read caption text for this post URL.';
			return vm;
		}
		communityOwnListingPreviewError = null;
		const nextLeadPost = chartPostFromOwnedPostPreview(result.preview);
		if (options?.announceSuccess) {
			const toastOpts = { id: SUBMIT_WIZARD_POST_PREVIEW_TOAST_ID };
			if (submitWizardLeadPostMissingPreviewImageFields(nextLeadPost)) {
				toast.warning(
					'Post caption updated. Your channel did not return a preview image for this post.',
					toastOpts
				);
			} else if (submitWizardLeadPostHasPreviewImageFields(nextLeadPost)) {
				toast.success('Post preview updated.', toastOpts);
			} else {
				toast.success('Post caption updated.', toastOpts);
			}
		}
		return {
			...vm,
			leadPost: nextLeadPost
		};
	}

	async function refreshCommunityOwnListingPreview(): Promise<void> {
		const orgId = workspaceId;
		if (!orgId) {
			toast.error('Select a workspace first.');
			return;
		}
		communityOwnListingPreviewImageResetKey += 1;
		communityOwnListingPreviewRefreshing = true;
		try {
			const base =
				communityOwnListingSaved ?? buildCommunityOwnListingSavedFromWizard();
			if (!base) {
				communityOwnListingPreviewError = 'Add a post URL in step 1 first.';
				return;
			}
			const updated = await hydrateCommunityOwnListingFromChannelPreview(
				orgId,
				base,
				launchShowcaseSubmitPresenter.lastSavedEntry,
				{ announceSuccess: true, alwaysFetch: true }
			);
			if (updated) {
				communityOwnListingSaved = updated;
			}
		} finally {
			communityOwnListingPreviewRefreshing = false;
		}
	}

	async function loadSavedCommunityOwnListing(
		organizationId: string,
		savedEntry: LaunchShowcaseWorkspaceEntryViewModel
	): Promise<SubmitCommunityOwnListingVm | null> {
		let productVm = await launchShowcaseRepository.getProductBySlug(savedEntry.slug, {
			organizationId,
			fetch: { forwardSessionCredentials: true }
		});
		let leadGroup = productVm?.postGroups?.[0];
		let firstPost = leadGroup?.posts?.[0];
		if (ownListingPostNeedsImport(firstPost ? chartPostFromProductPost(firstPost) : null)) {
			await tryImportLeadPostForSavedEntry(organizationId, savedEntry);
			productVm = await launchShowcaseRepository.getProductBySlug(savedEntry.slug, {
				organizationId,
				fetch: { forwardSessionCredentials: true }
			});
			leadGroup = productVm?.postGroups?.[0];
			firstPost = leadGroup?.posts?.[0];
		}

		const businessName = productVm?.profile.name?.trim() || savedEntry.slug;
		if (leadGroup?.id) {
			return {
				postGroupId: leadGroup.id,
				businessName,
				listingSlug: savedEntry.slug,
				leadPost: firstPost ? chartPostFromProductPost(firstPost) : null
			};
		}

		const draftUrl = resolveLeadPostUrlForResume(savedEntry, firstShowcasePostUrlFromProduct(productVm));
		if (draftUrl) {
			return {
				postGroupId: null,
				businessName,
				listingSlug: savedEntry.slug,
				leadPost: chartPostFromWizardPostUrl(draftUrl, parseSocialPostUrl(draftUrl))
			};
		}
		return null;
	}

	async function fetchSubmitCommunityChart(params: {
		page: number;
		itemsPerPage: number;
		sort: SubmitCommunityChartSort;
		search?: string;
	}): Promise<{ rows: LaunchShowcaseChartRowViewModel[]; totalCount: number }> {
		const offset = (params.page - 1) * params.itemsPerPage;
		const chart = await launchShowcaseRepository.getChart({
			windowDays: 7,
			tab: params.sort,
			search: params.search || undefined,
			limit: params.itemsPerPage,
			offset,
			fetch: { forwardSessionCredentials: true }
		});
		const rows = rankSubmitCommunityChartRows(
			chart.rows,
			communityOwnEntryIds,
			params.sort,
			submitCommunityChartRankOptions()
		);
		return { rows, totalCount: chart.totalCount };
	}

	async function loadCommunityStepChart(): Promise<void> {
		const { rows, totalCount } = await fetchSubmitCommunityChart({
			page: communityChartPage,
			itemsPerPage: communityChartItemsPerPage,
			sort: communitySort
		});
		communityChartRows = rows;
		communityChartTotal = totalCount;
	}

	async function loadCommunityStepPage(params: {
		page: number;
		itemsPerPage: number;
	}): Promise<void> {
		communityChartPage = params.page;
		communityChartItemsPerPage = params.itemsPerPage;
		communityChartLoading = true;
		try {
			await loadCommunityStepChart();
		} finally {
			communityChartLoading = false;
		}
	}

	async function loadCommunityStep(): Promise<void> {
		communityChartLoading = true;
		communityOwnListingPreviewError = null;
		try {
			await loadCommunityStepChart();
			communityOwnListingSaved = null;
			const savedEntry = launchShowcaseSubmitPresenter.lastSavedEntry;
			const orgId = workspaceId;
			if (orgId) {
				await launchShowcaseSubmitPresenter.refreshSubmitGate(orgId, savedEntry?.id);
			}
			if (savedEntry?.slug && orgId) {
				communityOwnListingSaved = await loadSavedCommunityOwnListing(orgId, savedEntry);
			}
			if (!communityOwnListingSaved) {
				communityOwnListingSaved = buildCommunityOwnListingSavedFromWizard();
			}
			if (orgId && communityOwnListingSaved) {
				communityOwnListingSaved = await hydrateCommunityOwnListingFromChannelPreview(
					orgId,
					communityOwnListingSaved,
					savedEntry
				);
			}
		} finally {
			communityChartLoading = false;
		}
	}

	function onCommunitySortChange(sort: SubmitCommunityChartSort): void {
		communitySort = sort;
		communityBrowseSort = sort;
		communityChartPage = 1;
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
			const { rows, totalCount } = await fetchSubmitCommunityChart({
				page: params.page,
				itemsPerPage: params.itemsPerPage,
				sort: params.sort,
				search: params.search
			});
			communityBrowseRows = rows;
			communityBrowseTotal = totalCount;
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

	function showSubmitWizardError(message: string): void {
		toast.error(message);
	}

	function submitWizardCheckpointHandlers(): SubmitWizardCheckpointApplyHandlers {
		return {
			getPostUrlInput: () => postUrlInput,
			setPostUrlInput: (value) => {
				postUrlInput = value;
			},
			setParsedPost: (value) => {
				parsedPost = value;
			},
			getSelectedIntegrationId: () => selectedIntegrationId,
			setSelectedIntegrationId: (value) => {
				selectedIntegrationId = value;
			},
			setIntegrationIdsOnPresenter: (ids) => {
				launchShowcaseSubmitPresenter.integrationIds = ids;
			},
			setStep: (nextStep) => {
				step = nextStep;
			},
			setListingSlug: (slug) => {
				launchShowcaseSubmitPresenter.listingSlug = slug;
			},
			setLaunchSku: (sku) => {
				launchShowcaseSubmitPresenter.launchSku = sku;
			},
			applyExistingProfileId: applyExistingProfile,
			setProfileSourceMode: (mode) => {
				profileSourceMode = mode;
			},
			syncPostUrlToPresenter
		};
	}

	function onPostUrlInputChange(value: string): void {
		postUrlInput = value;
		parsedPost = null;
	}

	function applyIntegrationSelection(integrationId: string, options?: { silent?: boolean }): boolean {
		if (!integrationId) {
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
			return false;
		}
		const row = connectedChannels.find((r) => r.id === integrationId);
		if (!row) {
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
			return false;
		}
		const platform = expectedPlatform;
		if (!platform || !integrationMatchesExpectedPlatform(row, platform)) {
			if (!options?.silent && platform) {
				toast.error(
					`That channel is not a ${showcasePlatformLabel(platform)} account. Connect the matching platform for your post URL.`
				);
			}
			return false;
		}
		selectedIntegrationId = integrationId;
		launchShowcaseSubmitPresenter.integrationIds = [integrationId];
		return true;
	}

	async function removeSubmitWizardChannel(integrationId: string): Promise<boolean> {
		const orgId = workspaceId;
		if (!orgId) {
			toast.error('Select a workspace first.');
			return false;
		}
		const channel = connectedChannels.find((row) => row.id === integrationId);
		if (channel?.identifier) {
			await removeBrowserExtensionRefreshToken({
				providerId: channel.identifier,
				integrationId
			});
		}
		const result = await integrationsRepository.deleteChannel({
			organizationId: orgId,
			integrationId
		});
		if (!result.ok) {
			toast.error(userFacingChannelDeleteError(result.error));
			return false;
		}
		if (selectedIntegrationId === integrationId) {
			selectedIntegrationId = '';
			launchShowcaseSubmitPresenter.integrationIds = [];
		}
		toast.success('Channel removed.');
		await loadChannelContext();
		autoSelectMatchingIntegration({ silent: true });
		return true;
	}

	async function loadChannelContext(): Promise<void> {
		await runLaunchShowcaseChannelContextLoad({
			organizationId: workspaceId,
			integrationsRepository,
			flight: channelContextFlight,
			setLoading: (loading) => {
				channelCatalogLoading = loading;
			},
			setLoadError: (error) => {
				channelLoadError = error;
			},
			applySuccess: ({ socialProviders: catalog, connectedChannels: connected }) => {
				socialProviders = catalog;
				connectedChannels = connected;
			}
		});
	}

	function retryChannelLoad(): void {
		void loadChannelContext().then(() => autoSelectMatchingIntegration({ silent: true }));
	}

	function autoSelectMatchingIntegration(options?: { toastOnMismatch?: boolean; silent?: boolean }): void {
		runSubmitWizardAutoSelectIntegration({
			matchingChannels: matchingConnectedChannels,
			selectedIntegrationId,
			expectedPlatform,
			postUrl: resolveSubmitWizardLeadPostUrl(),
			applySelection: (id, opts) => applyIntegrationSelection(id, opts),
			options,
			onNoMatchWithOtherChannels: () => {
				const platform = expectedPlatform;
				if (platform && connectedChannels.length > 0) {
					toast.error(
						`No connected channel matches ${showcasePlatformLabel(platform)}. Connect the correct account or pick another post URL.`
					);
				}
			}
		});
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

		if (!entry || !isSubmitWizardEntryResumable(entry.status)) {
			toast.error('Could not resume that listing. Open it from Account → Products.');
			return false;
		}

		launchShowcaseSubmitPresenter.applyWorkspaceEntry(entry);

		const profileInList = mainProfiles.find((row) => row.id === entry.productProfileId);
		if (profileInList) {
			profileSourceMode = 'existing';
			selectedProfileId = entry.productProfileId;
			listingBlocked = null;
			autoLaunchProductsPresenter.selectProfileForEditing(entry.productProfileId);
			syncPostUrlToPresenter();
		} else {
			toast.error('Link or finish your business profile from step 4 to continue this launch.');
			step = TOTAL_STEPS;
			return true;
		}

		const productVm = await launchShowcaseRepository.getProductBySlug(entry.slug, {
			organizationId
		});
		const showcasePostUrl = firstShowcasePostUrlFromProduct(productVm);
		const leadPostUrl = resolveLeadPostUrlForResume(entry, showcasePostUrl);
		if (leadPostUrl) {
			postUrlInput = leadPostUrl;
			parsedPost = parseSocialPostUrl(leadPostUrl);
			syncPostUrlToPresenter();
		}

		const draftIntegrationId = resolveDraftIntegrationIdForResume(entry, selectedIntegrationId);
		if (draftIntegrationId) {
			selectedIntegrationId = draftIntegrationId;
			launchShowcaseSubmitPresenter.integrationIds = [draftIntegrationId];
		}

		const checkpoint = readSubmitWizardDraftCheckpoint(organizationId);
		if (checkpoint) {
			applySubmitWizardCheckpointFieldsFromOps(
				checkpoint,
				{ restoreStep: false, entryId: entry.id },
				submitWizardCheckpointHandlers()
			);
		}

		step = TOTAL_STEPS;
		await loadChannelContext();
		autoSelectMatchingIntegration({ silent: true });
		workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(organizationId);
		await launchShowcaseSubmitPresenter.refreshSubmitGate(organizationId, entry.id);
		return true;
	}

	function buildLocalSubmitWizardDraftCheckpoint(): SubmitWizardDraftCheckpoint | null {
		if (!workspaceId) return null;
		return buildSubmitWizardDraftCheckpoint({
			organizationId: workspaceId,
			step,
			postUrlInput,
			selectedIntegrationId,
			listingSlug,
			launchSku,
			selectedProfileId,
			profileSourceMode
		});
	}

	/** Session checkpoint only — no workspace API save (steps 1–3 auto-save on Next). */
	function persistSubmitWizardDraftCheckpointSilent(): void {
		if (listingBlocked) return;
		const checkpoint = buildLocalSubmitWizardDraftCheckpoint();
		if (!checkpoint) return;
		if (checkpoint.step < 2 && !checkpoint.postUrlInput.trim()) return;
		writeSubmitWizardDraftCheckpoint(checkpoint);
	}

	/** Persist wizard steps 1–3 (and step 4 fields) after the workspace listing row exists. */
	function persistSubmitWizardCheckpointForWorkspaceEntry(entryId: string): void {
		syncPostUrlToPresenter();
		const checkpoint = buildLocalSubmitWizardDraftCheckpoint();
		if (!checkpoint) return;
		persistSubmitWizardCheckpointForEntryFromOps(entryId, checkpoint, TOTAL_STEPS);
	}

	function restoreSubmitWizardDraftCheckpoint(organizationId: string): void {
		const checkpoint = readSubmitWizardDraftCheckpoint(organizationId);
		if (!checkpoint) return;
		applySubmitWizardCheckpointFieldsFromOps(
			checkpoint,
			{
				restoreStep: !launchShowcaseSubmitPresenter.lastSavedEntry,
				entryId: launchShowcaseSubmitPresenter.lastSavedEntry?.id
			},
			submitWizardCheckpointHandlers()
		);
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
		const parsed = validateSubmitWizardStep1(postUrlInput, showSubmitWizardError);
		if (!parsed) return false;
		parsedPost = parsed;
		syncPostUrlToPresenter();
		return true;
	}

	function validateStep2(): boolean {
		if (!parsedPost?.platform) {
			const parsed = parseSubmitWizardPostUrl(postUrlInput, showSubmitWizardError);
			if (!parsed) return false;
			parsedPost = parsed;
			syncPostUrlToPresenter();
		}
		const result = validateSubmitWizardStep2({
			postUrlInput,
			parsedPost,
			selectedIntegrationId,
			selectedIntegration: selectedIntegration ?? undefined,
			showError: showSubmitWizardError
		});
		return result.ok;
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
		return validateSubmitWizardProfileComposerSave({
			selectedProfileId,
			profileSourceMode,
			listingBlocked: Boolean(listingBlocked),
			showError: showSubmitWizardError
		});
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

	function goToStep4FromCommunity(): void {
		step = 4;
		initializeStep4ProfileSelection();
		if (workspaceId) {
			void launchShowcaseRepository.listWorkspaceEntries(workspaceId).then((entries) => {
				workspaceEntries = entries;
			});
		}
		persistSubmitWizardDraftCheckpointSilent();
	}

	function goBack() {
		const nextStep = Math.max(1, step - 1);
		if (step === 3 && nextStep !== 3) {
			toast.dismiss(SUBMIT_WIZARD_POST_PREVIEW_TOAST_ID);
		}
		step = nextStep;
		persistSubmitWizardDraftCheckpointSilent();
		if (nextStep === 3) {
			void loadCommunityStep();
		}
	}

	function hasSubmitWizardLocalProgress(): boolean {
		if (step > 1) return true;
		if (postUrlInput.trim() || selectedIntegrationId.trim()) return true;
		const orgId = workspaceId;
		if (orgId && readSubmitWizardDraftCheckpoint(orgId)) return true;
		return Boolean(launchShowcaseSubmitPresenter.lastSavedEntry);
	}

	function resetSubmitWizardToNewLaunch(): void {
		step = 1;
		postUrlInput = '';
		parsedPost = null;
		selectedIntegrationId = '';
		profileSourceMode = null;
		selectedProfileId = '';
		listingBlocked = null;
		slugCheckStatus = 'idle';
		communityOwnListingSaved = null;
		communityOwnListingPreviewError = null;
		communityChartRows = [];
		communityChartTotal = 0;
		communityChartPage = 1;
		communityChartItemsPerPage = COMMUNITY_CHART_DEFAULT_ITEMS_PER_PAGE;
		connectedChannels = [];
		socialProviders = [];
		launchShowcaseSubmitPresenter.resetListingDraftFields();
		launchShowcaseSubmitPresenter.submitGate = null;
		clearSubmitWizardDraftCheckpoint();
		clearSubmitWizardOAuthResume();
		stripChannelConnectedSearchParam();
		void goto(absoluteUrl(route('submit/new')));
	}

	function requestStartSubmitWizardOver(): void {
		if (!hasSubmitWizardLocalProgress()) {
			resetSubmitWizardToNewLaunch();
			return;
		}
		startOverConfirmOpen = true;
	}

	async function confirmStartSubmitWizardOver(): Promise<{ success: boolean; message: string }> {
		resetSubmitWizardToNewLaunch();
		return { success: true, message: 'Ready for a new launch.' };
	}

	function goToStep(target: number) {
		if (target < 1 || target > TOTAL_STEPS || target > step) return;
		step = target;
		if (target === 3) {
			void loadCommunityStep();
		}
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
			persistSubmitWizardDraftCheckpointSilent();
		}
	}

	/** Dismiss step-3 preview toast when leaving that step (avoids a stale toast over step 2). */
	$effect(() => {
		const currentStep = step;
		return () => {
			if (currentStep === 3) {
				toast.dismiss(SUBMIT_WIZARD_POST_PREVIEW_TOAST_ID);
			}
		};
	});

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

				const checkpointBeforeBootstrap = readSubmitWizardDraftCheckpoint(orgId);
				const resumeEntryId =
					page.url.searchParams.get('entryId')?.trim() ||
					checkpointBeforeBootstrap?.entryId?.trim() ||
					null;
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

				if (!checkpointBeforeBootstrap?.entryId) {
					launchShowcaseSubmitPresenter.resetListingDraftFields();
				}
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
				result.errorCode === LAUNCH_BLOCKED_DURING_TRIAL_ERROR_CODE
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
				persistSubmitWizardCheckpointForWorkspaceEntry(result.entry.id);
				toast.message('Draft saved. Complete checkout to submit for review.');
				void goto(absoluteUrl(billingLaunchHrefForEntry(result.entry.id)));
			}
			return;
		}

		closeSubmitFlowModal();

		const productHref = route(
			`${getRootPathAccount()}/${getRootPathProducts()}/${result.entry.slug}`
		);

		if (workspaceId) {
			workspaceEntries = await launchShowcaseRepository.listWorkspaceEntries(workspaceId);
		}

		persistSubmitWizardCheckpointForWorkspaceEntry(result.entry.id);

		if (result.mode === 'checkout' && result.checkoutProduct) {
			toast.success('Draft saved.');
			toast.message('Complete checkout, then return here and submit for review.');
			await startPaidLaunchCheckout(result.entry.id, result.checkoutProduct);
			return;
		}

		if (result.mode === 'queued') {
			clearSubmitWizardDraftCheckpoint();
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
				if (await openSubmitForReviewConfirmIfNeeded()) {
					pendingComposerQueuePayload = values;
					return;
				}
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
			await persistListing(savePayloadFromBusinessProfile(profile), false);
			return;
		}

		const checkpoint = buildLocalSubmitWizardDraftCheckpoint();
		if (!checkpoint) return;
		writeSubmitWizardDraftCheckpoint(checkpoint);
		toast.success(SUBMIT_WIZARD_SAVE_DRAFT_CHECKPOINT_TOAST);
	}

	async function openSubmitForReviewConfirmIfNeeded(): Promise<boolean> {
		if (step !== TOTAL_STEPS) return false;
		if (
			submitLaunchUiState(launchSku, wizardListingEntry, workspaceLaunchSettings) ===
			'needs_checkout'
		) {
			return false;
		}
		const kind = submitForReviewConfirmationKind(
			launchSku,
			wizardListingEntry,
			workspaceLaunchSettings
		);
		if (!kind) return false;
		submitReviewConfirmKind = kind;
		await tick();
		submitReviewConfirmOpen = true;
		return true;
	}

	async function executeConfirmSubmitForReview(): Promise<{ success: boolean; message: string }> {
		const kind = submitReviewConfirmKind;
		if (!kind) {
			return { success: false, message: 'Could not continue submit.' };
		}
		if (
			kind === 'unused_paid_will_be_wasted' &&
			wizardListingEntry &&
			isPaidLaunchSku(wizardListingEntry.launchSku)
		) {
			launchShowcaseSubmitPresenter.launchSku = wizardListingEntry.launchSku;
		}
		const fromComposer = pendingComposerQueuePayload;
		const payload =
			fromComposer ?? (selectedProfile ? savePayloadFromBusinessProfile(selectedProfile) : null);
		pendingComposerQueuePayload = null;
		if (!payload) {
			return { success: false, message: 'Select or save a business profile first.' };
		}
		if (fromComposer) {
			composerOpen = false;
		}
		await persistListing(payload, true);
		return { success: true, message: '' };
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
		if (queueAfterSave && (await openSubmitForReviewConfirmIfNeeded())) {
			return;
		}
		await persistListing(savePayloadFromBusinessProfile(selectedProfile), queueAfterSave);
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
		<div class="flex flex-wrap items-center justify-between gap-2">
			<p class="text-sm text-base-content/70">
				Step {step} of {TOTAL_STEPS}
			</p>
			<Button type="button" variant="ghost" size="sm" onclick={requestStartSubmitWizardOver}>
				{SUBMIT_WIZARD_START_OVER_BUTTON_LABEL}
			</Button>
		</div>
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

	{#if rejectedListingResubmitReason}
		<LaunchShowcaseListingRejectionNotice reason={rejectedListingResubmitReason} />
	{/if}

	{#if step === 1}
		<LaunchShowcaseSubmitPostUrlStep
			{postUrlInput}
			{parsedPost}
			onPostUrlInput={onPostUrlInputChange}
		/>
	{:else if step === 2}
		<LaunchShowcaseSubmitChannelStep
			{expectedPlatform}
			{channelCatalogLoading}
			channelLoadError={channelLoadError}
			{matchingConnectedChannels}
			{selectedIntegrationId}
			{filteredCatalogProviders}
			onSelectIntegration={applyIntegrationSelection}
			onPickProvider={onPickProvider}
			onRemoveChannel={removeSubmitWizardChannel}
			onRetryChannelLoad={retryChannelLoad}
		/>
	{:else if step === 3}
		<LaunchShowcaseSubmitCommunityStep
			workspaceId={workspaceId}
			loading={communityChartLoading}
			chartRows={communityChartRows}
			chartTotal={communityChartTotal}
			onRequestChartLoad={loadCommunityStepPage}
			sort={communitySort}
			onSortChange={onCommunitySortChange}
			onOpenBrowse={openCommunityBrowse}
			{submitGate}
			onRefreshGate={refreshCommunitySubmitGate}
			ownListing={communityOwnListingForStep}
			ownListingPostUrl={resolveSubmitWizardLeadPostUrl()}
			ownListingPreviewError={communityOwnListingPreviewError}
			ownListingPreviewRefreshing={communityOwnListingPreviewRefreshing}
			ownListingPreviewImageResetKey={communityOwnListingPreviewImageResetKey}
			onRefreshOwnListingPreview={() => void refreshCommunityOwnListingPreview()}
			hasResumableListing={Boolean(launchShowcaseSubmitPresenter.lastSavedEntry)}
			onGoToStep4={goToStep4FromCommunity}
		/>
	{:else if step === 4}
		<LaunchShowcaseSubmitProfileStep
			{submitStep4ListingActionHint}
			{listingSlug}
			{formDisabled}
			{slugCheckStatus}
			{launchSku}
			wizardListingEntry={wizardListingEntry}
			{freeLaunchSkuSelectable}
			{launchesManageHref}
			{accountProductsHref}
			{listingBlocked}
			{listingManageHref}
			{listingAddPostHref}
			{profilesLoading}
			{deemphasizeCreateNewProfile}
			{profileSourceMode}
			mainProfiles={mainProfiles}
			{eligibleMainProfiles}
			ineligibleMainProfiles={ineligibleMainProfiles}
			{selectedProfileId}
			{selectedProfileCompactLabel}
			selectedProfile={selectedProfile}
			{submitPrimaryActionLabel}
			bind:profilePickerOpen
			onListingSlugInput={(value) => {
				launchShowcaseSubmitPresenter.listingSlug = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
			}}
			onLaunchSkuChange={(sku) => {
				launchShowcaseSubmitPresenter.launchSku = sku;
			}}
			onOpenCreateProfile={openCreateProfile}
			onOpenProfilePicker={() => (profilePickerOpen = true)}
			onApplyExistingProfile={applyExistingProfile}
			onOpenEditSelectedProfile={openEditSelectedProfile}
			{manageListingHrefForSlug}
			{addPostHrefForEntrySlug}
		/>
	{/if}

	<LaunchShowcaseSubmitWizardFooter
		{step}
		totalSteps={TOTAL_STEPS}
		{saveDraftDisabled}
		{saveDraftDisabledTitle}
		{submitPrimaryActionLabel}
		{submitForReviewDisabled}
		submitForReviewTitle={submitForReviewTitle}
		onBack={goBack}
		onSaveDraft={() => void requestSaveDraft()}
		onNext={() => void goNext()}
		onSubmitForReview={() => void requestSave(true)}
	/>
</div>

<LaunchShowcaseSubmitFlowModal
	open={submitFlowModalOpen}
	loading={submitFlowLoading}
	errorMessage={submitFlowError}
	progressValue={submitProgressValue}
	{queueOnNextSave}
	onClose={closeSubmitFlowModal}
/>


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

<ActionVerificationModal
	data={true}
	bind:open={startOverConfirmOpen}
	executionFunction={confirmStartSubmitWizardOver}
	buttonIconName={icons.RefreshCw.name}
	buttonText={SUBMIT_WIZARD_START_OVER_BUTTON_LABEL}
	modalTitle={SUBMIT_WIZARD_START_OVER_MODAL_TITLE}
	modalDescription={SUBMIT_WIZARD_START_OVER_MODAL_DESCRIPTION}
	modalVerficationWithAnswer={false}
/>

{#if submitReviewConfirmKind && submitReviewConfirmModalCopy}
	<ActionVerificationModal
		data={true}
		bind:open={submitReviewConfirmOpen}
		executionFunction={executeConfirmSubmitForReview}
		buttonIconName={icons.CircleCheck.name}
		buttonText={submitReviewConfirmModalCopy.confirmLabel}
		modalTitle={submitReviewConfirmModalCopy.title}
		modalDescription={submitReviewConfirmModalCopy.description}
		modalVerficationWithAnswer={false}
		onSuccess={() => {
			submitReviewConfirmKind = null;
		}}
	/>
{/if}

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