<script lang="ts">
	import type { PageData } from './$types';

	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	import {
		getRootPathPublicBuildingBlocksTags
	} from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
	import type {
		ExtensionTagFilterChip,
		ExtensionTagGroupFilterChip
	} from '$lib/extensions-hub/extensions-hub.types';
	import { getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { publicExtensionsHubBookmarksPresenter } from '$lib/extensions-hub';
	import { hydratePublicListingBookmarksForHub } from '$lib/extensions-hub/utils/hydratePublicExtensionsHubBookmarks';
	import { authenticationRepository } from '$lib/user-auth';
	import { route, url } from '$lib/utils/path';

	import {
		CENTERED_DARK_CTA_BANNER_DESCRIPTION,
		CENTERED_DARK_CTA_BANNER_TITLE,
		PUBLIC_BANNER_CTA_TEXT,
		PUBLIC_HUB_DOCS_BANNERS
	} from '$lib/config/constants/config';

	import BuildingBlocksHubCatalog from '$lib/ui/templates/building-blocks/BuildingBlocksHubCatalog.svelte';
	import PublicCatalogHubStats from '$lib/ui/templates/public-hub/PublicCatalogHubStats.svelte';
	import PublicCatalogHubNav from '$lib/ui/templates/public-hub/PublicCatalogHubNav.svelte';
	import AccentSplitCtaBanner from '$lib/ui/templates/banners/AccentSplitCtaBanner.svelte';
	import CenteredDarkCtaBanner from '$lib/ui/templates/banners/CenteredDarkCtaBanner.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicOpportunitiesHubBreadcrumb from '$lib/ui/templates/public-hub/PublicOpportunitiesHubBreadcrumb.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let buildingBlocksVm = $derived(data.buildingBlocksVm);
	let fullCatalogVm = $derived(data.allBuildingBlocksVm);
	let categoriesVm = $derived(data.categoriesVm);
	let statsVm = $derived(data.statsVm);
	let filtersVm = $derived(data.filtersVm);
	let tagFilterVm = $derived(data.tagFilterVm);
	let schemaData = $derived(data.schemaData);
	let heroTitle = $derived(data.heroTitle);
	let heroDescription = $derived(data.heroDescription);
	let listingsBreadcrumb = $derived(data.listingsBreadcrumb);
	let pathSlug = $derived(page.params.slug ?? '');
	let listPage = $derived(data.page);
	let itemsPerPage = $derived(data.itemsPerPage);
	let filteredCount = $derived(data.filteredCount);
	let totalPages = $derived(data.totalPages);

	const tagsOverviewHref = url(route(getRootPathPublicBuildingBlocksTags()));
	const rootPathSignUp = getRootPathSignup();
	const signUpPath = route(rootPathSignUp);
	const buildingBlocksHubDocsBanner = PUBLIC_HUB_DOCS_BANNERS.buildingBlocks;

	const isLoggedIn = $derived(authenticationRepository.isAuthenticated() || data.isLoggedIn === true);

	const bookmarkedIds = $derived(publicExtensionsHubBookmarksPresenter.bookmarkedIdsMap());

	onMount(() => {
		if (!browser || !pathSlug) return;
		const isKnownTag = tagFilterVm.tags.some(
			(tag: ExtensionTagFilterChip) => tag.slug === pathSlug
		);
		const isKnownGroup = tagFilterVm.groups.some(
			(group: ExtensionTagGroupFilterChip) => group.slug === pathSlug
		);
		if (!isKnownTag && !isKnownGroup) {
			void goto(url('/not-found'), { replaceState: true });
		}
	});

	$effect(() => {
		if (!browser) return;
		const loggedIn = isLoggedIn;
		void hydratePublicListingBookmarksForHub(loggedIn);
	});

	async function handleToggleBookmark(listingId: string, _nextBookmarked: boolean) {
		return publicExtensionsHubBookmarksPresenter.toggleBookmark({ listingId, listingKind: 'extension' });
	}
</script>

<JsonLdHead schemaData={schemaData} />

<SectionOuterContainer class="py-10 md:py-14">
	<header class="container mx-auto max-w-6xl space-y-4 px-4 text-center">
		<div class="flex justify-center">
			<Button variant="outline" href={tagsOverviewHref} class="mb-2">View all tags</Button>
		</div>
		<div class="flex justify-center">
			<PublicOpportunitiesHubBreadcrumb {...listingsBreadcrumb} />
		</div>
		<PublicHeroTitle
			title={heroTitle}
			headingId="building-blocks-hub-heading"
			class="text-base-content sm:text-4xl lg:text-4xl"
		/>
		<p class="mx-auto max-w-3xl text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg">
			{heroDescription}
		</p>
		<PublicCatalogHubNav counts={data.catalogHubNavCounts} active="building-blocks" class="pt-1" />
		<div class="flex justify-center pt-2">
			<PublicCatalogHubStats
				statsVm={statsVm}
			/>
		</div>
	</header>

	<div class="container mx-auto mt-10 max-w-6xl space-y-6 px-4">
		<BuildingBlocksHubCatalog
			{buildingBlocksVm}
			{fullCatalogVm}
			{categoriesVm}
			{filtersVm}
			{tagFilterVm}
			{listPage}
			{itemsPerPage}
			{filteredCount}
			{totalPages}
			{isLoggedIn}
			{bookmarkedIds}
			onToggleBookmark={handleToggleBookmark}
		/>
	</div>

	<div class="container mx-auto px-4">
		<AccentSplitCtaBanner
			title={buildingBlocksHubDocsBanner.title}
			description={buildingBlocksHubDocsBanner.description}
			ctaText={buildingBlocksHubDocsBanner.ctaText}
			ctaHref={buildingBlocksHubDocsBanner.docsPath}
		/>

		<CenteredDarkCtaBanner
			title={CENTERED_DARK_CTA_BANNER_TITLE}
			description={CENTERED_DARK_CTA_BANNER_DESCRIPTION}
			ctaText={PUBLIC_BANNER_CTA_TEXT}
			ctaHref={signUpPath}
			sectionClass="pb-16 sm:pb-20"
		/>
	</div>
</SectionOuterContainer>
