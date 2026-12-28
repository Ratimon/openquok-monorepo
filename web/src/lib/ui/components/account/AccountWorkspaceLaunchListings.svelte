<script lang="ts">
	import { icons } from '$data/icons';
	import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import type {
		LaunchShowcaseWorkspaceEntryViewModel,
		LaunchShowcaseWorkspaceSettingsViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLiveProductHref,
		buildOwnerProductPreviewHref,
		isLaunchShowcaseListingPublic
	} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
	import { isLaunchShowcaseEntryDeletable } from '$lib/launch-showcase/utils/product/isLaunchShowcaseEntryDeletable';
	import {
		accountLaunchCheckoutHref,
		isLaunchListingResumable,
		listingNeedsLaunchCheckout,
		submitWizardResumeSearchParams
	} from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
	import type {
		DeleteWorkspaceEntryModalData,
		DeleteWorkspaceEntryModalResult
	} from '$lib/launch-showcase/utils/product/deleteWorkspaceEntryModal.types';
	import LaunchShowcaseListingRejectionNotice from '$lib/ui/components/launch-showcase/LaunchShowcaseListingRejectionNotice.svelte';
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { formatEntryWeeklyPostListsLabel } from '$lib/launch-showcase/utils/product/formatLaunchWeeklyPostLists';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	type ListingsVariant = 'default' | 'launchpad';

	type Props = {
		workspaceId: string | null;
		entries: readonly LaunchShowcaseWorkspaceEntryViewModel[];
		loading: boolean;
		workspaceLaunchSettings: LaunchShowcaseWorkspaceSettingsViewModel | null;
		variant?: ListingsVariant;
		launchesHref?: string;
		submitNewHref?: string;
		/** Empty state when chart demo lives in another workspace (products page only). */
		showChartDemoWorkspaceHint?: boolean;
		chartDemoWorkspaceName?: string | null;
		onSwitchToChartDemoWorkspace?: () => void | Promise<void>;
		submitLearnHref?: string;
	};

	let {
		workspaceId,
		entries,
		loading,
		workspaceLaunchSettings,
		variant = 'default',
		launchesHref,
		submitNewHref: submitNewHrefProp,
		showChartDemoWorkspaceHint = false,
		chartDemoWorkspaceName = null,
		onSwitchToChartDemoWorkspace,
		submitLearnHref
	}: Props = $props();

	const isLaunchpad = $derived(variant === 'launchpad');

	const accountProductsBase = $derived(route(`${getRootPathAccount()}/${getRootPathProducts()}`));
	const learnHref = $derived(submitLearnHref ?? url(route(getRootPathPublicSubmit())));
	const submitNewHref = $derived(
		submitNewHrefProp ?? url(route(`${getRootPathPublicSubmit()}/new`))
	);

	const sortedEntries = $derived.by(() => {
		if (!isLaunchpad) return entries;
		return [...entries].sort((a, b) => {
			const aFree = a.launchSku === 'free' ? 0 : 1;
			const bFree = b.launchSku === 'free' ? 0 : 1;
			if (aFree !== bFree) return aFree - bFree;
			const aLabel = (a.productName ?? a.slug).toLocaleLowerCase();
			const bLabel = (b.productName ?? b.slug).toLocaleLowerCase();
			return aLabel.localeCompare(bLabel);
		});
	});

	const hasFreeListingEntry = $derived(
		entries.some(
			(e) =>
				e.launchSku === 'free' ||
				(Boolean(workspaceLaunchSettings?.freeLaunchListingSlug) &&
					e.slug === workspaceLaunchSettings?.freeLaunchListingSlug)
		)
	);

	const showFreeSlotRow = $derived(
		isLaunchpad &&
			Boolean(workspaceLaunchSettings?.freeLaunchAvailable) &&
			!hasFreeListingEntry
	);

	const showAddPaidRow = $derived(
		isLaunchpad &&
			Boolean(workspaceLaunchSettings) &&
			(!workspaceLaunchSettings!.freeLaunchAvailable || entries.length > 0)
	);

	const showLaunchpadTable = $derived(
		isLaunchpad && Boolean(workspaceId) && !loading
	);

	let deleteModalOpen = $state(false);
	let entryToDelete = $state<DeleteWorkspaceEntryModalData | null>(null);

	function statusBadgeClass(status: LaunchShowcaseWorkspaceEntryViewModel['status']): string {
		switch (status) {
			case 'approved':
				return 'badge-success';
			case 'queued':
				return 'badge-info';
			case 'rejected':
				return 'badge-error';
			case 'unpublished':
				return 'badge-ghost';
			default:
				return 'badge-ghost';
		}
	}

	function planBadgeClass(sku: LaunchShowcaseWorkspaceEntryViewModel['launchSku']): string {
		switch (sku) {
			case 'free':
				return 'badge-ghost';
			case 'premium':
				return 'badge-primary';
			default:
				return 'badge-outline';
		}
	}

	function entryAddPostHref(slug: string): string {
		return url(route(`${accountProductsBase}/${slug}/add-post`));
	}

	function entryContinueLaunchHref(entry: LaunchShowcaseWorkspaceEntryViewModel): string {
		const qs = submitWizardResumeSearchParams({ entryId: entry.id });
		return url(route(`${getRootPathPublicSubmit()}/new${qs ? `?${qs}` : ''}`));
	}

	function entryShowCompleteCheckout(entry: LaunchShowcaseWorkspaceEntryViewModel): boolean {
		return listingNeedsLaunchCheckout(entry, workspaceLaunchSettings);
	}

	function entryPublicPageHref(entry: LaunchShowcaseWorkspaceEntryViewModel): string | null {
		if (!workspaceId) return null;
		const path = isLaunchShowcaseListingPublic(entry.status)
			? buildLiveProductHref(entry.slug)
			: buildOwnerProductPreviewHref(entry.slug, workspaceId);
		return absoluteUrl(url(path));
	}

	function entryPublicPageLabel(status: LaunchShowcaseWorkspaceEntryViewModel['status']): string {
		return isLaunchShowcaseListingPublic(status) ? 'View' : 'Preview';
	}

	function openDeleteEntryModal(entry: LaunchShowcaseWorkspaceEntryViewModel): void {
		entryToDelete = {
			entryId: entry.id,
			productName: entry.productName ?? 'Untitled',
			slug: entry.slug
		};
		deleteModalOpen = true;
	}

	async function executeDeleteWorkspaceEntry(
		data: unknown
	): Promise<DeleteWorkspaceEntryModalResult> {
		const payload = data as DeleteWorkspaceEntryModalData;
		if (!workspaceId) {
			return { success: false, message: 'Select a workspace first.' };
		}
		const result = await launchShowcaseOwnerPresenter.deleteWorkspaceEntry(
			workspaceId,
			payload.entryId
		);
		if (!result.ok) {
			return { success: false, message: result.error };
		}
		return {
			success: true,
			message: `Product listing "${payload.productName}" was deleted.`
		};
	}

	function handleDeleteEntrySuccess(): void {
		entryToDelete = null;
	}

	function entryWeeklyPostListsLabel(entry: LaunchShowcaseWorkspaceEntryViewModel): string {
		return formatEntryWeeklyPostListsLabel(entry, {
			creditBalance: workspaceLaunchSettings?.creditBalance
		});
	}
