<script lang="ts">
	import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';
	import type { AutoLaunchProfileSavePayload } from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
	import type { LaunchShowcaseEntryStatus } from '$lib/launch-showcase/launch-showcase.types';

	import {
		ProductProfileComposerPresenter,
		type ProductProfileComposerTab
	} from '$lib/auto-launch';
	import {
		BUSINESS_PROFILE_MAX_CATEGORIES,
		BUSINESS_PROFILE_MAX_PLATFORMS,
		BUSINESS_PROFILE_MAX_TECH_STACK,
		BUSINESS_PROFILE_MAX_TARGET_AUDIENCES,
		BUSINESS_PROFILE_MAX_USE_CASES,
		BUSINESS_PROFILE_PRICING_TYPES
	} from 'openquok-common';
	import { BUSINESS_PROFILE_INCLUDED_ASSET_OPTIONS } from '$lib/auto-launch/utils/businessProfileIncludedAssetLabels';
	import { icons } from '$data/icons';
	import { toast } from '$lib/ui/sonner';
	import { cn } from '$lib/ui/helpers/common';

	import * as Dialog from '$lib/ui/dialog';
	import * as Tabs from '$lib/ui/tabs';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import RichHtmlField from '$lib/ui/components/rich-text/RichHtmlField.svelte';
	import BusinessProfileGalleryUpload from '$lib/ui/components/auto-launch/BusinessProfileGalleryUpload.svelte';
	import BusinessProfileLogoUpload from '$lib/ui/components/auto-launch/BusinessProfileLogoUpload.svelte';
	import BusinessProfilePricingPageEditor from '$lib/ui/components/auto-launch/BusinessProfilePricingPageEditor.svelte';
	import BusinessProfileSocialUrlField from '$lib/ui/components/auto-launch/BusinessProfileSocialUrlField.svelte';
	import { Switch } from '$lib/ui/switch';
	import { Checkbox } from '$lib/ui/checkbox';
	import ProviderHttpUrlInput from '$lib/ui/components/posts/providers/ProviderHttpUrlInput.svelte';
	import { normalizeHttpUrlInputIfLikely } from '$lib/utils/normalizeHttpUrlInput';
	import type {
		DeleteBusinessProfileModalData,
		DeleteBusinessProfileModalResult
	} from '$lib/auto-launch/deleteBusinessProfileModal.types';
	import { destructiveGhostButtonClass } from '$lib/ui/constants/destructiveButtonClasses';
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import { tick } from 'svelte';

	type ComposerTab = ProductProfileComposerTab;

	type SubmitValues = AutoLaunchProfileSavePayload;

	type Props = {
		open?: boolean;
		/** `inline` renders on the page; `dialog` is the default modal. */
		variant?: 'dialog' | 'inline';
		organizationId?: string | null;
		initial?: Partial<AutoLaunchProductProfileDto> | null;
		/** Opens the composer on this tab when the dialog opens (e.g. Discovery readiness CTA). */
		initialTab?: ComposerTab | null;
		/** Chart listing slug for the public `/products/…` URL (account core-details). */
		publicListingSlug?: string | null;
		/** Listing status when editing from account product core-details. */
		listingEntryStatus?: LaunchShowcaseEntryStatus | null;
		/** Listing row id — used for submit-wizard resume when status is `queued`. */
		listingEntryId?: string | null;
		submitting?: boolean;
		title?: string;
		/** When omitted, the composer owns a private presenter instance. */
		presenter?: ProductProfileComposerPresenter;
		onValidationError?: (message: string) => void;
		onUploadError?: (message: string) => void;
		onSubmit: (values: SubmitValues) => void | Promise<void>;
		onCancel?: () => void;
		deleteBusinessProfileForModal?: (
			data: DeleteBusinessProfileModalData
		) => Promise<DeleteBusinessProfileModalResult>;
		class?: string;
	};

	let {
		open = $bindable(false),
		variant = 'dialog',
		organizationId = null,
		initial = null,
		initialTab = null,
		publicListingSlug = null,
		listingEntryStatus = null,
		listingEntryId = null,
		submitting = false,
		title = 'Product profile',
		presenter: presenterProp,
		onValidationError,
		onUploadError,
		onSubmit,
		onCancel,
		deleteBusinessProfileForModal,
		class: className = ''
	}: Props = $props();

	const isInline = $derived(variant === 'inline');

	const defaultPresenter = new ProductProfileComposerPresenter();
	let composer = $state(defaultPresenter);

	$effect.pre(() => {
		composer = presenterProp ?? defaultPresenter;
	});

	const publicUrlVm = $derived(composer.publicUrlSectionVm);

	function notifyValidationError(message: string): void {
		if (onValidationError) {
			onValidationError(message);
		} else {
			toast.error(message);
		}
	}

	function notifyUploadError(message: string): void {
		if (onUploadError) {
			onUploadError(message);
		} else {
			toast.error(message);
		}
	}

	const tabTriggerClass =
		'h-auto min-h-0 flex-1 rounded-lg border-0 !border-b-0 bg-transparent px-3 py-2 text-sm font-semibold text-base-content/75 transition-colors hover:bg-base-content/10 hover:text-base-content sm:flex-none [&.tab-active]:bg-primary [&.tab-active]:text-primary-content [&.tab-active]:shadow-md';

	const COMMON_CATEGORIES = [
		'AI',
		'Developer Tools',
		'Productivity',
		'Marketing',
		'SaaS',
		'Design',
		'Analytics',
		'Other'
	];

	function fieldErr(key: string): string | undefined {
		return composer.fieldErr(key);
	}

	function fieldInvalid(key: string): boolean {
		return composer.fieldInvalid(key);
	}

	function inputClasses(key: string, base = 'input input-bordered w-full'): string {
		return cn(base, fieldInvalid(key) && 'input-error');
	}

	let logoUploadRef: BusinessProfileLogoUpload | undefined = $state();
	let galleryUploadRef: BusinessProfileGalleryUpload | undefined = $state();

	const profileId = $derived(initial?.id ?? null);
	const isDirectoryVariant = $derived(initial?.profileKind === 'directory_variant');

	$effect(() => {
		composer.setListingContext({
			publicListingSlug,
			listingEntryStatus,
			listingEntryId
		});
	});

	let deleteVariantModalOpen = $state(false);
	let deleteVariantModalData = $state<DeleteBusinessProfileModalData | null>(null);

	function openDeleteVariantModal(): void {
		if (!profileId || !deleteBusinessProfileForModal) return;
		deleteVariantModalData = {
			profileId,
			isVariant: true,
			displayLabel: initial?.directorySiteKey ?? 'directory'
		};
		deleteVariantModalOpen = true;
	}

	async function executeDeleteVariant(data: unknown): Promise<DeleteBusinessProfileModalResult> {
		if (!deleteBusinessProfileForModal) {
			return { success: false, message: 'Could not delete profile.' };
		}
		return deleteBusinessProfileForModal(data as DeleteBusinessProfileModalData);
	}

	let hydratedComposerSessionKey = $state<string | null>(null);

	$effect(() => {
		if (!isInline && !open) {
			hydratedComposerSessionKey = null;
			return;
		}
		const sessionKey = `${initial?.id ?? 'new'}|${initialTab ?? ''}`;
		if (hydratedComposerSessionKey === sessionKey) return;
		composer.hydrateFromInitial(initial, { initialTab });
		hydratedComposerSessionKey = sessionKey;
	});

	function normalizeWebsiteUrlOnBlur() {
		const trimmed = composer.formStateVm.websiteUrl.trim();
		if (!trimmed) return;
		const normalized = normalizeHttpUrlInputIfLikely(trimmed);
		if (normalized !== composer.formStateVm.websiteUrl) composer.formStateVm.websiteUrl = normalized;
	}

	function normalizeRepositoryUrlOnBlur() {
		const trimmed = composer.formStateVm.repositoryUrl.trim();
		if (!trimmed) return;
		const normalized = normalizeHttpUrlInputIfLikely(trimmed);
		if (normalized !== composer.formStateVm.repositoryUrl) composer.formStateVm.repositoryUrl = normalized;
	}

	function addStringListItem(
		current: string[],
		input: string,
		maxItems: number,
		maxLength: number,
		fieldLabel: string
	): { items: string[]; nextInput: string } | null {
		const next = input.trim().slice(0, maxLength);
		if (!next) return null;
		if (current.length >= maxItems) {
			notifyValidationError(`You can add up to ${maxItems} ${fieldLabel.toLowerCase()}.`);
			return null;
		}
		if (current.some((t) => t.toLowerCase() === next.toLowerCase())) {
			return { items: current, nextInput: '' };
		}
		return { items: [...current, next], nextInput: '' };
	}

	function addCategories() {
		const result = addStringListItem(
			composer.formStateVm.categories,
			composer.formStateVm.categoriesInput,
			BUSINESS_PROFILE_MAX_CATEGORIES,
			80,
			'categories'
		);
		if (!result) return;
		composer.formStateVm.categories = result.items;
		composer.formStateVm.categoriesInput = result.nextInput;
	}

	function removeCategoriesItem(item: string) {
		composer.formStateVm.categories = composer.formStateVm.categories.filter((t) => t !== item);
	}

	function addUseCases() {
		const result = addStringListItem(
			composer.formStateVm.useCases,
			composer.formStateVm.useCasesInput,
			BUSINESS_PROFILE_MAX_USE_CASES,
			80,
			'use cases'
		);
		if (!result) return;
		composer.formStateVm.useCases = result.items;
		composer.formStateVm.useCasesInput = result.nextInput;
	}

	function removeUseCase(item: string) {
		composer.formStateVm.useCases = composer.formStateVm.useCases.filter((t) => t !== item);
	}

	function addTargetAudience() {
		const result = addStringListItem(
			composer.formStateVm.targetAudiences,
			composer.formStateVm.targetAudiencesInput,
			BUSINESS_PROFILE_MAX_TARGET_AUDIENCES,
			80,
			'target audiences'
		);
		if (!result) return;
		composer.formStateVm.targetAudiences = result.items;
		composer.formStateVm.targetAudiencesInput = result.nextInput;
	}

	function removeTargetAudience(item: string) {
		composer.formStateVm.targetAudiences = composer.formStateVm.targetAudiences.filter((t) => t !== item);
	}

	function addPlatform() {
		const result = addStringListItem(
			composer.formStateVm.platforms,
			composer.formStateVm.platformsInput,
			BUSINESS_PROFILE_MAX_PLATFORMS,
			80,
			'platforms'
		);
		if (!result) return;
		composer.formStateVm.platforms = result.items;
		composer.formStateVm.platformsInput = result.nextInput;
	}

	function removePlatform(item: string) {
		composer.formStateVm.platforms = composer.formStateVm.platforms.filter((t) => t !== item);
	}

	function addTechStackItem() {
		const result = addStringListItem(
			composer.formStateVm.techStack,
			composer.formStateVm.techStackInput,
			BUSINESS_PROFILE_MAX_TECH_STACK,
			80,
			'tech stack items'
		);
		if (!result) return;
		composer.formStateVm.techStack = result.items;
		composer.formStateVm.techStackInput = result.nextInput;
	}

	function removeTechStackItem(item: string) {
		composer.formStateVm.techStack = composer.formStateVm.techStack.filter((t) => t !== item);
	}

	function toggleIncludedAsset(slugValue: string, checked: boolean) {
		if (checked) {
			if (!composer.formStateVm.includedAssets.includes(slugValue)) {
				composer.formStateVm.includedAssets = [...composer.formStateVm.includedAssets, slugValue];
			}
		} else {
			composer.formStateVm.includedAssets = composer.formStateVm.includedAssets.filter((s) => s !== slugValue);
		}
	}

	export function requestComposerSubmit(): void {
		const form = document.getElementById('business-profile-composer-form');
		if (form instanceof HTMLFormElement) {
			form.requestSubmit();
		}
	}

	export async function uploadMediaForProfile(targetProfileId: string): Promise<{
		logoUrl?: string | null;
		galleryUrls?: string[];
		uploadFailed?: boolean;
	}> {
		if (!organizationId) {
			notifyUploadError('Select a workspace before uploading profile media.');
			return { uploadFailed: true };
		}
		await tick();
		await tick();
		const uploadUid = `${organizationId}/${targetProfileId}`;
		const gallery = galleryUploadRef;
		const logo = logoUploadRef;
		const logoPending = logo?.hasPendingUpload() ?? false;
		const galleryPending = gallery?.hasPendingUpload() ?? false;
		if (galleryPending && !gallery) {
			notifyUploadError(
				'Gallery is still loading. Wait a moment, stay on the Media tab, and save again.'
			);
			return { uploadFailed: true };
		}
		if (logoPending && !logo) {
			notifyUploadError('Logo upload is not ready. Wait a moment and save again.');
			return { uploadFailed: true };
		}
		const nextLogo = await logo?.uploadPending(uploadUid);
		const nextGallery = await gallery?.uploadPending(uploadUid);

		if (logoPending && nextLogo === undefined) {
			notifyUploadError('Logo upload failed. Check file size (max 4 MB) and try again.');
			return { uploadFailed: true };
		}
		if (galleryPending && (!nextGallery || nextGallery.length === 0)) {
			notifyUploadError('Screenshot upload failed. Check file size (max 4 MB) and try again.');
			return { uploadFailed: true };
		}

		return {
			...(nextLogo !== undefined ? { logoUrl: nextLogo } : {}),
			...(nextGallery !== undefined ? { galleryUrls: nextGallery } : {})
		};
	}

	async function handleSubmit(e: Event) {
		e.preventDefault();
		const validation = composer.validateForSubmit();
		if (validation.status === 'invalid') {
			notifyValidationError(validation.toastMessage);
			return;
		}

		const hadPendingGallery = galleryUploadRef?.hasPendingUpload() ?? false;
		const hadPendingLogo = logoUploadRef?.hasPendingUpload() ?? false;

		if (initial?.id) {
			const media = await uploadMediaForProfile(initial.id);
			if (media.uploadFailed) return;
			composer.applyMediaUploadResult(media);
		} else if (hadPendingGallery || hadPendingLogo) {
			notifyUploadError(
				'Save the profile once so we can upload media, then add screenshots and save again.'
			);
			return;
		}

		const built = composer.buildSubmitValues({
			validated: validation.values,
			hadPendingGallery
		});
		if (!built.ok) {
			notifyUploadError(
				'Screenshots did not upload. Stay on the Media tab, save again, or use an image under 4 MB.'
			);
			return;
		}

		try {
			await onSubmit(built.values);
		} catch (error) {
			notifyValidationError(error instanceof Error ? error.message : 'Could not save profile.');
		}
	}

	function handleCancel() {
		if (submitting) return;
		open = false;
		onCancel?.();
	}
