<script lang="ts">
	import type { PageData } from './$types';

	import { publicLaunchProductsHubPagePresenter } from '$lib/area-public/index';

	import LaunchProductsHubCatalog from '$lib/ui/templates/launch-showcase/LaunchProductsHubCatalog.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicOpportunitiesHubBreadcrumb from '$lib/ui/templates/public-hub/PublicOpportunitiesHubBreadcrumb.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let productsVm = $derived(data.productsVm);
	let categoriesVm = $derived(data.categoriesVm);
	let tagsVm = $derived(data.tagsVm);
	let totalApprovedCount = $derived(data.totalApprovedCount);
	let filtersVm = $derived(data.filtersVm);
	let schemaData = $derived(data.schemaData);
	let heroTitle = $derived(data.heroTitle);
	const pagePresenter = publicLaunchProductsHubPagePresenter;
	let heroDescription = $derived(pagePresenter.defaultHeroDescription);
	let heroSubtitle = $derived(data.heroSubtitle);
	let listPage = $derived(data.page);
	let itemsPerPage = $derived(data.itemsPerPage);
	let filteredCount = $derived(data.filteredCount);
	let totalPages = $derived(data.totalPages);
	let listingsBreadcrumb = $derived(data.listingsBreadcrumb);
</script>

<JsonLdHead {schemaData} />

<SectionOuterContainer class="bg-base-100 py-10 md:py-14">
	<header class="container mx-auto max-w-7xl space-y-3 px-4 text-left">
		<PublicOpportunitiesHubBreadcrumb {...listingsBreadcrumb} />
		<p class="text-xs font-semibold tracking-[0.2em] text-base-content/50 uppercase">
			{heroSubtitle}
		</p>
		<PublicHeroTitle
			title={heroTitle}
			headingId="launch-products-hub-heading"
			class="text-base-content sm:text-4xl lg:text-4xl"
		/>
		<p class="max-w-3xl text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg">
			{heroDescription}
		</p>
	</header>

	<div class="container mx-auto mt-8 max-w-7xl px-4">
		<LaunchProductsHubCatalog
			{productsVm}
			{categoriesVm}
			{tagsVm}
			{totalApprovedCount}
			{filtersVm}
			listPage={listPage}
			{itemsPerPage}
			{filteredCount}
			{totalPages}
		/>
	</div>
</SectionOuterContainer>