</script>

{#if !workspaceId}
	<p class="text-sm text-base-content/70">Select a workspace to see product listings.</p>
{:else if loading}
	<p class="flex items-center gap-2 text-sm text-base-content/70">
		<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
		Loading listings…
	</p>
{:else if showLaunchpadTable}
	<div class="overflow-x-auto">
		<table class="table table-sm">
			<thead>
				<tr>
					<th>Listing</th>
					<th>Plan</th>
					<th>Posts this week</th>
					<th>Status</th>
					<th class="text-end">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#if showFreeSlotRow}
					<tr class="bg-base-200/40">
						<td>
							<span class="font-medium text-base-content">Free listing</span>
							<span class="mt-0.5 block text-xs text-base-content/60">Available</span>
						</td>
						<td><span class="badge badge-sm badge-ghost">Free</span></td>
						<td><span class="text-sm text-base-content/55">—</span></td>
						<td><span class="text-sm text-base-content/55">—</span></td>
						<td class="text-end">
							<Button href={submitNewHref} variant="primary" size="sm">
								Start free launch
							</Button>
						</td>
					</tr>
				{/if}

				{#each sortedEntries as entry (entry.id)}
					<tr>
						<td>
							<span class="font-medium">{entry.productName ?? 'Untitled'}</span>
							<code class="mt-0.5 block text-xs text-base-content/55">{entry.slug}</code>
						</td>
						<td>
							<span class="badge badge-sm {planBadgeClass(entry.launchSku)} capitalize">
								{entry.launchSku}
							</span>
							{#if entry.targetLaunchSku && entry.targetLaunchSku !== entry.launchSku}
								<span class="mt-0.5 block text-xs text-base-content/55">
									→ {entry.targetLaunchSku}
								</span>
							{/if}
						</td>
						<td class="tabular-nums text-sm">{entryWeeklyPostListsLabel(entry)}</td>
						<td class="align-top">
							<span class="badge badge-sm {statusBadgeClass(entry.status)}">{entry.status}</span>
							{#if entry.status === 'rejected' && entry.lastRejectionReason}
								<LaunchShowcaseListingRejectionNotice
									reason={entry.lastRejectionReason}
									variant="inline"
								/>
							{/if}
						</td>
						<td class="text-end">
							<div class="flex flex-wrap justify-end gap-2">
								{#if isLaunchListingResumable(entry.status)}
									<Button href={entryContinueLaunchHref(entry)} variant="primary" size="sm">
										Continue
									</Button>
									{#if entryShowCompleteCheckout(entry)}
										<Button
											href={url(accountLaunchCheckoutHref(entry.id))}
											variant="outline"
											size="sm"
										>
											Checkout
										</Button>
									{/if}
								{:else if isLaunchShowcaseEntryAcceptingPosts(entry.status)}
									<Button href={entryAddPostHref(entry.slug)} variant="outline" size="sm">
										Add post
									</Button>
								{/if}
								<Button
									href={url(route(`${accountProductsBase}/${entry.slug}`))}
									variant="ghost"
									size="sm"
								>
									Manage
								</Button>
								{#if entryPublicPageHref(entry)}
									<Button
										href={entryPublicPageHref(entry)}
										variant="outline"
										size="sm"
										target="_blank"
										rel="noopener noreferrer"
									>
										{entryPublicPageLabel(entry.status)}
									</Button>
								{/if}
							</div>
						</td>
					</tr>
				{/each}

				{#if showAddPaidRow}
					<tr class="bg-base-200/25">
						<td>
							<span class="font-medium text-base-content">Add another listing</span>
							<span class="mt-0.5 block text-xs text-base-content/60">Standard or Premium</span>
						</td>
						<td><span class="text-sm text-base-content/55">Paid</span></td>
						<td><span class="text-sm text-base-content/55">—</span></td>
						<td><span class="text-sm text-base-content/55">—</span></td>
						<td class="text-end">
							<div class="flex flex-wrap justify-end gap-2">
								<Button href={submitNewHref} variant="primary" size="sm">Start Paid Launch</Button>
								{#if launchesHref}
									<Button href={launchesHref} variant="outline" size="sm">Compare plans</Button>
								{/if}
							</div>
						</td>
					</tr>
				{/if}
			</tbody>
		</table>
	</div>
{:else if entries.length === 0}
	<div class="rounded-lg border border-dashed border-base-300 px-4 py-10 text-center">
		<p class="text-sm text-base-content/70">No product listed in this workspace yet.</p>
		{#if showChartDemoWorkspaceHint && chartDemoWorkspaceName && onSwitchToChartDemoWorkspace}
			<p class="mx-auto mt-3 max-w-md text-sm text-base-content/70">
				Local dev may seed listings under <strong class="font-medium text-base-content"
					>{chartDemoWorkspaceName}</strong
				>. Switch workspace in the header or launch your first product.
			</p>
			<Button type="button" variant="primary" class="mt-4" onclick={() => void onSwitchToChartDemoWorkspace()}>
				Switch workspace
			</Button>
		{:else}
			<Button href={learnHref} variant="outline" class="mt-4">Learn how to submit</Button>
		{/if}
	</div>
{:else}
	<div class="overflow-x-auto">
		<table class="table table-sm">
			<thead>
				<tr>
					<th>Product</th>
					<th>Slug</th>
					<th>Plan</th>
					<th>Posts this week</th>
					<th>Status</th>
					<th class="text-end">Actions</th>
				</tr>
			</thead>
			<tbody>
				{#each entries as entry (entry.id)}
					<tr>
						<td class="font-medium">{entry.productName ?? 'Untitled'}</td>
						<td><code class="text-xs">{entry.slug}</code></td>
						<td class="capitalize">
							{entry.launchSku}
							{#if entry.targetLaunchSku && entry.targetLaunchSku !== entry.launchSku}
								<span class="block text-xs font-normal text-base-content/60">
									Selected: {entry.targetLaunchSku}
								</span>
							{/if}
						</td>
						<td class="tabular-nums text-sm">{entryWeeklyPostListsLabel(entry)}</td>
						<td class="align-top">
							<span class="badge badge-sm {statusBadgeClass(entry.status)}">{entry.status}</span>
							{#if entry.status === 'rejected' && entry.lastRejectionReason}
								<LaunchShowcaseListingRejectionNotice
									reason={entry.lastRejectionReason}
									variant="inline"
								/>
							{/if}
						</td>
						<td class="text-end">
							<div class="flex flex-wrap justify-end gap-2">
								{#if isLaunchListingResumable(entry.status)}
									<Button href={entryContinueLaunchHref(entry)} variant="primary" size="sm">
										Continue launch
									</Button>
									{#if entryShowCompleteCheckout(entry)}
										<Button
											href={url(accountLaunchCheckoutHref(entry.id))}
											variant="outline"
											size="sm"
										>
											Complete checkout
										</Button>
									{/if}
								{:else if isLaunchShowcaseEntryAcceptingPosts(entry.status)}
									<Button href={entryAddPostHref(entry.slug)} variant="primary" size="sm">
										Add post
									</Button>
								{/if}
								<Button
									href={url(route(`${accountProductsBase}/${entry.slug}`))}
									variant="ghost"
									size="sm"
								>
									Manage
								</Button>
								{#if entryPublicPageHref(entry)}
									<Button
										href={entryPublicPageHref(entry)}
										variant="outline"
										size="sm"
										target="_blank"
										rel="noopener noreferrer"
									>
										{entryPublicPageLabel(entry.status) === 'View'
											? 'View page'
											: 'Preview product'}
									</Button>
								{/if}
								{#if isLaunchShowcaseEntryDeletable(entry.status)}
									<Button
										type="button"
										variant="red"
										size="sm"
										class="gap-1 px-2"
										aria-label={`Delete ${entry.productName ?? entry.slug}`}
										onclick={() => openDeleteEntryModal(entry)}
									>
										<AbstractIcon
											name={icons.Trash.name}
											class="size-4"
											width="16"
											height="16"
										/>
									</Button>
								{/if}
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}

{#if entryToDelete}
	<ActionVerificationModal
		data={entryToDelete}
		bind:open={deleteModalOpen}
		executionFunction={executeDeleteWorkspaceEntry}
		buttonIconName={icons.Trash.name}
		buttonText="Delete product"
		modalTitle="Delete product listing"
		modalDescription={`Permanently delete "${entryToDelete.productName}" (${entryToDelete.slug})? Showcase posts and preview links for this page will be removed. Your business profile is kept.`}
		modalVerficationWithAnswer={false}
		confirmButtonVariant="red"
		onSuccess={handleDeleteEntrySuccess}
	/>
{/if}