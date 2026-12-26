<script lang="ts">
	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import LaunchShowcasePublicProductPostGroupCard from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPostGroupCard.svelte';

	type Props = {
		listingSlug: string;
		productName: string;
		postGroups: LaunchShowcaseProductPageViewModel['postGroups'];
		postGroupCommunityById: Record<string, PublicLaunchProductPostGroupCommunityBindingViewModel>;
		showPostGroupCommunity: boolean;
	};

	let { listingSlug, productName, postGroups, postGroupCommunityById, showPostGroupCommunity }: Props =
		$props();
</script>

{#if postGroups.length === 0}
	<p class="mt-3 text-sm text-base-content/70">No posts on this listing yet.</p>
{:else}
	<div class="mt-4 flex flex-col gap-4">
		{#each postGroups as group, index (group.id)}
			<LaunchShowcasePublicProductPostGroupCard
				{group}
				{listingSlug}
				{productName}
				defaultOpen={index === 0}
				communityBinding={postGroupCommunityById[group.id] ?? null}
				{showPostGroupCommunity}
			/>
		{/each}
	</div>
{/if}