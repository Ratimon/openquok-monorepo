<script lang="ts">
	import type { PageData } from './$types';

	import { getRootPathPublicCreators } from '$lib/area-public/constants/getRootPathPublicCreators';
	import { getRootPathPublicProducts } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { formatSocialChartCount } from '$lib/launch-showcase/utils/format/formatSocialChartMetric';
	import { url, route } from '$lib/utils/path';

	import * as Avatar from '$lib/ui/components/avatar';
	import ListingHubBreadcrumb from '$lib/ui/components/extensions-hub/ListingHubBreadcrumb.svelte';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import SupabaseUserAvatar from '$lib/ui/supabase/SupabaseUserAvatar.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import CreatorHubSubnav from '$lib/ui/templates/creators/CreatorHubSubnav.svelte';
	import SectionOuterContainer from '$lib/ui/layouts/SectionOuterContainer.svelte';
	import SubSectionInnerContainer from '$lib/ui/layouts/SubSectionInnerContainer.svelte';
	import SubSectionOuterContainer from '$lib/ui/layouts/SubSectionOuterContainer.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = { data: PageData };

	let { data }: Props = $props();

	const creator = $derived(data.creator);
	const topPosts = $derived(data.topPosts);
	const displayName = $derived(data.displayName);
	const schemaData = $derived(data.schemaData);
	const username = $derived(creator.username ?? data.userSlug);

	const creatorsIndexHref = url(`/${getRootPathPublicCreators()}`);

	function platformLabel(platform: string): string {
		if (platform === 'x') return 'X';
		return platform.charAt(0).toUpperCase() + platform.slice(1);
	}
</script>

<JsonLdHead schemaData={schemaData} />

<SectionOuterContainer class="bg-base-100">
	<SubSectionOuterContainer class="md:py-10">
		<SubSectionInnerContainer class="max-w-7xl py-8">
			<ListingHubBreadcrumb
				hubHref={creatorsIndexHref}
				hubLabel="Creators"
				pageTitle={`${displayName} — Top posts`}
				class="mb-6"
			/>
			<div class="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
				<div class="flex flex-col gap-6 sm:flex-row sm:items-start">
					<Avatar.Root class="size-20 shrink-0 rounded-full">
						<SupabaseUserAvatar
							url={creator.avatarUrl}
							size={80}
							alt={displayName}
							imageOnly
						/>
						<Avatar.Fallback>
							{displayName.charAt(0).toUpperCase()}
						</Avatar.Fallback>
					</Avatar.Root>
					<div>
						<h1 class="mb-1 text-2xl font-bold">Top posts</h1>
						<p class="text-sm text-base-content/60">@{username} · {displayName}</p>
					</div>
				</div>
				<Button variant="outline" href={creatorsIndexHref}>All creators</Button>
			</div>

			<div class="mb-8">
				<CreatorHubSubnav {username} active="top-posts" />
			</div>

			{#if topPosts.length === 0}
				<p
					class="rounded-2xl border border-dashed border-base-content/15 p-8 text-center text-base-content/70"
				>
					No showcased posts yet.
				</p>
			{:else}
				<ul class="space-y-4">
					{#each topPosts as post (post.id)}
						<li class="rounded-2xl border border-base-300/80 bg-base-100 p-4 shadow-sm">
							<div class="flex flex-wrap items-start justify-between gap-2">
								<div class="min-w-0">
									<p class="text-xs font-medium uppercase tracking-wide text-base-content/50">
										{platformLabel(post.platform)}
										{#if post.onChart}
											· On leaderboard
										{/if}
									</p>
									<p class="mt-1 font-semibold text-base-content">
										{post.title?.trim() || post.caption?.trim() || 'Post'}
									</p>
									<p class="mt-1 text-sm text-base-content/70">
										<InternalLink
											href={route(`${getRootPathPublicProducts()}/${post.listingSlug}`)}
											class="link link-hover"
										>
											{post.productName}
										</InternalLink>
									</p>
								</div>
								<div class="text-right text-sm tabular-nums text-base-content/70">
									<span class="font-semibold text-base-content">
										{formatSocialChartCount(post.viewCount)}
									</span>
									<span class="text-base-content/50"> views</span>
								</div>
							</div>
							<div class="mt-3 flex flex-wrap gap-3 text-sm">
								<a
									href={post.postUrl}
									class="link link-primary"
									target="_blank"
									rel="noopener noreferrer"
								>
									Open on {platformLabel(post.platform)}
								</a>
								<span class="text-base-content/50">
									Published {new Date(post.publishedAt).toLocaleDateString()}
								</span>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</SubSectionInnerContainer>
	</SubSectionOuterContainer>
</SectionOuterContainer>