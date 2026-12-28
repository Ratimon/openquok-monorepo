<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';

	import type { BuildBacklinksHubPageContentData } from '$lib/link-directory/buildBacklinksHubPageContent.types';
	import type {
		LinkDirectoryCategoryDto,
		LinkDirectorySiteDto,
		LinkDirectoryTagDto
	} from '$lib/link-directory/link-directory.types';

	import { PUBLIC_BUILD_BACKLINKS_HUB } from '$lib/content/constants/hubs/build-backlinks';
	import { publicBuildBacklinksBookmarksPresenter } from '$lib/link-directory/index';
	import { resolveBuildBacklinksHubCatalog } from '$lib/link-directory/utils/hub/resolveBuildBacklinksHubCatalog';
	import { parseHubListPagination } from '$lib/extensions-hub/utils/hubListPagination';
	import { landingHeroTheme } from '$lib/ui/templates/landing-page/landingHeroTheme';

	import BuildBacklinksHubCatalog from '$lib/ui/templates/build-backlinks/BuildBacklinksHubCatalog.svelte';
	import BuildBacklinksHubStats from '$lib/ui/templates/build-backlinks/BuildBacklinksHubStats.svelte';
	import BuildBacklinksSubmitModal from '$lib/ui/templates/build-backlinks/BuildBacklinksSubmitModal.svelte';
	import PublicFaq from '$lib/ui/templates/faq/PublicFaq.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import PublicOpportunitiesHubBreadcrumb from '$lib/ui/templates/public-hub/PublicOpportunitiesHubBreadcrumb.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import BrowserExtensionChromeStoreButton from '$lib/ui/buttons/BrowserExtensionChromeStoreButton.svelte';

	type Props = { data: BuildBacklinksHubPageContentData };

	let { data }: Props = $props();

	let sitesVm = $derived(data.sitesVm);
	let categoriesVm = $derived(data.categoriesVm);
	let tagsVm = $derived(data.tagsVm);
	let filtersVm = $derived(data.filtersVm);
	let schemaData = $derived(data.schemaData);
	let heroTitle = $derived(data.heroTitle);
	let heroDescription = $derived(data.heroDescription);
	let listPage = $derived(data.page);
	let itemsPerPage = $derived(data.itemsPerPage);
	let filteredCount = $derived(data.filteredCount);
	let totalPages = $derived(data.totalPages);
	let showHubFaq = $derived(data.showHubFaq);
	let statsVm = $derived(data.statsVm ?? null);
	let statsShowCategories = $derived(data.statsShowCategories !== false);
	let isLoggedIn = $derived(data.isLoggedIn === true);
	let listingsBreadcrumb = $derived(data.listingsBreadcrumb);

	let submitOpen = $state(false);

	let bookmarkedCatalogSites = $state<LinkDirectorySiteDto[] | null>(null);
	let bookmarkedCatalogCategories = $state<LinkDirectoryCategoryDto[] | null>(null);
	let bookmarkedCatalogTags = $state<LinkDirectoryTagDto[] | null>(null);
	let bookmarkedCatalogFilteredCount = $state<number | null>(null);
	let bookmarkedCatalogTotalPages = $state<number | null>(null);
	let bookmarkedCatalogRequestId = 0;

	const bookmarksPresenter = publicBuildBacklinksBookmarksPresenter;

	const displaySitesVm = $derived(
		filtersVm.bookmarkedOnly && bookmarkedCatalogSites ? bookmarkedCatalogSites : sitesVm
	);
	const displayCategoriesVm = $derived(
		filtersVm.bookmarkedOnly && bookmarkedCatalogCategories
			? bookmarkedCatalogCategories
			: categoriesVm
	);
	const displayTagsVm = $derived(
		filtersVm.bookmarkedOnly && bookmarkedCatalogTags ? bookmarkedCatalogTags : tagsVm
	);
	const displayFilteredCount = $derived(
		filtersVm.bookmarkedOnly && bookmarkedCatalogFilteredCount != null
			? bookmarkedCatalogFilteredCount
			: filteredCount
	);
	const displayTotalPages = $derived(
		filtersVm.bookmarkedOnly && bookmarkedCatalogTotalPages != null
			? bookmarkedCatalogTotalPages
			: totalPages
	);

	$effect(() => {
		if (!browser) return;
		void bookmarksPresenter.hydrate(isLoggedIn);
	});

	$effect(() => {
		if (!browser || !filtersVm.bookmarkedOnly) {
			bookmarkedCatalogSites = null;
			bookmarkedCatalogCategories = null;
			bookmarkedCatalogTags = null;
			bookmarkedCatalogFilteredCount = null;
			bookmarkedCatalogTotalPages = null;
			return;
		}
		const pagination = parseHubListPagination(page.url.searchParams);
		const slugs = bookmarksPresenter.orderedSlugs;
		void filtersVm;
		void pagination.page;
		void pagination.itemsPerPage;
		void slugs.length;
		const requestId = ++bookmarkedCatalogRequestId;
		void (async () => {
			const result = await resolveBuildBacklinksHubCatalog({
				filters: filtersVm,
				pagination,
				bookmarkedSiteSlugs: slugs
			});
			if (requestId !== bookmarkedCatalogRequestId) return;
			bookmarkedCatalogSites = result.sitesVm;
			bookmarkedCatalogCategories = result.categoriesVm;
			bookmarkedCatalogTags = result.tagsVm;
			bookmarkedCatalogFilteredCount = result.filteredCount;
			bookmarkedCatalogTotalPages = result.totalPages;
		})();
	});

	async function handleToggleBookmark(params: {
		siteId: string;
		siteSlug: string;
		title?: string;
	}) {
		const title =
			params.title ??
			displaySitesVm.find((site) => site.slug === params.siteSlug)?.title ??
			undefined;
		return bookmarksPresenter.toggleBookmark({ ...params, title });
	}

