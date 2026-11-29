<script lang="ts">
	import type { PublicBlogMutationResultViewModel } from '$lib/area-public/PublicBlogBySlugPage.presenter.svelte';
	import type { BlogPostBySlugPublicViewModel } from '$lib/blogs/GetBlog.presenter.svelte';

	import { onMount } from 'svelte';
	import { browser } from '$app/environment';

	import { enhanceBlogBlockquotesForCopy, syncBlogHeadingIds } from '$lib/blogs/utils';
	import { buildBlogInlineImageSrc } from '$lib/blogs/utils/blogImages';
	import { getRootPathPublicBlog } from '$lib/area-public/constants/getRootPathPublicBlog';
	import { getBlogAuthorProfilePath } from '$lib/blogs/utils/blogAuthorPaths';
	import { url } from '$lib/utils/path';

	import { isBlogAudienceCardComplete } from '$lib/blogs/utils/blogAudienceCard';

	import AuthorInfo from '$lib/ui/components/blog-post/AuthorInfo.svelte';
	import BlogPostSidebarCtaBanner from '$lib/ui/components/blog-post/BlogPostSidebarCtaBanner.svelte';
	import BlogPostAudienceCard from '$lib/ui/components/blog-post/BlogPostAudienceCard.svelte';
	import { Badge } from '$lib/ui/badge';
	import BlogLikeButton from '$lib/ui/components/blog-post/BlogLikeButton.svelte';
	import BlogShare from '$lib/ui/components/blog-post/BlogShare.svelte';
	import BlogViewPixel from '$lib/ui/components/blog-post/BlogViewPixel.svelte';
	import TableOfContents from '$lib/ui/components/blog-post/TableOfContents.svelte';
	import FormattedISODate from '$lib/ui/components/FormattedISODate.svelte';
	import OneColSection from '$lib/ui/layouts/OneColSection.svelte';

	// /blog
	const rootPathPublicBlog = getRootPathPublicBlog();
	const publicBlogPath = `/${rootPathPublicBlog}`;

	type Props = {
		post: BlogPostBySlugPublicViewModel;
		contentHtml: string;
		trackBlogLike: (postId: string) => Promise<PublicBlogMutationResultViewModel>;
		submittingLike?: boolean;
		trackBlogShare: (postId: string) => Promise<PublicBlogMutationResultViewModel>;
		submittingShare?: boolean;
		trackBlogView: (postId: string) => Promise<PublicBlogMutationResultViewModel>;
		class?: string;
	};

	let {
		post,
		contentHtml,
		trackBlogLike,
		submittingLike = false,
		trackBlogShare,
		submittingShare = false,
		trackBlogView,
		class: className = ''
	}: Props = $props();

	let publishedAt = $derived(post.publishedAt ?? post.createdAt);
	let updatedAt = $derived(post.updatedAt ?? '');
	let showUpdated = $derived(
		!!post.publishedAt &&
			!!post.updatedAt &&
			new Date(post.updatedAt).toDateString() !== new Date(post.publishedAt).toDateString()
	);

	let minutes = $derived(post.readingTimeMinutes ?? 0);
	let readingLabel = $derived(`${minutes} min read`);

	let authorDisplay = $derived(post.author?.fullName ?? post.author?.username ?? 'Anonymous');

	let topicPageHref = $derived(
		post.topic ? url(`${publicBlogPath}/topic/${post.topic.slug}`) : ''
	);

	let authorProfileHref = $derived(
		post.author ? url(`/${getBlogAuthorProfilePath(post.author)}`) : null
	);

	let heroImageSrc = $derived(
		post.heroImageFilename ? buildBlogInlineImageSrc(post.heroImageFilename) : ''
	);

	const showAudienceCard = $derived(isBlogAudienceCardComplete(post.audienceCard));

	let proseEl: HTMLDivElement | undefined = $state();

	onMount(() => {
		if (!browser) return;
		const hash = window.location.hash;
		if (hash.length > 1) {
			const id = hash.slice(1);
			requestAnimationFrame(() => {
				document.getElementById(id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
			});
		}
	});

	$effect(() => {
		if (!browser || !proseEl) return;
		const raw = contentHtml ?? '';
		if (!raw) return;
		syncBlogHeadingIds(proseEl, raw);
		enhanceBlogBlockquotesForCopy(proseEl);
	});
</script>

<div class={className}>
	<BlogViewPixel postId={post.id} {trackBlogView} />

	<OneColSection class="rounded-md bg-base-200 py-4 text-base-content">
		<div class="relative flex w-full flex-row gap-x-4 md:gap-x-8 lg:gap-x-10">
			<div class="mx-auto flex w-full flex-col items-center space-y-4 p-4 text-center">
				<div class="flex flex-wrap items-center justify-center gap-2">
					{#if post.isSponsored}
						<span class="badge badge-secondary badge-sm">Sponsored</span>
					{/if}
					{#if post.isFeatured}
						<span class="badge badge-outline badge-sm">Featured</span>
					{/if}
				</div>
				{#if post.topic}
					<div>
						<span id="blog-topic-badge-label" class="sr-only">Blog Topic</span>
						<Badge
							variant="outline"
							dataTestid="blog-topic-badge"
							ariaLabelledby="blog-topic-badge-label"
							class="inline-flex border-amber-200/30 bg-amber-200/15 px-3 py-1 text-sm font-semibold text-amber-200 shadow-sm hover:bg-amber-200/20 hover:text-amber-100 [&_a]:text-inherit"
						>
							<a href={topicPageHref}>
								{post.topic.name}
							</a>
						</Badge>
					</div>
				{/if}

				<h1
					class="w-full max-w-5xl text-center text-4xl font-black tracking-tight text-balance text-primary md:text-7xl"
				>
					{post.title}
				</h1>

				<div class="flex flex-wrap items-center justify-center gap-4 text-sm text-base-content/70">
					<span class="flex flex-wrap items-center justify-center gap-4">
						<FormattedISODate date={publishedAt} class="text-inherit" />
						{#if showUpdated && updatedAt}
							<span class="hidden sm:inline">•</span>
							<span>
								Updated <FormattedISODate date={updatedAt} class="text-inherit" />
							</span>
						{/if}
					</span>
				</div>

				<div class="flex flex-wrap items-center justify-center gap-4 text-sm text-base-content/70">
					<span>{readingLabel}</span>
					{#if post.author && authorProfileHref}
						<span aria-hidden="true">•</span>
						<a href={authorProfileHref} class="underline underline-offset-2 hover:text-primary">
							{authorDisplay}
						</a>
					{/if}
				</div>
			</div>
		</div>
	</OneColSection>

	<!-- TOC + article + sidebar: full width of LayoutInnerContainer (template OneColSection, no inner max-w-6xl) -->
	<OneColSection class="mt-2 w-full pb-8">
		<div class="relative flex w-full flex-col gap-y-4 md:flex-row md:gap-x-6 md:gap-y-0 lg:gap-x-8">
			<div class="hidden shrink-0 md:mt-0 md:block md:w-44 lg:w-48">
				<TableOfContents title="Table of contents" content={contentHtml} />
			</div>

			<div class="flex w-full min-w-0 flex-1 flex-col">
				<div class="mb-4 flex items-center justify-center gap-4 md:hidden">
					<BlogLikeButton
						postId={post.id}
						initialLikeCount={post.likeCount ?? 0}
						{trackBlogLike}
						{submittingLike}
					/>
					<BlogShare
						postId={post.id}
						title={post.title}
						slug={post.slug}
						{trackBlogShare}
						{submittingShare}
					/>
				</div>

				<article
					aria-labelledby="blog-post-content-label"
					data-testid="blog-post-content"
					class="w-full gap-8 rounded-md border border-base-300 bg-base-100 p-4 py-8"
				>
					<span id="blog-post-content-label" class="sr-only">Blog post content</span>

					{#if post.heroImageFilename}
						<div
							class="relative h-auto w-full overflow-hidden rounded-lg"
							data-testid="blog-post-hero-image"
						>
							<img
								src={heroImageSrc}
								alt={post.title}
								width={1200}
								height={630}
								class="h-auto w-full rounded-t-md object-cover"
								loading="eager"
								decoding="async"
							/>
						</div>
					{/if}

					{#if showAudienceCard && post.audienceCard}
						<BlogPostAudienceCard
							audienceCard={post.audienceCard}
							class={post.heroImageFilename ? 'mt-6' : ''}
						/>
					{/if}

					<div
						bind:this={proseEl}
						class:mt-6={showAudienceCard || post.heroImageFilename}
						class="blog-post-prose prose prose-lg min-w-0 max-w-none break-words text-base-content prose-headings:font-semibold prose-headings:!text-primary prose-h2:mt-9 prose-h2:mb-4 prose-h2:border-l-4 prose-h2:border-primary prose-h2:pl-3 prose-h3:mt-7 prose-h3:mb-3 prose-headings:scroll-mt-28 prose-p:text-base-content/90 prose-strong:text-base-content prose-a:text-primary prose-blockquote:border-primary/30 prose-blockquote:text-base-content/80 prose-code:text-base-content prose-li:marker:text-base-content/60 [&_pre]:min-w-0 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_pre.shiki]:whitespace-pre-wrap [&_pre.shiki]:[overflow-wrap:anywhere] [&_.blog-table-scroll]:my-6 [&_.blog-table-scroll]:max-w-full [&_.blog-table-scroll]:overflow-x-auto [&_table]:w-full [&_table]:border-collapse [&_th]:border [&_th]:border-base-300 [&_th]:bg-base-200 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:align-top [&_th]:break-words [&_td]:border [&_td]:border-base-300 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top [&_td]:break-words"
					>
						{@html contentHtml}
					</div>
				</article>
			</div>

			<div class="hidden shrink-0 self-stretch md:flex md:w-52 md:flex-col lg:w-60">
				<div class="sticky top-[180px] z-10 w-full shrink-0">
					<BlogPostSidebarCtaBanner />
				</div>

				<div class="mt-auto w-full pt-6">
					<div
						class="sticky bottom-28 flex w-full flex-col gap-3 pb-1"
						data-testid="blog-post-sidebar-actions"
					>
						<AuthorInfo author={post.author} compact />
						<BlogLikeButton
							postId={post.id}
							initialLikeCount={post.likeCount ?? 0}
							{trackBlogLike}
							{submittingLike}
						/>
						<BlogShare
							postId={post.id}
							title={post.title}
							slug={post.slug}
							{trackBlogShare}
							{submittingShare}
						/>
					</div>
				</div>
			</div>
		</div>
	</OneColSection>
</div>

<style>
	/* Cap tall UI screenshots; landscape images still use full column via max-width */
	:global(.blog-post-prose img) {
		display: block;
		width: auto;
		height: auto;
		max-width: 100%;
		max-height: min(70vh, 26rem);
		margin-inline: auto;
		object-fit: contain;
	}

	:global(.blog-post-prose .blog-table-scroll) {
		margin: 1.5rem 0;
		max-width: 100%;
		overflow-x: auto;
	}

	:global(.blog-post-prose table) {
		width: 100%;
		border-collapse: collapse;
	}

	:global(.blog-post-prose th),
	:global(.blog-post-prose td) {
		padding: 0.5rem 0.75rem;
		border: 1px solid oklch(var(--bc) / 0.2);
		vertical-align: top;
		text-align: left;
	}

	:global(.blog-post-prose th) {
		background: oklch(var(--b2));
		font-weight: 600;
	}

	:global(.blog-post-prose blockquote.blog-blockquote-copy-host) {
		position: relative;
		padding-right: 4.5rem;
	}

	:global(.blog-post-prose .blog-blockquote-copy-btn) {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		z-index: 1;
		border-radius: 0.375rem;
		border: 1px solid oklch(var(--bc) / 0.2);
		background: oklch(var(--b1) / 0.8);
		padding: 0.25rem 0.5rem;
		font-size: 0.75rem;
		line-height: 1rem;
		color: oklch(var(--bc) / 0.7);
		opacity: 0;
		pointer-events: none;
		transition: opacity 0.15s ease, color 0.15s ease;
	}

	:global(.blog-post-prose blockquote.blog-blockquote-copy-host:hover .blog-blockquote-copy-btn),
	:global(.blog-post-prose blockquote.blog-blockquote-copy-host:focus-within .blog-blockquote-copy-btn) {
		opacity: 1;
		pointer-events: auto;
	}

	:global(.blog-post-prose .blog-blockquote-copy-btn:hover) {
		color: oklch(var(--bc));
	}
</style>
