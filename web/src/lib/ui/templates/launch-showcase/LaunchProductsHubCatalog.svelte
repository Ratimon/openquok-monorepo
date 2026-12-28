<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	import type {
		LaunchProductsHubCategorySidebarViewModel,
		LaunchProductsHubFilters,
		LaunchShowcaseProductCatalogItemViewModel,
		LaunchShowcaseProductTagViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { buildLaunchProductsHubNavigationUrl } from '$lib/launch-showcase/utils/hub/buildLaunchProductsHubNavigationUrl';
	import { buildHubListUrl, HUB_LIST_PAGE_SIZE_OPTIONS } from '$lib/extensions-hub/utils/hubListPagination';

	import LaunchProductsHubListItem from '$lib/ui/templates/launch-showcase/LaunchProductsHubListItem.svelte';
	import LaunchProductsHubListToolbar from '$lib/ui/templates/launch-showcase/LaunchProductsHubListToolbar.svelte';
	import LaunchProductsHubSidebar from '$lib/ui/templates/launch-showcase/LaunchProductsHubSidebar.svelte';
	import Pagination from '$lib/ui/templates/Pagination.svelte';

	type Props = {
		productsVm: LaunchShowcaseProductCatalogItemViewModel[];
		categoriesVm: LaunchProductsHubCategorySidebarViewModel[];
		tagsVm: LaunchShowcaseProductTagViewModel[];
		totalApprovedCount: number;
		filtersVm: LaunchProductsHubFilters;
		listPage: number;
		itemsPerPage: number;
		filteredCount: number;
		totalPages: number;
		class?: string;
	};

	let {
		productsVm,
		categoriesVm,
		tagsVm,
		totalApprovedCount,
		filtersVm,
		listPage,
		itemsPerPage,
		filteredCount,
		totalPages,
		class: className = ''
	}: Props = $props();

	function navigate(overrides: Partial<LaunchProductsHubFilters>) {
		const href = buildLaunchProductsHubNavigationUrl(filtersVm, overrides);
		void goto(href, { keepFocus: true, noScroll: true });
	}

	function buildListUrl(overrides: Record<string, string | null | undefined>) {
		return buildHubListUrl(page.url.pathname, page.url.searchParams, overrides);
	}
</script>

<div class={['grid gap-8 lg:grid-cols-[minmax(240px,280px)_1fr]', className]}>
	<LaunchProductsHubSidebar
		{filtersVm}
		{categoriesVm}
		{tagsVm}
		{totalApprovedCount}
		class="lg:sticky lg:top-24 lg:self-start"
	/>

	<div class="min-w-0 space-y-4">
		<LaunchProductsHubListToolbar {filtersVm} {filteredCount} onClearFilter={(clear) => navigate(clear)} />

		{#if productsVm.length === 0}
			<div
				class="rounded-xl border-2 border-dashed border-base-content/15 bg-base-100 px-6 py-12 text-center"
			>
				<p class="font-medium text-base-content">No products match these filters.</p>
				<p class="mt-1 text-sm text-base-content/60">
					{#if filtersVm.search}
						Try a shorter search term, or clear search to see the full catalog.
					{:else}
						New approved listings appear here after they go live on the chart.
					{/if}
				</p>
			</div>
		{:else}
			<div
				class="overflow-hidden rounded-xl border-2 border-base-content/15 bg-base-100 shadow-sm"
				role="list"
				aria-label="Product listings"
			>
				{#each productsVm as product (product.slug)}
					<LaunchProductsHubListItem {product} />
				{/each}
			</div>
		{/if}

		{#if filteredCount > 0}
			<Pagination
				{itemsPerPage}
				totalItems={filteredCount}
				currentPage={listPage}
				{totalPages}
				{buildListUrl}
				nameOfItems="products"
				pageSizeOptions={[...HUB_LIST_PAGE_SIZE_OPTIONS]}
			/>
		{/if}
	</div>
</div>