</script>

<JsonLdHead schemaData={schemaData} />

<SectionOuterContainer class="py-10 md:py-14">
	<header class="border-b border-base-300/60 pb-8">
		<div class="container mx-auto max-w-6xl space-y-4 px-4 text-center">
			<div class="flex justify-center">
				<PublicOpportunitiesHubBreadcrumb
					kind={listingsBreadcrumb.kind}
					variant={listingsBreadcrumb.variant}
					categoryLabel={listingsBreadcrumb.categoryLabel}
					categorySlug={listingsBreadcrumb.categorySlug}
					tagLabel={listingsBreadcrumb.tagLabel}
				/>
			</div>
			{#if statsVm}
				<PublicHeroTitle
					title={heroTitle}
					headingId="build-backlinks-hub-heading"
					class="text-base-content sm:text-4xl lg:text-4xl"
				/>
				<p
					class="mx-auto max-w-3xl text-base font-medium leading-relaxed text-pretty text-base-content/70 sm:text-lg"
				>
					{heroDescription}
				</p>
				<div class="flex justify-center pt-2">
					<BuildBacklinksHubStats {statsVm} showCategories={statsShowCategories} />
				</div>
				<div class="flex flex-col items-stretch justify-center gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
					<BrowserExtensionChromeStoreButton
						variant="ghost"
						class={landingHeroTheme.compactDocsCtaButtonClass}
					/>
					<Button type="button" variant="primary" onclick={() => (submitOpen = true)}>
						Suggest a site
					</Button>
				</div>
			{:else}
				<PublicHeroTitle
					title={heroTitle}
					headingId="build-backlinks-hub-heading"
					class="text-2xl sm:text-3xl lg:text-3xl"
				/>
				<p class="mx-auto max-w-3xl text-base leading-relaxed text-pretty text-base-content/70">
					{heroDescription}
				</p>
				<div class="flex flex-col items-stretch justify-center gap-2 pt-2 sm:flex-row sm:flex-wrap sm:items-center">
					<BrowserExtensionChromeStoreButton
						variant="ghost"
						class={landingHeroTheme.compactDocsCtaButtonClass}
					/>
					<Button type="button" variant="primary" onclick={() => (submitOpen = true)}>
						Suggest a site
					</Button>
				</div>
			{/if}
		</div>
	</header>

	<div class="container mx-auto mt-8 max-w-6xl px-4">
		<BuildBacklinksHubCatalog
			sitesVm={displaySitesVm}
			categoriesVm={displayCategoriesVm}
			tagsVm={displayTagsVm}
			{filtersVm}
			listPage={listPage}
			{itemsPerPage}
			filteredCount={displayFilteredCount}
			totalPages={displayTotalPages}
			bookmarkedSlugs={bookmarksPresenter.orderedSlugs}
			onToggleBookmark={handleToggleBookmark}
			{isLoggedIn}
		/>
	</div>

	{#if showHubFaq}
		<div class="container mx-auto mt-16 max-w-6xl px-4">
			<PublicFaq
				faqSubtitle={PUBLIC_BUILD_BACKLINKS_HUB.faqSection.faqSubtitle}
				faqTitle={PUBLIC_BUILD_BACKLINKS_HUB.faqSection.faqTitle}
				faqDescription={PUBLIC_BUILD_BACKLINKS_HUB.faqSection.faqDescription}
				faqItems={[...PUBLIC_BUILD_BACKLINKS_HUB.faqSection.faqItems]}
				heroTheme={landingHeroTheme}
			/>
		</div>
	{/if}
</SectionOuterContainer>

<BuildBacklinksSubmitModal
	open={submitOpen}
	onOpenChange={(next) => (submitOpen = next)}
/>
