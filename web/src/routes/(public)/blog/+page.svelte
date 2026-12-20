<script lang="ts">
	import type { PageData } from './$types';

	import { page } from '$app/state';

	import { getRootPathPublicBlogPost } from '$lib/area-public/constants/getRootPathPublicBlog';
	import {
		BLOG_PUBLIC_LIST_PAGE_SIZE_OPTIONS,
		buildBlogPublicListUrl
	} from '$lib/blogs/utils';
	import { url } from '$lib/utils/path';

	import BlogPostCardPublic from '$lib/ui/components/blog-public/BlogPostCardPublic.svelte';
	import BlogTopicsNavigation from '$lib/ui/components/blog-topics/BlogTopicsNavigation.svelte';
	import Pagination from '$lib/ui/templates/Pagination.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { Card, CardContent } from '$lib/ui/card';
	import LayoutInnerContainer from '$lib/ui/layouts/LayoutInnerContainer.svelte';
	import LayoutOuterContainer from '$lib/ui/layouts/LayoutOuterContainer.svelte';
	import OneColSection from '$lib/ui/layouts/OneColSection.svelte';
	import {
		BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROW_ICON_LIMIT,
		BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROWS,
		BLOG_PUBLIC_HUB_DIAGONAL_BANNER_CTA_LABEL,
		BLOG_PUBLIC_HUB_DIAGONAL_BANNER_HEADLINE
	} from '$lib/blogs/constants/blogPublicHubBanners';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import DiagonalSplitImageCtaBanner from '$lib/ui/templates/banners/DiagonalSplitImageCtaBanner.svelte';
	import SidebarCtaBanner from '$lib/ui/templates/banners/SidebarCtaBanner.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';
	import PublicLandingSectionHeading from '$lib/ui/templates/titles/PublicLandingSectionHeading.svelte';

	type Props = {
		data: PageData;
	};

	let { data }: Props = $props();

	let posts = $derived(data.posts);
	let featuredPosts = $derived(data.featuredPosts);
	let count = $derived(data.count);
	let itemsPerPage = $derived(data.itemsPerPage);
	let listPage = $derived(data.page);
	let topicId = $derived(data.topicId);
	let topicsNav = $derived(data.topicsNav);
	let heroTitle = $derived(data.heroTitle);
	let heroDescription = $derived(data.heroDescription);
	let schemaData = $derived(data.schemaData);

	function buildListUrl(overrides: Record<string, string | null | undefined>): string {
		return buildBlogPublicListUrl(page.url.pathname, page.url.searchParams, overrides);
	}

	let activeTopicSlug = $derived(
		topicId && topicsNav.length ? (topicsNav.find((t) => t.id === topicId)?.slug ?? null) : null
	);

	function postHref(slug: string): string {
		return url(`/${getRootPathPublicBlogPost(slug)}`);
	}

	const rssBase = '/api/v1/blog-system/rss';

	let totalPages = $derived(Math.max(1, Math.ceil(count / Math.max(itemsPerPage, 1))));
	let showFeaturedSection = $derived(listPage === 1 && featuredPosts.length > 0);
	let hasAnyPosts = $derived(showFeaturedSection || posts.length > 0);
	let showHubDiagonalBanner = $derived(hasAnyPosts);

	// /pricing
	const pricingHref = $derived(url('/pricing'));
</script>

<JsonLdHead schemaData={schemaData} />

<LayoutOuterContainer class="bg-base-100 pt-6 pb-6 md:pt-8 md:pb-10">
	<LayoutInnerContainer class="mx-auto w-full pb-4">
		<div class="flex flex-col gap-4 pb-8">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
				<PublicHeroTitle title={heroTitle} headingId="blog-hero-heading" />
				<div class="flex flex-wrap gap-2 sm:shrink-0">
					<Button variant="outline" size="sm" href={`${rssBase}?format=rss`}>RSS</Button>
					<Button variant="outline" size="sm" href={`${rssBase}?format=atom`}>Atom</Button>
					<Button variant="outline" size="sm" href={`${rssBase}?format=json`}>JSON</Button>
				</div>
			</div>
			<p class="text-base-content/70 max-w-3xl">{heroDescription}</p>

			<BlogTopicsNavigation class="mb-2" topics={topicsNav} activeTopicSlug={activeTopicSlug} />
		</div>

		<OneColSection class="w-full pb-8">
			<div
				class="relative flex w-full flex-col gap-y-8 md:flex-row md:gap-x-6 md:gap-y-0 lg:gap-x-8"
			>
				<div class="flex w-full min-w-0 flex-1 flex-col gap-8">
					{#if !hasAnyPosts}
						<Card>
							<CardContent class="p-6 text-center">
								<p class="text-base-content/80">No posts yet. Check back soon.</p>
							</CardContent>
						</Card>
					{:else}
						{#if showFeaturedSection}
							<section class="flex flex-col gap-6" aria-labelledby="blog-featured-heading">
								<PublicLandingSectionHeading
									title="Featured Blog"
									headingId="blog-featured-heading"
									headingLevel="h2"
								/>
								<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{#each featuredPosts as post (post.id)}
										<BlogPostCardPublic post={post} href={postHref(post.slug)} />
									{/each}
								</div>
							</section>
						{/if}

						{#if showHubDiagonalBanner}
							<DiagonalSplitImageCtaBanner
								title={BLOG_PUBLIC_HUB_DIAGONAL_BANNER_HEADLINE}
								ctaText={BLOG_PUBLIC_HUB_DIAGONAL_BANNER_CTA_LABEL}
								ctaHref={pricingHref}
								compareRows={BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROWS}
								compareRowIconLimit={BLOG_PUBLIC_HUB_DIAGONAL_BANNER_COMPARE_ROW_ICON_LIMIT}
								headingId="blog-hub-diagonal-cta-heading"
							/>
						{/if}

						<section class="flex flex-col gap-6" aria-labelledby="blog-latest-heading">
							<PublicLandingSectionHeading
								title="Explore Latest Blog"
								headingId="blog-latest-heading"
								headingLevel="h2"
							/>
							{#if posts.length}
								<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
									{#each posts as post (post.id)}
										<BlogPostCardPublic post={post} href={postHref(post.slug)} />
									{/each}
								</div>
							{:else}
								<p class="text-base-content/70 text-sm">No additional posts on this page.</p>
							{/if}

							{#if count > 0}
								<Pagination
									{itemsPerPage}
									totalItems={count}
									currentPage={listPage}
									totalPages={totalPages}
									{buildListUrl}
									nameOfItems="posts"
									pageSizeOptions={[...BLOG_PUBLIC_LIST_PAGE_SIZE_OPTIONS]}
								/>
							{/if}
						</section>
					{/if}
				</div>

				<div class="hidden shrink-0 md:block md:w-52 lg:w-60">
					<div class="sticky top-[180px] z-10 w-full">
						<aside aria-label="OpenQuok trial">
							<SidebarCtaBanner />
						</aside>
					</div>
				</div>
			</div>
		</OneColSection>
	</LayoutInnerContainer>
</LayoutOuterContainer>