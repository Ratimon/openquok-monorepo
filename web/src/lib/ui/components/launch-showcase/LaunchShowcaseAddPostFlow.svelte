<script lang="ts">
	import type { IntegrationCatalogItemProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';
	import type { ConnectedIntegrationProgrammerModel } from '$lib/integrations/Integrations.repository.svelte';

	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { icons } from '$data/icons';
	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';
	import { integrationsRepository } from '$lib/integrations';
	import { integrationOAuthCallbackPath } from '$lib/integrations/utils/oauthCallbackPath';
	import type { LaunchShowcaseChartPostViewModel } from '$lib/launch-showcase/LaunchShowcaseCommunity.presenter.svelte';
	import type { LaunchShowcaseChartRowViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { launchShowcaseOwnerPresenter, launchShowcaseRepository } from '$lib/launch-showcase/index';
	import {
		parseSocialPostUrl,
		providerIdentifierToShowcasePlatform,
		showcasePlatformLabel
	} from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import {
		clearAddPostOAuthResume,
		peekAddPostOAuthResume,
		persistAddPostOAuthResume
	} from '$lib/launch-showcase/utils/submit/launchShowcaseOAuthResumeStorage';
	import {
		createLaunchShowcaseChannelContextFlight,
		runLaunchShowcaseChannelContextLoad
	} from '$lib/launch-showcase/utils/submit/loadLaunchShowcaseChannelContext';
	import { loadOwnedPostPreviewFromChannel } from '$lib/launch-showcase/utils/submit/loadOwnedPostPreviewFromChannel';
	import {
		submitWizardLeadPostMissingPreviewImageFields,
		submitWizardLeadPostNeedsProxiedPreviewBlob
	} from '$lib/launch-showcase/utils/submit/submitWizardLeadPostPreviewImage';
	import { cn } from '$lib/ui/helpers/common';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import LaunchShowcaseSubmitCommunityPostCard from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityPostCard.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import OnboardingChannelStep from '$lib/ui/components/onboarding/OnboardingChannelStep.svelte';
	import { toast } from '$lib/ui/sonner';
	import { absoluteUrl } from '$lib/utils/path';

	type Props = {
		organizationId: string;
		entryId: string;
		listingSlug: string;
		listingProductName?: string | null;
		oauthReturnTo: string;
		onSuccess?: () => void;
		onCancel?: () => void;
	};

	let {
		organizationId,
		entryId,
		listingSlug,
		listingProductName = null,
		oauthReturnTo,
		onSuccess,
		onCancel
	}: Props = $props();

	const STEP_LABELS = ['Post URL', 'Connect channel', 'Confirm preview'] as const;
	const ADD_POST_PREVIEW_PENDING_GROUP_ID = 'add-post-preview-pending';
	const TOTAL_STEPS = STEP_LABELS.length;

	const importing = $derived(launchShowcaseOwnerPresenter.importingPost);

	let step = $state(1);
	let postUrlInput = $state('');
	let parsedPost = $state<ReturnType<typeof parseSocialPostUrl>>(null);

	let channelCatalogLoading = $state(false);
	let channelLoadError = $state<string | null>(null);
	let socialProviders = $state<IntegrationCatalogItemProgrammerModel[]>([]);
	let connectedChannels = $state<ConnectedIntegrationProgrammerModel[]>([]);
	let selectedIntegrationId = $state('');

	const channelContextFlight = createLaunchShowcaseChannelContextFlight();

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

	let previewLeadPost = $state<LaunchShowcaseChartPostViewModel | null>(null);
	let previewLoading = $state(false);
	let previewError = $state<string | null>(null);
	let previewRefreshing = $state(false);
	let previewImageResetKey = $state(0);

	const formDisabled = $derived(importing || previewLoading || previewRefreshing);

	const previewChartRow = $derived.by((): LaunchShowcaseChartRowViewModel | null => {
		if (!previewLeadPost) return null;
		const businessName = listingProductName?.trim() || listingSlug;
		return {
			postGroupId: ADD_POST_PREVIEW_PENDING_GROUP_ID,
			entryId,
			listingSlug,
			listingOrganizationId: organizationId,
			businessName,
			businessLogoUrl: null,
			rank: 0,
			rankDelta: null,
			viewGain: 0,
			commentGain: 0,
			shareGain: 0,
			likeGain: 0,
			gainIsLifetime: false,
			groupPublishedAt: '',
			showShareMetric: false,
			leadPost: previewLeadPost,
			topNote: null,
			communityNotes: [],
			viewerIsOwner: true,
			viewerIsFollowing: false,
			weekCommunityNoteCount: 0
		};
	});

	const showPreviewRefresh = $derived(
		Boolean(
			previewError ||
				(previewLeadPost && submitWizardLeadPostMissingPreviewImageFields(previewLeadPost)) ||
				(previewLeadPost && submitWizardLeadPostNeedsProxiedPreviewBlob(previewLeadPost))
		)
	);

	function integrationMatchesExpected(integration: ConnectedIntegrationProgrammerModel): boolean {
		const platform = expectedPlatform;
		if (!platform) return false;
		return providerIdentifierToShowcasePlatform(integration.identifier) === platform;
	}

	function applyIntegrationSelection(integrationId: string, options?: { silent?: boolean }): boolean {
		const row = connectedChannels.find((r) => r.id === integrationId);
		if (!row) {
			selectedIntegrationId = '';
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
		return true;
	}

	async function loadChannelContext(): Promise<void> {
		await runLaunchShowcaseChannelContextLoad({
			organizationId,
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
		void loadChannelContext().then(() => autoSelectMatchingIntegration());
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
		}
		if (options?.toastOnMismatch && matches.length === 0 && connectedChannels.length > 0) {
			toast.error(
				`No connected channel matches ${showcasePlatformLabel(expectedPlatform!)}. Connect the correct account or pick another post URL.`
			);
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

	async function loadPostPreview(options?: { announce?: boolean }): Promise<boolean> {
		if (!validateStep2()) return false;
		previewLoading = true;
		previewError = null;
		try {
			const result = await loadOwnedPostPreviewFromChannel({
				organizationId,
				postUrl: postUrlInput.trim(),
				integrationId: selectedIntegrationId,
				previewOwnedPostForSubmit: (input) =>
					launchShowcaseRepository.previewOwnedPostForSubmit(input)
			});
			if (!result.ok) {
				previewError = result.error;
				previewLeadPost = null;
				if (options?.announce) toast.error(result.error);
				return false;
			}
			previewLeadPost = result.leadPost;
			previewError = null;
			if (options?.announce) {
				if (result.missingPreviewImage) {
					toast.warning('Post caption loaded. Your channel did not return a preview image for this post.');
				} else {
					toast.success('Post preview updated.');
				}
			}
			return true;
		} finally {
			previewLoading = false;
		}
	}

	async function refreshPostPreview(): Promise<void> {
		previewImageResetKey += 1;
		previewRefreshing = true;
		try {
			await loadPostPreview({ announce: true });
		} finally {
			previewRefreshing = false;
		}
	}

	function validateStep3(): boolean {
		if (!previewLeadPost) {
			toast.error(previewError ?? 'Load a post preview before adding this post.');
			return false;
		}
		return true;
	}

	async function goNext() {
		if (step === 1) {
			if (!validateStep1()) return;
			step = 2;
			await loadChannelContext();
			autoSelectMatchingIntegration();
			return;
		}
		if (step === 2) {
			if (!validateStep2()) return;
			step = 3;
			previewLeadPost = null;
			previewError = null;
			await loadPostPreview();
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

	function onStepKeydown(target: number, event: KeyboardEvent) {
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			goToStep(target);
		}
	}

	function onPickProvider(identifier: string) {
		if (!organizationId || !expectedPlatform) {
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
		persistAddPostOAuthResume({
			postUrl: postUrlInput.trim(),
			expectedPlatform,
			listingSlug,
			entryId
		});
		const connectPath = integrationOAuthCallbackPath(identifier);
		const qs = new URLSearchParams({
			organizationId,
			returnTo: oauthReturnTo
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
		const resume = peekAddPostOAuthResume(listingSlug);
		const channelConnected = page.url.searchParams.get('channelConnected');

		if (!resume && !channelConnected) return;

		if (resume) {
			postUrlInput = resume.postUrl;
			parsedPost = parseSocialPostUrl(resume.postUrl);
			if (!parsedPost || parsedPost.platform !== resume.expectedPlatform) {
				toast.error('Could not restore your draft after connecting a channel.');
				return;
			}
		} else if (!postUrlInput.trim()) {
			toast.error('Paste your post URL again, then confirm the connected channel.');
			step = 1;
			return;
		}

		step = 2;
		await loadChannelContext();
		autoSelectMatchingIntegration({ toastOnMismatch: true });
		clearAddPostOAuthResume();

		if (channelConnected) {
			toast.success(`${socialProviderDisplayLabel(channelConnected)} connected.`);
			stripChannelConnectedSearchParam();
		}

		if (selectedIntegrationId) {
			step = 3;
			previewLeadPost = null;
			previewError = null;
			await loadPostPreview();
		}
	}

	async function submitImport() {
		if (!validateStep2() || !validateStep3()) return;
		const result = await launchShowcaseOwnerPresenter.importPostToWorkspaceEntry({
			organizationId,
			entryId,
			listingSlug,
			postUrl: postUrlInput.trim(),
			integrationId: selectedIntegrationId
		});
		if (!result.ok) {
			toast.error(result.message);
			return;
		}
		onSuccess?.();
	}

	onMount(() => {
		void tryResumeAfterOAuth();
	});
</script>

<div class="space-y-6">
	<div class="rounded-xl border border-base-300 bg-base-200/50 p-4 sm:p-5">
		<p class="text-sm text-base-content/70">
			Step {step} of {TOTAL_STEPS}
		</p>
		<ul class="steps steps-vertical mt-4 w-full sm:steps-horizontal" aria-label="Add post progress">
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
	</div>

	{#if step === 1}
		<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
			<h2 class="text-lg font-semibold text-base-content">Post URL</h2>
			<p class="mt-1 text-sm text-base-content/70">
				Paste a direct link to another post for this product page. We detect the platform and ask you to
				connect the matching account next.
			</p>
			<label class="form-control mt-4 w-full">
				<span class="label-text font-medium">Post URL</span>
				<input
					class="input input-bordered w-full font-mono text-sm"
					placeholder="https://x.com/you/status/..."
					value={postUrlInput}
					disabled={formDisabled}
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
			{:else if channelLoadError}
				<div class="mt-4 rounded-lg border border-error/30 bg-error/5 p-4">
					<p class="text-sm text-base-content">{channelLoadError}</p>
					<Button type="button" variant="outline" size="sm" class="mt-3" onclick={retryChannelLoad}>
						Retry
					</Button>
				</div>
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
									name="add-post-channel"
									checked={selectedIntegrationId === channel.id}
									disabled={formDisabled}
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
		<section class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
			<h2 class="text-lg font-semibold text-base-content">Confirm preview</h2>
			<p class="mt-1 text-sm text-base-content/70">
				Check caption and thumbnail from your connected channel before this post is added to your listing.
			</p>

			{#if previewLoading && !previewLeadPost}
				<p class="mt-4 flex items-center gap-2 text-sm text-base-content/70">
					<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
					Loading post preview…
				</p>
			{:else if previewChartRow}
				<div class="mt-4">
					<LaunchShowcaseSubmitCommunityPostCard
						row={previewChartRow}
						workspaceId={organizationId}
						submitGate={null}
						variant="own"
						previewOnly
						previewImageResetKey={previewImageResetKey}
						onPostNote={() => {}}
						onRateNotes={() => {}}
					/>
				</div>
			{/if}

			{#if previewError}
				<p class="mt-3 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-base-content/85">
					{previewError}
				</p>
			{/if}

			{#if showPreviewRefresh}
				<div class="mt-3">
					<Button
						type="button"
						variant="outline"
						size="sm"
						class="gap-2"
						disabled={formDisabled}
						onclick={() => void refreshPostPreview()}
					>
						<AbstractIcon
							name={icons.RefreshCw.name}
							class={cn('size-4', previewRefreshing && 'animate-spin')}
							width="16"
							height="16"
							aria-hidden="true"
						/>
						Refresh post preview
					</Button>
				</div>
			{/if}
		</section>
	{/if}

	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex gap-2">
			{#if onCancel}
				<Button type="button" variant="ghost" disabled={formDisabled} onclick={onCancel}>Cancel</Button>
			{/if}
			{#if step > 1}
				<Button type="button" variant="outline" disabled={formDisabled} onclick={goBack}>Back</Button>
			{/if}
		</div>
		<div class="flex gap-2">
			{#if step < TOTAL_STEPS}
				<Button type="button" variant="primary" disabled={formDisabled} onclick={() => void goNext()}>
					Continue
				</Button>
			{:else}
				<Button type="button" variant="primary" disabled={formDisabled} onclick={() => void submitImport()}>
					{#if importing}
						<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
						Importing…
					{:else}
						Add post to listing
					{/if}
				</Button>
			{/if}
		</div>
	</div>
</div>