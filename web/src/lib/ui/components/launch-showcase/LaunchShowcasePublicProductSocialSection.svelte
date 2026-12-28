<script lang="ts">
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { groupPublicChartChannelsByIdentifier } from '$lib/launch-showcase/utils/product/groupPublicChartChannelsByIdentifier';
	import { resolveLaunchProductPublicSocialSurface } from '$lib/launch-showcase/utils/product/resolveLaunchProductPublicSocialSurface';

	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import LaunchShowcasePublicChartChannelRow from '$lib/ui/components/launch-showcase/LaunchShowcasePublicChartChannelRow.svelte';
	import * as Tooltip from '$lib/ui/tooltip';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		productVm: LaunchShowcaseProductPageViewModel;
		class?: string;
	};

	let { productVm, class: className = '' }: Props = $props();

	const surface = $derived(
		resolveLaunchProductPublicSocialSurface({
			connectedChannels: productVm.connectedChannels,
			socialLinks: productVm.profile.socialLinks
		})
	);

	const platformGroups = $derived(groupPublicChartChannelsByIdentifier(surface.verifiedChannels));

	const hasVerified = $derived(surface.verifiedChannels.length > 0);
	const hasMore = $derived(surface.moreLinks.length > 0);
	const hasAny = $derived(hasVerified || hasMore);
</script>

{#if hasAny}
	<div class={cn('mt-8 space-y-6', className)}>
		{#if hasVerified}
			<div>
				<h3 class="text-sm font-semibold text-base-content">Verified social channels</h3>
				<Tooltip.Provider delayDuration={200}>
					<div class="mt-3 divide-y divide-base-300 rounded-xl border border-base-300/80 bg-base-100/50 px-3 sm:px-4">
						{#each platformGroups as group (group.identifier)}
							{@const platformLabel = socialProviderDisplayLabel(group.identifier)}
							<div class="flex w-full flex-wrap items-start gap-3 py-4 first:pt-3 last:pb-3">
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
													name={socialProviderIcon(group.identifier)}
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
								<ul class="flex min-w-0 flex-1 list-none flex-col gap-2 p-0 sm:flex-row sm:flex-wrap sm:items-center">
									{#each group.channels as channel (channel.identifier + channel.label + (channel.displayHandle ?? ''))}
										<li class="w-fit max-w-full">
											<LaunchShowcasePublicChartChannelRow {channel} />
										</li>
									{/each}
								</ul>
							</div>
						{/each}
					</div>
				</Tooltip.Provider>
			</div>
		{/if}

		{#if hasMore}
			<div>
				<h3 class="text-sm font-semibold text-base-content">More links</h3>
				<ul class="mt-2 flex flex-wrap gap-2">
					{#each surface.moreLinks as link (link.key)}
						<li>
							<ExternalLink
								href={link.url}
								class="badge badge-lg badge-outline gap-1.5 border-base-300/80 px-3 py-3 font-medium hover:border-primary/50"
								trusted
							>
								{link.label}
							</ExternalLink>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
{/if}