<script lang="ts">
	import { goto } from '$app/navigation';

	import {
		getRootPathPublicProducts,
		getRootPathPublicProductsCategories,
		getRootPathPublicProductsCategory,
		getRootPathPublicProductsTag
	} from '$lib/area-public/constants/getRootPathPublicProducts';
	import type {
		LaunchProductsHubCategorySidebarViewModel,
		LaunchProductsHubFilters,
		LaunchShowcaseProductTagViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { LAUNCH_PRODUCTS_HUB_SORT_OPTIONS } from '$lib/launch-showcase/constants/launchProductsHubSortOptions';
	import { buildLaunchProductsHubNavigationUrl } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubNavigationUrl';
	import { PUBLIC_LAUNCH_PRODUCTS_HUB } from '$lib/launch-showcase/constants/launchProductsHub';
	import { route, url } from '$lib/utils/path';

	import { cn } from '$lib/ui/helpers/common';

	import PublicHubSearchBar from '$lib/ui/templates/public-hub/PublicHubSearchBar.svelte';

	type Props = {
		filtersVm: LaunchProductsHubFilters;
		categoriesVm: LaunchProductsHubCategorySidebarViewModel[];
		tagsVm: LaunchShowcaseProductTagViewModel[];
		totalApprovedCount: number;
		class?: string;
	};

	let {
		filtersVm,
		categoriesVm,
		tagsVm,
		totalApprovedCount,
		class: className = ''
	}: Props = $props();

	let searchDraft = $state('');

	$effect(() => {
		searchDraft = filtersVm.search ?? '';
	});

	const activeTagSlug = $derived(
		filtersVm.tags?.length === 1 ? (filtersVm.tags[0]?.trim() ?? null) : null
	);

	const allProductsActive = $derived(!filtersVm.category && !activeTagSlug);

	const topTags = $derived(
		[...tagsVm].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, 12)
	);

	function navigate(overrides: Partial<LaunchProductsHubFilters>) {
		const href = buildLaunchProductsHubNavigationUrl(filtersVm, overrides);
		void goto(href, { keepFocus: true, noScroll: true });
	}

	function applySearch() {
		const term = searchDraft.trim();
		navigate({ search: term || undefined });
	}

	const panelShell =
		'rounded-xl border-2 border-base-content/15 bg-base-100 p-3.5 shadow-sm';
	const sectionDivider = 'border-t border-base-content/10 pt-4';
	const sectionTitle = 'text-xs font-semibold uppercase tracking-wide text-base-content/55';

	const navRowClass = (active: boolean) =>
		cn(
			'flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm transition-colors',
			active
				? 'bg-warning font-semibold text-warning-content'
				: 'text-base-content hover:bg-base-200/80'
		);
</script>

<aside class={cn(className)} aria-label="Filter chart products">
	<div class={cn(panelShell, 'space-y-4')}>
		<div class="space-y-1">
			<p class="text-lg font-bold tracking-tight text-base-content">
				{PUBLIC_LAUNCH_PRODUCTS_HUB.subtitle}
			</p>
			<p class="text-xs leading-relaxed text-base-content/55">
				Browse approved business profiles on the social chart.
			</p>
		</div>

		<PublicHubSearchBar
			class="[&_input]:border-base-content/15 [&_input]:bg-base-50"
			bind:value={searchDraft}
			placeholder="Search by product name or tagline"
			onchange={() => applySearch()}
		/>

		<div class={sectionDivider}>
			<label class={sectionTitle} for="launch-products-hub-sort">Sort</label>
			<select
				id="launch-products-hub-sort"
				class="select select-bordered select-sm mt-2 w-full border-base-content/15 bg-base-50 text-sm"
				value={filtersVm.sort}
				onchange={(event) => {
					const value = (event.currentTarget as HTMLSelectElement)
						.value as LaunchProductsHubFilters['sort'];
					navigate({ sort: value });
				}}
			>
				{#each LAUNCH_PRODUCTS_HUB_SORT_OPTIONS as option (option.id)}
					<option value={option.id}>{option.shortLabel}</option>
				{/each}
			</select>
		</div>

		<nav class={sectionDivider} aria-label="Product categories">
			<h3 class={sectionTitle}>Categories</h3>
			<ul class="mt-2 space-y-0.5">
				<li>
					<a
						href={url(route(getRootPathPublicProducts()))}
						class={navRowClass(allProductsActive)}
						aria-current={allProductsActive ? 'page' : undefined}
					>
						<span>{PUBLIC_LAUNCH_PRODUCTS_HUB.subtitle}</span>
						<span class="tabular-nums opacity-90">{totalApprovedCount.toLocaleString()}</span>
					</a>
				</li>
				{#each categoriesVm as category (category.slug)}
					<li>
						<a
							href={url(route(getRootPathPublicProductsCategory(category.slug)))}
							class={navRowClass(filtersVm.category === category.slug)}
							aria-current={filtersVm.category === category.slug ? 'page' : undefined}
						>
							<span>{category.name}</span>
							<span class="tabular-nums opacity-80">{category.count.toLocaleString()}</span>
						</a>
					</li>
				{/each}
			</ul>
			<p class="mt-2">
				<a
					href={url(route(getRootPathPublicProductsCategories()))}
					class="text-xs font-medium text-base-content/55 hover:text-base-content hover:underline"
				>
					About categories
				</a>
			</p>
		</nav>

		{#if topTags.length > 0}
			<section class={sectionDivider} aria-labelledby="launch-products-hub-tags-heading">
				<h3 id="launch-products-hub-tags-heading" class={sectionTitle}>Tags</h3>
				<ul class="mt-2 space-y-0.5">
					{#each topTags as tag (tag.slug)}
						<li>
							<a
								href={url(route(getRootPathPublicProductsTag(tag.slug)))}
								class={navRowClass(activeTagSlug === tag.slug)}
								aria-current={activeTagSlug === tag.slug ? 'page' : undefined}
							>
								<span class="truncate">{tag.label}</span>
								<span class="shrink-0 tabular-nums opacity-80">{tag.count.toLocaleString()}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</div>
</aside>