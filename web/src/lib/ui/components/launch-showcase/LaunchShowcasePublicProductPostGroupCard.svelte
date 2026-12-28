<script lang="ts">
	import { untrack } from 'svelte';

	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import LaunchShowcaseCommunityNoteCard from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteCard.svelte';
	import LaunchShowcaseProductPostGroupCommunity from '$lib/ui/components/launch-showcase/LaunchShowcaseProductPostGroupCommunity.svelte';
	import LaunchShowcasePublicProductPostCard from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPostCard.svelte';
	import { communityNotesForLaunchShowcaseProductPostExport } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExportNotes';
	import * as Collapsible from '$lib/ui/collapsible/index.js';
	import { cn } from '$lib/ui/helpers/common';

	type PostGroup = LaunchShowcaseProductPageViewModel['postGroups'][number];

	type Props = {
		group: PostGroup;
		listingSlug: string;
		productName: string;
		defaultOpen?: boolean;
		communityBinding: PublicLaunchProductPostGroupCommunityBindingViewModel | null;
		showPostGroupCommunity: boolean;
	};

	let {
		group,
		listingSlug,
		productName,
		defaultOpen = false,
		communityBinding,
		showPostGroupCommunity
	}: Props = $props();

	let postsOpen = $state(untrack(() => defaultOpen));

	const publishedLabel = $derived(
		group.publishedAt
			? new Date(group.publishedAt).toLocaleDateString(undefined, {
					year: 'numeric',
					month: 'short',
					day: 'numeric'
				})
			: null
	);

	const postCount = $derived(group.posts.length);

	const noteCount = $derived.by(() => {
		if (communityBinding) {
			const vm = communityBinding.panelVm;
			if (vm.notesEmpty) return 0;
			return vm.feed.length + (vm.hero ? 1 : 0);
		}
		return group.communityNotes.length;
	});

	const accordionLabel = $derived.by(() => {
		const postPart = `${postCount} post${postCount === 1 ? '' : 's'}`;
		const notePart = `${noteCount} community note${noteCount === 1 ? '' : 's'}`;
		return `${postPart} · ${notePart}`;
	});

	const readOnlyHeroNote = $derived(group.communityNotes[0] ?? null);

	const exportNotes = $derived(
		communityNotesForLaunchShowcaseProductPostExport(group, communityBinding)
	);
</script>

<article
	class="scroll-mt-28 rounded-xl border border-base-300/80 bg-base-100 shadow-sm transition-shadow hover:shadow-md"
>
	<div class="flex flex-wrap items-center justify-between gap-2 border-b border-base-300/60 px-4 py-3 sm:px-5">
		<div class="min-w-0">
			{#if publishedLabel}
				<p class="text-sm font-semibold text-base-content">Published {publishedLabel}</p>
			{:else}
				<p class="text-sm font-semibold text-base-content">Showcase post group</p>
			{/if}
		</div>
		{#if group.onChart}
			<span class="badge badge-primary badge-sm">On leaderboard</span>
		{/if}
	</div>

	{#if postCount > 0}
		<Collapsible.Root
			class="border-t border-base-300/60"
			open={postsOpen}
			onOpenChange={(open) => {
				postsOpen = open;
			}}
		>
			<div class="px-4 py-3 sm:px-5">
				<Collapsible.Trigger
					class="flex w-full items-center justify-between gap-2 text-left text-sm font-semibold text-base-content transition-colors hover:text-primary"
				>
					<span>{accordionLabel}</span>
					<AbstractIcon
						name={icons.ChevronDown.name}
						class={cn(
							'size-4 shrink-0 text-base-content/55 transition-transform',
							postsOpen && 'rotate-180'
						)}
						width="16"
						height="16"
						aria-hidden="true"
					/>
				</Collapsible.Trigger>
			</div>
			<Collapsible.Content class="space-y-4 px-4 pb-5 pt-0 sm:px-5">
				<div class="flex gap-3 overflow-x-auto pb-1 snap-x snap-mandatory" role="list">
					{#each group.posts as post (post.id)}
						<LaunchShowcasePublicProductPostCard
							{post}
							exportContext={{
								listingSlug,
								productName,
								postGroupId: group.id,
								publishedAt: group.publishedAt,
								onChart: group.onChart,
								communityNotes: exportNotes
							}}
						/>
					{/each}
				</div>

				{#if showPostGroupCommunity && communityBinding}
					<LaunchShowcaseProductPostGroupCommunity
						panelVm={communityBinding.panelVm}
						handlers={communityBinding.handlers}
						class="mt-0"
					/>
				{:else if readOnlyHeroNote}
					<div class="rounded-xl border border-base-300/70 bg-base-200/40 p-3">
						<p class="text-xs font-semibold tracking-wide text-base-content/55 uppercase">
							Community note
						</p>
						<div class="mt-3">
							<LaunchShowcaseCommunityNoteCard note={readOnlyHeroNote} spotlightKind="default" />
						</div>
					</div>
				{:else if showPostGroupCommunity}
					<p class="text-xs text-base-content/55">
						Sign in to read and post community notes on this showcase.
					</p>
				{/if}
			</Collapsible.Content>
		</Collapsible.Root>
	{/if}
</article>