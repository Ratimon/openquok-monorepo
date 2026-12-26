<script lang="ts">
	import { icons } from '$data/icons';
	import {
		getRootPathAccount,
		getRootPathProducts,
		protectedAccountProductsPagePresenter
	} from '$lib/area-protected';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { accountLaunchesHref } from '$lib/launch-showcase/utils/submit/freeLaunchSkuGating';
	import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLiveProductHref,
		buildOwnerProductPreviewHref,
		isLaunchShowcaseListingPublic
	} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import {
		LOCAL_CHART_DEMO_LISTING_SLUG,
		LOCAL_CHART_DEMO_ORG_ID
	} from '$lib/launch-showcase/constants/localChartDemoWorkspace';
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
	import ActionVerificationModal from '$lib/ui/modals/ActionVerificationModal.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import AccountStatsRadialGrid from '$lib/ui/components/home/AccountStatsRadialGrid.svelte';
	import { buildLaunchWorkspaceStatsRadialItems } from '$lib/launch-showcase/utils/product/launchWorkspaceStatsRadials';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	const pagePresenter = protectedAccountProductsPagePresenter;

	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const workspaceName = $derived(
		workspaceSettingsPresenter.workspacesVm.find((w) => w.id === workspaceId)?.name?.trim() ??
			null
	);
	const workspaceTitleLabel = $derived(workspaceName ?? 'this workspace');
	const workspaceHeaderTitle = $derived(`${workspaceTitleLabel}'s all products`);
	/** White chip on the page label; workspace name stays plain (same chip as `/account` “My Dashboard”). */
	const workspaceTitleSegments = $derived([
		{ text: `${workspaceTitleLabel}'s `, style: 'plain' as const },
		{ text: 'all products', style: 'sticker' as const }
	]);
	const workspacesVm = $derived(workspaceSettingsPresenter.workspacesVm);
	const entries = $derived(pagePresenter.entriesVm);
	const productCount = $derived(entries.length);
	const loading = $derived(pagePresenter.loading);
	const chartDemoWorkspace = $derived(
		workspacesVm.find((w) => w.id === LOCAL_CHART_DEMO_ORG_ID) ?? null
	);
	const showChartDemoWorkspaceHint = $derived(
		Boolean(
			chartDemoWorkspace &&
				workspaceId &&
				chartDemoWorkspace.id !== workspaceId &&
				!loading &&
				entries.length === 0
		)
	);

	async function switchToChartDemoWorkspace(): Promise<void> {
		if (!chartDemoWorkspace) return;
		await workspaceSettingsPresenter.switchWorkspace(chartDemoWorkspace.id);
	}

	const accountProductsBase = route(`${getRootPathAccount()}/${getRootPathProducts()}`);
	const submitHref = url(route(getRootPathPublicSubmit()));
	const submitNewHref = url(route(`${getRootPathPublicSubmit()}/new`));
	const launchesHref = url(accountLaunchesHref());
	const workspaceLaunchSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const showFreeLaunchUpgradeHint = $derived(
		Boolean(workspaceId && workspaceLaunchSettings && !workspaceLaunchSettings.freeLaunchAvailable)
	);

	const launchStatsRadials = $derived.by(() => {
		if (!workspaceLaunchSettings) return [];
		return buildLaunchWorkspaceStatsRadialItems(workspaceLaunchSettings, entries);
	});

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

	$effect(() => {
		void workspaceId;
		pagePresenter.syncWorkspaceEntries();
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId) return;
		void launchShowcaseOwnerPresenter.loadWorkspaceSettings(orgId);
	});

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

	function entryPublicPageHref(entry: LaunchShowcaseWorkspaceEntryViewModel): string | null {
		if (!workspaceId) return null;
		const path = isLaunchShowcaseListingPublic(entry.status)
			? buildLiveProductHref(entry.slug)
			: buildOwnerProductPreviewHref(entry.slug, workspaceId);
		return absoluteUrl(url(path));
	}

	function entryPublicPageLabel(status: LaunchShowcaseWorkspaceEntryViewModel['status']): string {
		return isLaunchShowcaseListingPublic(status) ? 'View page' : 'Preview your product';
	}

	let deleteModalOpen = $state(false);
	let entryToDelete = $state<DeleteWorkspaceEntryModalData | null>(null);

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
</script>

<AccountAreaPageHeaderSync
	title={workspaceHeaderTitle}
	titleStyledSegments={workspaceTitleSegments}
	currentPageLabel="My products"
	headingId="account-products-heading"
	description="Each product listing is one public Launchpad page. Launch product for your new page with backlink. Add showcased social posts from an existing listing."
/>

<div class="space-y-6 rounded-lg border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="min-w-0 space-y-1">
			<h2 class="text-lg font-bold tracking-tight text-base-content sm:text-xl">
				My Products ({productCount})
			</h2>
			<p class="max-w-2xl text-sm text-base-content/70">
				<span class="font-medium text-base-content">Launch product</span> opens a new public page at a unique slug.
				To showcase another social post on an existing page, use
				<span class="font-medium text-base-content">Add post</span> on that listing.
			</p>
		</div>
		<Button href={submitNewHref} variant="primary" class="shrink-0 gap-1.5">
			<AbstractIcon name={icons.Plus.name} class="size-4" width="16" height="16" />
			Launch product
		</Button>
	</div>

	{#if showFreeLaunchUpgradeHint}
		<div class="rounded-lg border border-warning/35 bg-warning/10 px-4 py-3 text-sm text-base-content/85">
			<p>
				This workspace already used its one <span class="font-medium text-base-content">free queue</span>
				listing. Additional product pages need
				<span class="font-medium text-base-content">Standard</span> or
				<span class="font-medium text-base-content">Premium</span> on the submit form, or credits from
				<InternalLink href={launchesHref} class="link link-primary font-medium">
					Buy launch & credits
				</InternalLink>.
			</p>
		</div>
	{/if}

	{#if workspaceId && workspaceLaunchSettings && !loading}
		<AccountStatsRadialGrid items={launchStatsRadials} />
	{/if}

	{#if !workspaceId}
		<p class="text-sm text-base-content/70">Select a workspace to see product listings.</p>
	{:else if loading}
		<p class="flex items-center gap-2 text-sm text-base-content/70">
			<AbstractIcon name={icons.LoaderCircle.name} class="size-4 animate-spin" width="16" height="16" />
			Loading listings…
		</p>
	{:else if entries.length === 0}
		<div class="rounded-lg border border-dashed border-base-300 px-4 py-10 text-center">
			<p class="text-sm text-base-content/70">
				No product listed in this workspace yet.
			</p>
			{#if showChartDemoWorkspaceHint && chartDemoWorkspace}
				<p class="mx-auto mt-3 max-w-md text-sm text-base-content/70">
					Local dev seeds <code class="text-xs">{LOCAL_CHART_DEMO_LISTING_SLUG}</code> under
					<strong class="font-medium text-base-content">{chartDemoWorkspace.name}</strong> — not your
					default workspace. Switch workspace in the header, or open the public page at
					<code class="text-xs">/products/{LOCAL_CHART_DEMO_LISTING_SLUG}</code>.
				</p>
				<Button type="button" variant="primary" class="mt-4" onclick={() => void switchToChartDemoWorkspace()}>
					Switch to chart demo workspace
				</Button>
			{:else}
				<Button href={submitHref} variant="outline" class="mt-4">Learn how to submit</Button>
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
							<td>
								<span class="badge badge-sm {statusBadgeClass(entry.status)}">{entry.status}</span>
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
											{entryPublicPageLabel(entry.status)}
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
</div>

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