</script>

{#snippet composerPanel()}
		<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
			{#if isInline}
				<div class="flex-1 gap-1.5 text-start">
					<h2 class="text-lg font-semibold text-base-content">{title}</h2>
					<p class="text-sm text-base-content/70">
						Match directory listing forms (general copy, media, socials, and acquisition fields). The extension
						uses this profile when filling submissions.
					</p>
				</div>
			{:else}
				<Dialog.Header class="flex-1 gap-1.5 pe-0 text-start">
					<Dialog.Title>{title}</Dialog.Title>
					<Dialog.Description class="text-sm text-base-content/70">
						Match directory listing forms (general copy, media, socials, and acquisition fields). The extension
						uses this profile when filling submissions.
					</Dialog.Description>
				</Dialog.Header>
			{/if}
			<div class="flex shrink-0 flex-wrap items-center justify-end gap-2">
				{#if !isInline && isDirectoryVariant && profileId && deleteBusinessProfileForModal}
					<Button
						type="button"
						variant="ghost"
						size="sm"
						class={destructiveGhostButtonClass}
						disabled={submitting}
						onclick={openDeleteVariantModal}
					>
						Delete variant
					</Button>
				{/if}
				{#if !isInline}
					<Button type="button" variant="ghost" size="sm" disabled={submitting} onclick={handleCancel}>
						Cancel
					</Button>
				{/if}
				<Button
					type="submit"
					form="business-profile-composer-form"
					size="sm"
					disabled={submitting}
				>
					{#if submitting}
						<AbstractIcon
							name={icons.LoaderCircle.name}
							class="mr-2 h-4 w-4 animate-spin"
							width="16"
							height="16"
						/>
						Saving…
					{:else}
						{isInline ? 'Save core details' : 'Save profile'}
					{/if}
				</Button>
			</div>
		</div>

		<form
			id="business-profile-composer-form"
			class="flex min-h-0 flex-col gap-4"
			onsubmit={(e) => void handleSubmit(e)}
		>
			<Tabs.Root bind:value={composer.formStateVm.activeTab} class="w-full">
				<Tabs.List
					class="inline-flex w-full flex-wrap gap-1 rounded-xl border-2 border-base-content/15 bg-base-200/60 p-1 shadow-sm !border-solid"
				>
					<Tabs.Trigger value="general" class={tabTriggerClass}>General</Tabs.Trigger>
					<Tabs.Trigger value="pricing" class={tabTriggerClass}>Pricing</Tabs.Trigger>
					<Tabs.Trigger value="discovery" class={tabTriggerClass}>Discovery</Tabs.Trigger>
					<Tabs.Trigger value="media" class={tabTriggerClass}>Media</Tabs.Trigger>
					<Tabs.Trigger value="socials" class={tabTriggerClass}>Socials</Tabs.Trigger>
					<Tabs.Trigger value="sell" class={tabTriggerClass}>Sell</Tabs.Trigger>
				</Tabs.List>

				<div
					class={cn(
						'mt-4 pr-1',
						isInline ? '' : 'max-h-[min(60vh,28rem)] overflow-y-auto'
					)}
				>
					<div hidden={composer.formStateVm.activeTab !== 'general'}>
						<div class="grid gap-3 sm:grid-cols-2">
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Product name</span>
								<input
									class={inputClasses('name')}
									type="text"
									bind:value={composer.formStateVm.name}
									required
									maxlength={200}
									disabled={submitting}
									aria-invalid={fieldInvalid('name')}
									aria-describedby={fieldErr('name') ? 'business-profile-name-error' : undefined}
								/>
								{#if fieldErr('name')}
									<p id="business-profile-name-error" class="text-xs text-error" role="alert">
										{fieldErr('name')}
									</p>
								{/if}
							</label>
							{#if publicUrlVm.showSection}
								<div class="form-control w-full gap-1 sm:col-span-2">
									<span class="text-sm font-medium text-base-content">Public product URL</span>
									<p class="text-xs text-base-content/60">
										{publicUrlVm.helperCopy}
									</p>
									<input
										class="input input-bordered input-disabled w-full font-mono text-sm"
										type="text"
										value={publicUrlVm.urlPreview ?? ''}
										disabled
										readonly
										tabindex={-1}
										aria-readonly="true"
									/>
									<div class="flex flex-wrap items-center gap-2 pt-0.5">
										{#if publicUrlVm.liveProductPageHref}
											<Button
												href={publicUrlVm.liveProductPageHref}
												variant="link"
												size="sm"
												class="h-auto min-h-0 px-0 text-xs"
												target="_blank"
												rel="noopener noreferrer"
											>
												View public page
											</Button>
										{/if}
										{#if publicUrlVm.submitWizardResumeHref}
											<Button
												href={publicUrlVm.submitWizardResumeHref}
												variant="link"
												size="sm"
												class="h-auto min-h-0 px-0 text-xs"
											>
												Edit public URL in launch wizard
											</Button>
										{/if}
									</div>
								</div>
							{:else}
								<label class="form-control w-full gap-1">
									<div class="flex items-baseline justify-between gap-2">
										<span class="text-sm font-medium text-base-content">Slug preview</span>
										{#if publicUrlVm.urlPreview}
											<span
												class="truncate font-mono text-xs text-base-content/55"
												title={publicUrlVm.urlPreview}
											>
												{publicUrlVm.urlPreview}
											</span>
										{/if}
									</div>
									<p class="text-xs text-base-content/60">
										{publicUrlVm.helperCopy}
									</p>
									<input
										class="input input-bordered input-disabled w-full font-mono text-sm"
										type="text"
										value={composer.directoryFormSlug}
										disabled
										readonly
										tabindex={-1}
										aria-readonly="true"
									/>
								</label>
							{/if}
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Website URL</span>
								<p class="text-xs text-base-content/60">
									Adds https:// on blur when the value looks like a URL.
								</p>
								<ProviderHttpUrlInput
									id="business-profile-website-url"
									class={cn('w-full', fieldInvalid('websiteUrl') && 'input-error')}
									placeholder="https://example.com"
									bind:value={composer.formStateVm.websiteUrl}
									disabled={submitting}
									onblur={normalizeWebsiteUrlOnBlur}
								/>
								{#if fieldErr('websiteUrl')}
									<p class="text-xs text-error" role="alert">{fieldErr('websiteUrl')}</p>
								{/if}
							</label>
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Tagline</span>
								<p class="text-xs text-base-content/60">
									Short hook for directory listing forms (max 80 characters on Uneed).
								</p>
								<input
									class={inputClasses('tagline')}
									type="text"
									bind:value={composer.formStateVm.tagline}
									maxlength={80}
									disabled={submitting}
									aria-invalid={fieldInvalid('tagline')}
								/>
								<p class="text-xs text-base-content/50">{composer.formStateVm.tagline.length}/80</p>
								{#if fieldErr('tagline')}
									<p class="text-xs text-error" role="alert">{fieldErr('tagline')}</p>
								{/if}
							</label>
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Pricing type (directories)</span>
								<p class="text-xs text-base-content/60">
									Used when OpenQuok autofills launch directory forms. Your public pricing table is on
									the Pricing tab.
								</p>
								<select
									class={cn('select select-bordered w-full', fieldInvalid('profileData.pricing_type') && 'select-error')}
									bind:value={composer.formStateVm.pricingType}
									disabled={submitting}
									aria-invalid={fieldInvalid('profileData.pricing_type')}
								>
									<option value="">Not set</option>
									{#each BUSINESS_PROFILE_PRICING_TYPES as pt (pt)}
										<option value={pt}>{pt}</option>
									{/each}
								</select>
								{#if fieldErr('profileData.pricing_type')}
									<p class="text-xs text-error" role="alert">{fieldErr('profileData.pricing_type')}</p>
								{/if}
							</label>
							<div
								class="flex items-center justify-between gap-3 rounded-lg border border-base-300/80 px-3 py-2"
							>
								<div class="min-w-0">
									<p class="text-sm font-medium text-base-content">Open source</p>
									<p class="text-xs text-base-content/60">Show repository link on directory forms.</p>
								</div>
								<Switch bind:checked={composer.formStateVm.isOpenSource} disabled={submitting} />
							</div>
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Repository URL</span>
								<p class="text-xs text-base-content/60">
									{#if composer.formStateVm.isOpenSource}
										Adds https:// on blur when the value looks like a URL.
									{:else}
										Enable open source to edit.
									{/if}
								</p>
								<ProviderHttpUrlInput
									id="business-profile-repository-url"
									class={cn('w-full', fieldInvalid('profileData.repository_url') && 'input-error')}
									placeholder="https://github.com/org/repo"
									bind:value={composer.formStateVm.repositoryUrl}
									disabled={submitting || !composer.formStateVm.isOpenSource}
									onblur={normalizeRepositoryUrlOnBlur}
								/>
								{#if fieldErr('profileData.repository_url')}
									<p class="text-xs text-error" role="alert">{fieldErr('profileData.repository_url')}</p>
								{/if}
							</label>
							<div class="form-control w-full gap-1 sm:col-span-2">
								<span class="text-sm font-medium text-base-content">Rich description</span>
								<RichHtmlField
									enableInlineImages={false}
									value={composer.formStateVm.description ?? ''}
									onChange={(html) => {
										composer.formStateVm.description = html;
									}}
									placeholder="Describe your product for directory listings…"
									class={cn('min-h-32', fieldInvalid('description') && 'ring-2 ring-error/60 rounded-md')}
								/>
								{#if fieldErr('description')}
									<p class="text-xs text-error" role="alert">{fieldErr('description')}</p>
								{/if}
							</div>
						</div>
					</div>
					<div hidden={composer.formStateVm.activeTab !== 'pricing'}>
						<BusinessProfilePricingPageEditor
							summary={composer.formStateVm.pricingPageSummary}
							sourceUrl={composer.formStateVm.pricingPageSourceUrl}
							plans={composer.formStateVm.pricingPagePlans}
							{submitting}
							fieldError={fieldErr}
							onSummaryChange={(value) => {
								composer.formStateVm.pricingPageSummary = value;
							}}
							onSourceUrlChange={(value) => {
								composer.formStateVm.pricingPageSourceUrl = value;
							}}
							onPlansChange={(value) => {
								composer.formStateVm.pricingPagePlans = value;
							}}
						/>
					</div>
					<div hidden={composer.formStateVm.activeTab !== 'discovery'}>
						<div class="grid gap-4 sm:grid-cols-2">
							<p class="text-sm text-base-content/70 sm:col-span-2">
								Discovery dimensions power directory search and filters. Sites that ask for generic keyword tags
								derive them from these lists when the extension autofills. Competitor or “similar product” fields are
								filled per directory when a form offers them. The first category is also used for single-category
								directories such as Uneed.
							</p>
							{#each [
								{
									label: 'Categories',
									hint: `Product type (max ${BUSINESS_PROFILE_MAX_CATEGORIES}). First entry is used for single-category directories.`,
									fieldKey: 'profileData.categories',
									legacyFieldKey: 'profileData.category',
									datalistId: 'business-profile-categories',
									items: composer.formStateVm.categories,
									input: composer.formStateVm.categoriesInput,
									max: BUSINESS_PROFILE_MAX_CATEGORIES,
									maxLen: 80,
									onAdd: addCategories,
									onRemove: removeCategoriesItem,
									setInput: (v: string) => (composer.formStateVm.categoriesInput = v)
								},
								{
									label: 'Use cases',
									hint: `How people use your product (max ${BUSINESS_PROFILE_MAX_USE_CASES})`,
									fieldKey: 'profileData.use_cases',
									items: composer.formStateVm.useCases,
									input: composer.formStateVm.useCasesInput,
									max: BUSINESS_PROFILE_MAX_USE_CASES,
									maxLen: 80,
									onAdd: addUseCases,
									onRemove: removeUseCase,
									setInput: (v: string) => (composer.formStateVm.useCasesInput = v)
								},
								{
									label: 'Target audiences',
									hint: `Who it is for (max ${BUSINESS_PROFILE_MAX_TARGET_AUDIENCES})`,
									fieldKey: 'profileData.target_audiences',
									items: composer.formStateVm.targetAudiences,
									input: composer.formStateVm.targetAudiencesInput,
									max: BUSINESS_PROFILE_MAX_TARGET_AUDIENCES,
									maxLen: 80,
									onAdd: addTargetAudience,
									onRemove: removeTargetAudience,
									setInput: (v: string) => (composer.formStateVm.targetAudiencesInput = v)
								},
								{
									label: 'Platforms',
									hint: `Where the product is available (max ${BUSINESS_PROFILE_MAX_PLATFORMS})`,
									fieldKey: 'profileData.platforms',
									items: composer.formStateVm.platforms,
									input: composer.formStateVm.platformsInput,
									max: BUSINESS_PROFILE_MAX_PLATFORMS,
									maxLen: 80,
									onAdd: addPlatform,
									onRemove: removePlatform,
									setInput: (v: string) => (composer.formStateVm.platformsInput = v),
									wide: true
								},
								{
									label: 'Tech stack',
									hint: `Technologies you built with (max ${BUSINESS_PROFILE_MAX_TECH_STACK})`,
									fieldKey: 'profileData.tech_stack',
									items: composer.formStateVm.techStack,
									input: composer.formStateVm.techStackInput,
									max: BUSINESS_PROFILE_MAX_TECH_STACK,
									maxLen: 80,
									onAdd: addTechStackItem,
									onRemove: removeTechStackItem,
									setInput: (v: string) => (composer.formStateVm.techStackInput = v),
									wide: true
								}
							] as row (row.fieldKey)}
								<div class={cn('form-control w-full gap-1', row.wide && 'sm:col-span-2')}>
									<span class="text-sm font-medium text-base-content">{row.label}</span>
									<p class="text-xs text-base-content/60">{row.hint}</p>
									{#if fieldErr(row.fieldKey) || ('legacyFieldKey' in row && row.legacyFieldKey && fieldErr(row.legacyFieldKey))}
										<p class="text-xs text-error" role="alert">
											{fieldErr(row.fieldKey) ??
												('legacyFieldKey' in row && row.legacyFieldKey
													? fieldErr(row.legacyFieldKey)
													: '')}
										</p>
									{/if}
									<div class="flex flex-wrap gap-2">
										{#each row.items as item (item)}
											<span class="badge badge-outline gap-1 pr-1">
												{item}
												<button
													type="button"
													class="rounded-full px-1 hover:bg-base-content/10"
													disabled={submitting}
													aria-label="Remove {row.label} {item}"
													onclick={() => row.onRemove(item)}
												>
													<AbstractIcon name={icons.X2.name} width="12" height="12" />
												</button>
											</span>
										{/each}
									</div>
									<div class="flex gap-2">
										<input
											class={cn(
												'input input-bordered input-sm min-w-0 flex-1',
												(fieldInvalid(row.fieldKey) ||
													('legacyFieldKey' in row &&
														row.legacyFieldKey &&
														fieldInvalid(row.legacyFieldKey))) &&
													'input-error'
											)}
											type="text"
											value={row.input}
											list={'datalistId' in row ? row.datalistId : undefined}
											oninput={(e) => row.setInput(e.currentTarget.value)}
											placeholder="Add {row.label.toLowerCase()}"
											maxlength={row.maxLen}
											disabled={submitting || row.items.length >= row.max}
											onkeydown={(e) => {
												if (e.key === 'Enter') {
													e.preventDefault();
													row.onAdd();
												}
											}}
										/>
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={submitting || row.items.length >= row.max}
											onclick={row.onAdd}
										>
											Add
										</Button>
									</div>
								</div>
							{/each}
							<datalist id="business-profile-categories">
								{#each COMMON_CATEGORIES as cat (cat)}
									<option value={cat}></option>
								{/each}
							</datalist>
						</div>
					</div>
					<div hidden={composer.formStateVm.activeTab !== 'media'}>
						<div class="grid gap-4 sm:grid-cols-2">
							<div class="sm:col-span-2">
								<p class="text-sm font-medium text-base-content">Logo</p>
								<p class="mb-2 text-xs text-base-content/60">
									Stored in your workspace media bucket{profileId ? '' : ' — save the profile once, then upload on save'}.
								</p>
								<BusinessProfileLogoUpload
									bind:this={logoUploadRef}
									value={composer.formStateVm.logoUrl}
									onChange={(path) => {
										composer.formStateVm.logoUrl = path;
									}}
									logoLabel={composer.formStateVm.logoLabel}
									onLogoLabelChange={(next) => {
										composer.formStateVm.logoLabel = next;
									}}
									disabled={submitting}
								/>
							</div>
							<label class="form-control w-full gap-1 sm:col-span-2">
								<span class="text-sm font-medium text-base-content">Launch video URL</span>
								<input
									class={inputClasses('profileData.launch_video_url')}
									type="url"
									bind:value={composer.formStateVm.launchVideoUrl}
									placeholder="https://"
									disabled={submitting}
									aria-invalid={fieldInvalid('profileData.launch_video_url')}
								/>
								{#if fieldErr('profileData.launch_video_url')}
									<p class="text-xs text-error" role="alert">{fieldErr('profileData.launch_video_url')}</p>
								{/if}
							</label>
							<div class="sm:col-span-2">
								<p class="text-sm font-medium text-base-content">Gallery</p>
								<BusinessProfileGalleryUpload
									bind:this={galleryUploadRef}
									urls={composer.formStateVm.galleryUrls}
									persistedPaths={composer.formStateVm.persistedGalleryPaths}
									labels={composer.formStateVm.galleryLabels}
									onChange={(paths) => {
										composer.formStateVm.galleryUrls = paths;
									}}
									onLabelsChange={(nextLabels) => {
										composer.formStateVm.galleryLabels = nextLabels;
									}}
									disabled={submitting}
								/>
							</div>
						</div>
					</div>
					<div hidden={composer.formStateVm.activeTab !== 'socials'}>
						<div class="space-y-3">
							<p class="text-xs text-base-content/60">
								Optional profile links for directory autofill. Adds https:// on blur when a value looks
								like a URL; save validates full https:// URLs.
							</p>
							<div class="grid gap-3 sm:grid-cols-2">
								<BusinessProfileSocialUrlField
									id="business-profile-social-x"
									label="X (Twitter)"
									bind:value={composer.formStateVm.socialX}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_x')}
									error={fieldErr('profileData.social_x')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-instagram"
									label="Instagram"
									bind:value={composer.formStateVm.socialInstagram}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_instagram')}
									error={fieldErr('profileData.social_instagram')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-linkedin"
									label="LinkedIn"
									bind:value={composer.formStateVm.socialLinkedin}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_linkedin')}
									error={fieldErr('profileData.social_linkedin')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-tiktok"
									label="TikTok"
									bind:value={composer.formStateVm.socialTiktok}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_tiktok')}
									error={fieldErr('profileData.social_tiktok')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-facebook"
									label="Facebook"
									bind:value={composer.formStateVm.socialFacebook}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_facebook')}
									error={fieldErr('profileData.social_facebook')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-youtube"
									label="YouTube"
									bind:value={composer.formStateVm.socialYoutube}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_youtube')}
									error={fieldErr('profileData.social_youtube')}
								/>
								<BusinessProfileSocialUrlField
									id="business-profile-social-bluesky"
									label="Bluesky"
									bind:value={composer.formStateVm.socialBluesky}
									disabled={submitting}
									invalid={fieldInvalid('profileData.social_bluesky')}
									error={fieldErr('profileData.social_bluesky')}
									wide
								/>
							</div>
						</div>
					</div>
					<div hidden={composer.formStateVm.activeTab !== 'sell'}>
						<div class="space-y-4">
							<div class="flex items-center justify-between gap-3 rounded-lg border border-base-300/80 px-3 py-2">
								<div>
									<p class="text-sm font-medium text-base-content">Listed for acquisition</p>
									<p class="text-xs text-base-content/60">Optional sell-side fields for marketplaces.</p>
								</div>
								<Switch bind:checked={composer.formStateVm.acquisitionListed} disabled={submitting} />
							</div>
							<div class="grid gap-3 sm:grid-cols-2">
								<label class="form-control w-full gap-1">
									<span class="text-sm font-medium text-base-content">Asking price (USD)</span>
									<input
										class="input input-bordered w-full"
										type="text"
										inputmode="decimal"
										bind:value={composer.formStateVm.askingPriceUsd}
										disabled={submitting}
									/>
								</label>
								<label class="form-control w-full gap-1">
									<span class="text-sm font-medium text-base-content">TTM revenue (USD)</span>
									<input
										class="input input-bordered w-full"
										type="text"
										inputmode="decimal"
										bind:value={composer.formStateVm.ttmRevenueUsd}
										disabled={submitting}
									/>
								</label>
								<label class="form-control w-full gap-1">
									<span class="text-sm font-medium text-base-content">
										Monthly recurring revenue (optional)
									</span>
									<p class="text-xs text-base-content/60">USD.</p>
									<input
										class="input input-bordered w-full"
										type="text"
										inputmode="decimal"
										bind:value={composer.formStateVm.monthlyRevenueUsd}
										disabled={submitting}
									/>
								</label>
								<label class="form-control w-full gap-1">
									<span class="text-sm font-medium text-base-content">TTM profit (USD)</span>
									<input
										class="input input-bordered w-full"
										type="text"
										inputmode="decimal"
										bind:value={composer.formStateVm.ttmProfitUsd}
										disabled={submitting}
									/>
								</label>
								<label class="form-control w-full gap-1 sm:col-span-2">
									<span class="text-sm font-medium text-base-content">Monthly profit (USD)</span>
									<input
										class="input input-bordered w-full"
										type="text"
										inputmode="decimal"
										bind:value={composer.formStateVm.monthlyProfitUsd}
										disabled={submitting}
									/>
								</label>
							</div>
							<label class="form-control w-full gap-1">
								<span class="text-sm font-medium text-base-content">Selling reason</span>
								<textarea
									class={cn(
										'textarea textarea-bordered w-full min-h-24',
										fieldInvalid('profileData.selling_reason') && 'textarea-error'
									)}
									bind:value={composer.formStateVm.sellingReason}
									disabled={submitting}
									placeholder="Why are you selling? (required when listed for acquisition)"
									aria-invalid={fieldInvalid('profileData.selling_reason')}
								></textarea>
								{#if fieldErr('profileData.selling_reason')}
									<p class="text-xs text-error" role="alert">{fieldErr('profileData.selling_reason')}</p>
								{/if}
							</label>
							<div class="space-y-2">
								<p class="text-sm font-medium text-base-content">Included assets</p>
								<div class="grid gap-2 sm:grid-cols-2">
									{#each BUSINESS_PROFILE_INCLUDED_ASSET_OPTIONS as option (option.slug)}
										<label class="flex cursor-pointer items-center gap-2 text-sm">
											<Checkbox
												checked={composer.formStateVm.includedAssets.includes(option.slug)}
												onCheckedChange={(checked) => {
													toggleIncludedAsset(option.slug, checked === true);
												}}
												disabled={submitting}
											/>
											{option.label}
										</label>
									{/each}
								</div>
							</div>
						</div>
					</div>
				</div>
			</Tabs.Root>
		</form>
{/snippet}

{#if isInline}
	<section
		class={cn(
			'flex flex-col gap-4 rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6',
			className
		)}
		data-testid="business-profile-composer-inline"
	>
		{@render composerPanel()}
	</section>
{:else}
	<Dialog.Root
		bind:open
		onOpenChange={(next) => {
			if (!next && submitting) {
				open = true;
				return;
			}
			if (!next) onCancel?.();
		}}
	>
		<Dialog.Content
			class="max-h-[min(90vh,840px)] max-w-[calc(100%-2rem)] gap-4 overflow-y-auto sm:max-w-4xl"
			showCloseButton={false}
		>
			{@render composerPanel()}
		</Dialog.Content>
	</Dialog.Root>
{/if}

{#if deleteVariantModalData}
	<ActionVerificationModal
		data={deleteVariantModalData}
		bind:open={deleteVariantModalOpen}
		executionFunction={executeDeleteVariant}
		buttonIconName={icons.Trash.name}
		buttonText="Delete variant"
		modalTitle="Delete directory variant"
		modalDescription={`Delete the ${deleteVariantModalData.displayLabel} tailored profile? Launches on this directory will use your main profile copy again.`}
		modalVerficationWithAnswer={false}
		confirmButtonVariant="red"
		onSuccess={() => {
			deleteVariantModalData = null;
		}}
	/>
{/if}
