<script lang="ts">
	import type { PageData } from './$types';

	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { browser } from '$app/environment';
	import { page } from '$app/state';

	import { getRootPathPublicBlog, getRootPathPublicBlogPost } from '$lib/area-public/constants/getRootPathPublicBlog';
	import BlogHubBreadcrumb from '$lib/ui/components/blog-public/BlogHubBreadcrumb.svelte';
	import BlogTopicsNavigation from '$lib/ui/components/blog-topics/BlogTopicsNavigation.svelte';
	import BlogPostCardHighlightedPublic from '$lib/ui/components/blog-public/BlogPostCardHighlightedPublic.svelte';
	import BlogPostCardPublic from '$lib/ui/components/blog-public/BlogPostCardPublic.svelte';
	import Pagination from '$lib/ui/templates/Pagination.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { Card, CardContent } from '$lib/ui/card';
	import LayoutInnerContainer from '$lib/ui/layouts/LayoutInnerContainer.svelte';
	import LayoutOuterContainer from '$lib/ui/layouts/LayoutOuterContainer.svelte';
	import OneColSection from '$lib/ui/layouts/OneColSection.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import SidebarCtaBanner from '$lib/ui/templates/banners/SidebarCtaBanner.svelte';
	import PublicHeroTitle from '$lib/ui/templates/titles/PublicHeroTitle.svelte';
	import {
		BLOG_PUBLIC_LIST_PAGE_SIZE_OPTIONS,
		buildBlogPublicListUrl
	} from '$lib/blogs/utils';
	import { url } from '$lib/utils/path';

	// /blog
	const rootPathPublicBlog = getRootPathPublicBlog();
	const topicsOverviewHref = url(`/${rootPathPublicBlog}/topic`);

	/** From `en.ts` — blog.blog-topic-page */
	const TOPIC_NOT_FOUND = 'Topic Not Found';
	const VIEW_ALL_TOPICS = 'View All Topics';
	/** From `en.ts` — blog.blog-posts-overview-page.no-posts */
	const NO_POSTS = 'There are (yet) no published posts';

	type Props = {
		data: PageData;
	};

	let { data }: Props = $props();

	onMount(() => {
		if (!browser) return;
		if (!page.data.topic) {
			void goto(url('/not-found'), { replaceState: true });
		}
	});

	let topic = $derived(data.topic);
	let topicSlug = $derived(data.topicSlug);
	let posts = $derived(data.posts);
	let count = $derived(data.count);
	let topicsNav = $derived(data.topicsNav);
	let itemsPerPage = $derived(data.itemsPerPage);
	let listPage = $derived(data.page);

	function buildListUrl(overrides: Record<string, string | null | undefined>): string {
		return buildBlogPublicListUrl(page.url.pathname, page.url.searchParams, overrides);
	}

	function postHref(slug: string): string {
		return url(`/${getRootPathPublicBlogPost(slug)}`);
	}

	let totalPages = $derived(Math.max(1, Math.ceil(count / Math.max(itemsPerPage, 1))));
	let firstPost = $derived(posts[0]);
	let restPosts = $derived(posts.slice(1));
	let schemaData = $derived(data.schemaData);
</script>

<JsonLdHead schemaData={schemaData} />

<LayoutOuterContainer class="bg-base-100 pt-6 pb-6 md:pt-8 md:pb-10">
	<LayoutInnerContainer class="mx-auto w-full pb-4">
		{#if !topic}
			<PublicHeroTitle
				title={TOPIC_NOT_FOUND}
				headingId="blog-topic-not-found-heading"
				class="mb-8"
			/>
		{:else}
			<div class="flex flex-col gap-4 pb-8">
				<BlogHubBreadcrumb pageTitle={topic.name} class="mb-2" />
				<div class="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
					<div>
						<PublicHeroTitle title={topic.name} headingId="blog-topic-hero-heading" class="mb-4" />
						{#if topic.description}
							<p class="text-base-content/70 max-w-3xl">{topic.description}</p>
						{/if}
					</div>
					<Button variant="outline" href={topicsOverviewHref} class="sm:shrink-0">
						{VIEW_ALL_TOPICS}
					</Button>
				</div>

				<BlogTopicsNavigation activeTopicSlug={topicSlug} class="mb-2" topics={topicsNav} />
			</div>

			<OneColSection class="w-full pb-8">
				<div
					class="relative flex w-full flex-col gap-y-8 md:flex-row md:gap-x-6 md:gap-y-0 lg:gap-x-8"
				>
					<div class="flex w-full min-w-0 flex-1 flex-col gap-6">
						{#if !posts.length}
							<Card>
								<CardContent class="p-6 text-center">
									<p class="text-base-content/80">{NO_POSTS}</p>
								</CardContent>
							</Card>
						{:else}
							<div class="hidden md:block">
								<BlogPostCardHighlightedPublic post={firstPost} href={postHref(firstPost.slug)} />
							</div>

							<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
								<div class="md:hidden">
									<BlogPostCardPublic post={firstPost} href={postHref(firstPost.slug)} />
								</div>
								{#each restPosts as post (post.id)}
									<BlogPostCardPublic post={post} href={postHref(post.slug)} />
								{/each}
							</div>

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
		{/if}
	</LayoutInnerContainer>
</LayoutOuterContainer>
