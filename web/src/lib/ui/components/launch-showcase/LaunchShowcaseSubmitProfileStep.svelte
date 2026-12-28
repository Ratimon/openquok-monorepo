<script lang="ts">
	import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';
	import type { LaunchShowcaseSku, LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import { getRootPathAccount } from '$lib/area-protected';
	import { formatBusinessProfileCompactLabel } from '$lib/auto-launch/utils/formatBusinessProfileCompactLabel';
	import { isPaidLaunchSku } from '$lib/launch-showcase/utils/submit/submitLaunchListingSku';
	import { SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL } from '$lib/launch-showcase/utils/submit/submitLaunchWizardCopy';
	import BusinessProfilePickerModal from '$lib/ui/components/auto-launch/BusinessProfilePickerModal.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { route } from '$lib/utils/path';

	type ProfileSourceMode = 'existing' | 'new' | null;

	type IneligibleRow = {
		profile: AutoLaunchProductProfileDto;
		entry: LaunchShowcaseWorkspaceEntryViewModel;
	};

	type Props = {
		submitStep4ListingActionHint: string;
		listingSlug: string;
		formDisabled: boolean;
		slugCheckStatus: 'idle' | 'checking' | 'available' | 'taken';
		launchSku: LaunchShowcaseSku;
		wizardListingEntry: LaunchShowcaseWorkspaceEntryViewModel | null;
		freeLaunchSkuSelectable: boolean;
		launchesManageHref: string;
		accountProductsHref: string;
		listingBlocked: { slug: string; status: LaunchShowcaseWorkspaceEntryViewModel['status'] } | null;
		listingManageHref: string;
		listingAddPostHref: string | null;
		profilesLoading: boolean;
		deemphasizeCreateNewProfile: boolean;
		profileSourceMode: ProfileSourceMode;
		mainProfiles: AutoLaunchProductProfileDto[];
		eligibleMainProfiles: AutoLaunchProductProfileDto[];
		ineligibleMainProfiles: IneligibleRow[];
		selectedProfileId: string;
		selectedProfileCompactLabel: string;
		selectedProfile: AutoLaunchProductProfileDto | null;
		submitPrimaryActionLabel: string;
		profilePickerOpen: boolean;
		onListingSlugInput: (value: string) => void;
		onLaunchSkuChange: (sku: LaunchShowcaseSku) => void;
		onOpenCreateProfile: () => void;
		onOpenProfilePicker: () => void;
		onApplyExistingProfile: (profileId: string) => void;
		onOpenEditSelectedProfile: () => void;
		manageListingHrefForSlug: (slug: string) => string;
		addPostHrefForEntrySlug: (slug: string) => string;
	};

	let {
		submitStep4ListingActionHint,
		listingSlug,
		formDisabled,
		slugCheckStatus,
		launchSku,
		wizardListingEntry,
		freeLaunchSkuSelectable,
		launchesManageHref,
		accountProductsHref,
		listingBlocked,
		listingManageHref,
		listingAddPostHref,
		profilesLoading,
		deemphasizeCreateNewProfile,
		profileSourceMode,
		mainProfiles,
		eligibleMainProfiles,
		ineligibleMainProfiles,
		selectedProfileId,
		selectedProfileCompactLabel,
		selectedProfile,
		submitPrimaryActionLabel,
		profilePickerOpen = $bindable(),
		onListingSlugInput,
		onLaunchSkuChange,
		onOpenCreateProfile,
		onOpenProfilePicker,
		onApplyExistingProfile,
		onOpenEditSelectedProfile,
		manageListingHrefForSlug,
		addPostHrefForEntrySlug
	}: Props = $props();
</script>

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
				oninput={(e) => onListingSlugInput(e.currentTarget.value)}
			/>
			<span class="label-text-alt text-base-content/60">
				Public page: <code class="text-xs">/products/{listingSlug || 'your-slug'}</code>
			</span>
			{#if slugCheckStatus === 'checking'}
				<span class="label-text-alt text-base-content/50">Checking slug…</span>
			{:else if slugCheckStatus === 'taken'}
				<span class="label-text-alt text-error">This slug is already taken. Pick another.</span>
			{:else if slugCheckStatus === 'available' && listingSlug.trim()}
				<span class="label-text-alt text-success">This URL is available.</span>
			{/if}
		</label>
		<label class="form-control w-full">
			<span class="label-text font-medium">Selected launch plan</span>
			<select
				class="select select-bordered w-full"
				value={launchSku}
				disabled={formDisabled}
				onchange={(e) => onLaunchSkuChange(e.currentTarget.value as LaunchShowcaseSku)}
			>
				<option value="free" disabled={!freeLaunchSkuSelectable}>
					Free queue{freeLaunchSkuSelectable ? '' : ' (used in this workspace)'}
				</option>
				<option value="standard">Standard ($19)</option>
				<option value="premium">Premium ($59)</option>
			</select>
			{#if wizardListingEntry}
				<span class="label-text-alt text-base-content/65">
					Listing tier on file:
					<span class="capitalize font-medium text-base-content">{wizardListingEntry.launchSku}</span>
					{#if wizardListingEntry.launchSku !== launchSku && (launchSku === 'standard' || launchSku === 'premium')}
						— checkout applies <span class="capitalize">{launchSku}</span> when you continue.
					{:else if isPaidLaunchSku(wizardListingEntry.launchSku) && launchSku === 'free'}
						— you have a paid launch on this listing; submitting as Free would not use it.
					{/if}
				</span>
			{/if}
			{#if !freeLaunchSkuSelectable}
				<span class="label-text-alt text-base-content/65">
					Your workspace already used its one free listing. Pick Standard or Premium, or
					<InternalLink href={launchesManageHref} class="link link-primary">manage launches</InternalLink>
					to buy credits.
				</span>
			{/if}
		</label>
	</div>

	<div class="rounded-xl border border-base-300 bg-base-100 p-4 sm:p-6">
		<h2 class="text-lg font-semibold text-base-content">Link business profile</h2>
		<p class="mt-1 text-sm text-base-content/70">
			Each main business profile powers one public product page at
			<code class="text-xs">/products/{listingSlug.trim() || 'your-slug'}</code>. This wizard opens that page—not
			another post on an existing listing.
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
						deemphasizeCreateNewProfile && profileSourceMode !== 'new' && 'border-base-300/80 bg-base-200/20'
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
							Only when this launch is a separate company or product—not another social post on a page you already
							listed.
						{:else}
							Open the business profile editor with name, tagline, site, and discovery fields for this launch.
						{/if}
					</p>
					<Button
						type="button"
						variant={deemphasizeCreateNewProfile ? 'outline' : 'primary'}
						class="mt-4 w-full"
						onclick={onOpenCreateProfile}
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
							Every saved profile is already tied to a product listing. Add posts from Account → Products or create a
							profile for another brand.
						</p>
					{:else}
						<Button
							type="button"
							variant={deemphasizeCreateNewProfile ? 'primary' : 'outline'}
							class="mt-4 w-full"
							disabled={formDisabled}
							onclick={onOpenProfilePicker}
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
						These profiles already have a product page. Manage them or add another post instead of selecting them here.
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
									<InternalLink href={manageListingHrefForSlug(entry.slug)} class="text-primary text-xs font-medium">
										Manage
									</InternalLink>
									{#if entry.status === 'approved'}
										<InternalLink href={addPostHrefForEntrySlug(entry.slug)} class="text-primary text-xs font-medium">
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
				onSelect={onApplyExistingProfile}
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
						onclick={onOpenEditSelectedProfile}
					>
						Edit business profile
					</Button>
				</div>
			{:else if profileSourceMode === 'new' && !selectedProfileId}
				<p class="mt-6 text-sm text-base-content/65">
					Open <strong class="font-medium text-base-content">Create new profile</strong>, fill the form, and click
					<strong class="font-medium text-base-content">Save profile</strong> (slug not required). Then use
					<strong class="font-medium text-base-content">{SUBMIT_WIZARD_SAVE_DRAFT_BUTTON_LABEL}</strong> or
					<strong class="font-medium text-base-content">{submitPrimaryActionLabel}</strong> below. Closing the editor
					without saving does not keep your answers.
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