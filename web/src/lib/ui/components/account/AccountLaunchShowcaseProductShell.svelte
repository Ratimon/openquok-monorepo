<script lang="ts">
	import type { Snippet } from 'svelte';

	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import { icons } from '$data/icons';
	import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import type {
		LaunchShowcaseEntryStatus,
		LaunchShowcaseWorkspaceEntryViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLiveProductHref,
		buildOwnerProductPreviewHref,
		isLaunchShowcaseListingPublic
	} from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import LaunchShowcaseSharePreviewCard from '$lib/ui/components/launch-showcase/LaunchShowcaseSharePreviewCard.svelte';
	import * as Dialog from '$lib/ui/dialog';
	import { absoluteUrl, route, url } from '$lib/utils/path';

	export type AccountLaunchShowcaseSection =
		| 'overview'
		| 'core-details'
		| 'badge'
		| 'changelog'
		| 'faq'
		| 'updates'
		| 'history';

	type Props = {
		listingSlug: string;
		productName: string;
		entries: LaunchShowcaseWorkspaceEntryViewModel[];
		organizationId: string;
		entryId: string | undefined;
		entryStatus: LaunchShowcaseEntryStatus | undefined;
		children: Snippet;
	};

	let { listingSlug, productName, entries, organizationId, entryId, entryStatus, children }: Props =
		$props();

	const publicPageHref = $derived.by(() => {
		if (!entryStatus) return null;
		const path = isLaunchShowcaseListingPublic(entryStatus)
			? buildLiveProductHref(listingSlug)
			: buildOwnerProductPreviewHref(listingSlug, organizationId);
		return absoluteUrl(url(path));
	});

	const publicPageLabel = $derived(
		entryStatus && isLaunchShowcaseListingPublic(entryStatus)
			? 'View public page'
			: 'Preview your product'
	);

	const accountProductsBase = route(`${getRootPathAccount()}/${getRootPathProducts()}`);
	const listHref = url(accountProductsBase);
	let switchOpen = $state(false);

	const nav: { id: AccountLaunchShowcaseSection; label: string; segment: string }[] = [
		{ id: 'overview', label: 'Overview', segment: '' },
		{ id: 'core-details', label: 'Core details', segment: 'core-details' },
		{ id: 'badge', label: 'Badge', segment: 'badge' },
		{ id: 'changelog', label: 'Changelog', segment: 'changelog' },
		{ id: 'faq', label: 'FAQ', segment: 'faq' },
		{ id: 'updates', label: 'Product updates', segment: 'updates' },
		{ id: 'history', label: 'Post history', segment: 'history' }
	];

	const activeSection = $derived.by((): AccountLaunchShowcaseSection => {
		const path = page.url.pathname;
		if (path.includes('/core-details')) return 'core-details';
		if (path.includes('/badge')) return 'badge';
		if (path.includes('/changelog')) return 'changelog';
		if (path.includes('/faq')) return 'faq';
		if (path.includes('/updates')) return 'updates';
		if (path.includes('/history')) return 'history';
		return 'overview';
	});

	function sectionHref(slug: string, segment: string): string {
		const base = `${accountProductsBase}/${slug}`;
		return url(segment ? `${base}/${segment}` : base);
	}

	function switchToEntry(entry: LaunchShowcaseWorkspaceEntryViewModel) {
		const segment = nav.find((item) => item.id === activeSection)?.segment ?? '';
		switchOpen = false;
		void goto(sectionHref(entry.slug, segment));
	}
</script>

<div class="grid gap-6 lg:grid-cols-[220px_1fr]">
	<aside
		class="rounded-xl border border-base-300 bg-base-200 p-4 text-base-content shadow-sm"
		aria-label="Listing manager"
	>
		<div class="mb-4">
			<p class="text-xs font-semibold uppercase tracking-wide text-base-content/70">Listing</p>
			<p class="mt-1 font-semibold leading-snug">{productName}</p>
			<code class="mt-1 block text-xs text-base-content/70">{listingSlug}</code>
		</div>
		<Button type="button" variant="outline" size="sm" class="mb-4 w-full" onclick={() => (switchOpen = true)}>
			Switch product
		</Button>
		<nav class="flex flex-col gap-1">
			{#each nav as item (item.id)}
				<a
					href={sectionHref(listingSlug, item.segment)}
					class="rounded-lg px-3 py-2 text-sm font-medium transition-colors {activeSection === item.id
						? 'bg-primary text-primary-content'
						: 'text-base-content hover:bg-base-300/60'}"
					aria-current={activeSection === item.id ? 'page' : undefined}
				>
					{item.label}
				</a>
			{/each}
		</nav>
		{#if entryId && entryStatus}
			<LaunchShowcaseSharePreviewCard
				{organizationId}
				{entryId}
				{entryStatus}
				variant="sidebar"
			/>
		{/if}
		<div class="mt-6 flex flex-col gap-2">
			<Button href={listHref} variant="ghost" size="sm" class="justify-start gap-1.5">
				<AbstractIcon name={icons.ArrowLeft.name} class="size-4" width="16" height="16" />
				All listings
			</Button>
			{#if publicPageHref}
				<Button
					href={publicPageHref}
					variant="ghost"
					size="sm"
					target="_blank"
					rel="noopener noreferrer"
				>
					{publicPageLabel}
				</Button>
			{/if}
		</div>
	</aside>

	<div class="min-w-0 rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-6">
		{@render children()}
	</div>
</div>

<Dialog.Root bind:open={switchOpen}>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title>Switch product</Dialog.Title>
			<Dialog.Description>Open the same manager section for another product listing.</Dialog.Description>
		</Dialog.Header>
		<ul class="mt-4 flex max-h-72 flex-col gap-2 overflow-y-auto">
			{#each entries as entry (entry.id)}
				<li>
					<button
						type="button"
						class="flex w-full flex-col rounded-lg border border-base-300 px-3 py-2 text-left hover:bg-base-200/80 {entry.slug ===
						listingSlug
							? 'ring-2 ring-primary/40'
							: ''}"
						onclick={() => switchToEntry(entry)}
					>
						<span class="font-medium">{entry.productName ?? 'Untitled'}</span>
						<span class="text-xs text-base-content/60">{entry.slug}</span>
					</button>
				</li>
			{/each}
		</ul>
	</Dialog.Content>
</Dialog.Root>