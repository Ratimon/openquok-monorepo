<script lang="ts">
	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { groupLaunchProductPostsByChannel } from '$lib/launch-showcase/utils/product/groupLaunchProductPostsByChannel';

	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import LaunchShowcasePublicProductPostThreadCard from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductPostThreadCard.svelte';
	import * as Tooltip from '$lib/ui/tooltip';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		listingSlug: string;
		productName: string;
		productVm: Pick<LaunchShowcaseProductPageViewModel, 'postGroups' | 'connectedChannels'>;
		postGroupCommunityById: Record<string, PublicLaunchProductPostGroupCommunityBindingViewModel>;
		showPostGroupCommunity: boolean;
	};

	let {
		listingSlug,
		productName,
		productVm,
		postGroupCommunityById,
		showPostGroupCommunity
	}: Props = $props();

	const channelSections = $derived(
		groupLaunchProductPostsByChannel({
			postGroups: productVm.postGroups,
			connectedChannels: productVm.connectedChannels
		})
	);

	const postGroupById = $derived.by(() => {
		const map = new Map<string, LaunchShowcaseProductPageViewModel['postGroups'][number]>();
		for (const group of productVm.postGroups) {
			map.set(group.id, group);
		}
		return map;
	});
</script>

{#if productVm.postGroups.length === 0}
	<p class="mt-3 text-sm text-base-content/70">No posts on this listing yet.</p>
{:else if channelSections.length === 0}
	<p class="mt-3 text-sm text-base-content/70">No posts on this listing yet.</p>
{:else}
	<div class="mt-4 flex flex-col gap-8">
		{#each channelSections as section (section.platform)}
			{@const platformLabel = socialProviderDisplayLabel(section.channelIdentifier)}
			<section aria-labelledby="channel-posts-{section.platform}">
				<div class="flex items-center gap-2">
					<Tooltip.Provider delayDuration={200}>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props: tooltipProps })}
									{@const { class: tooltipClass, ...tooltipRest } = tooltipProps}
									<div
										{...tooltipRest}
										class={cn(
											'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-base-200/70 text-base-content',
											String(tooltipClass ?? '')
										)}
										aria-label={platformLabel}
									>
										<AbstractIcon
											name={socialProviderIcon(section.channelIdentifier)}
											class="size-6"
											width="24"
											height="24"
											aria-hidden="true"
										/>
									</div>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content side="top" sideOffset={6}>{platformLabel}</Tooltip.Content>
						</Tooltip.Root>
					</Tooltip.Provider>
					<h3 id="channel-posts-{section.platform}" class="text-sm font-semibold text-base-content">
						{section.channelLabel}
						<span class="font-normal text-base-content/55">· {platformLabel}</span>
					</h3>
				</div>

				<ul class="mt-3 flex list-none flex-col gap-4 p-0">
					{#each section.items as item (item.post.id)}
						{@const group = postGroupById.get(item.postGroupId)}
						{#if group}
							<li>
								<LaunchShowcasePublicProductPostThreadCard
									{item}
									channelLabel={section.channelLabel}
									channelIdentifier={section.channelIdentifier}
									pictureUrl={section.pictureUrl}
									{listingSlug}
									{productName}
									postGroup={group}
									communityBinding={postGroupCommunityById[item.postGroupId] ?? null}
									{showPostGroupCommunity}
								/>
							</li>
						{/if}
					{/each}
				</ul>
			</section>
		{/each}
	</div>
{/if}