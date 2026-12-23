<script lang="ts">
	import type {
		LaunchShowcasePlatformFilter,
		LaunchShowcaseProductPageViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { showcasePlatformLabel } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import { resolveLaunchProductPublicSocialSurface } from '$lib/launch-showcase/utils/product/resolveLaunchProductPublicSocialSurface';

	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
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

	const hasVerified = $derived(surface.verifiedChannels.length > 0);
	const hasMore = $derived(surface.moreLinks.length > 0);
	const hasAny = $derived(hasVerified || hasMore);

	function channelIconIdentifier(
		identifier: string,
		platform: LaunchShowcasePlatformFilter | null
	): string {
		if (identifier.trim()) return identifier.trim().toLowerCase();
		return platform ?? 'x';
	}

	function channelPlatformLabel(
		identifier: string,
		platform: LaunchShowcasePlatformFilter | null
	): string {
		if (platform) {
			return showcasePlatformLabel(platform);
		}
		return socialProviderDisplayLabel(identifier);
	}
</script>

{#if hasAny}
	<div class={cn('mt-8 space-y-6', className)}>
		{#if hasVerified}
			<div>
				<h3 class="text-sm font-semibold text-base-content">Publishing on the chart</h3>
				<p class="mt-1 text-xs text-base-content/60">
					OpenQuok-verified channels this listing uses for chart posts.
				</p>
				<ul class="mt-3 flex flex-col gap-2">
					{#each surface.verifiedChannels as channel (channel.identifier + channel.label)}
						{@const href = channel.profileUrl}
						{@const iconId = channelIconIdentifier(channel.identifier, channel.platform)}
						<li>
							{#if href}
								<ExternalLink
									{href}
									class="flex items-center gap-3 rounded-xl border border-base-300/80 bg-base-100 px-3 py-2.5 text-sm font-medium text-base-content transition-colors hover:border-primary/40 hover:bg-base-200/40"
									trusted
								>
									<AbstractIcon
										name={socialProviderIcon(iconId)}
										class="size-5 shrink-0 text-base-content"
										width="20"
										height="20"
										aria-hidden="true"
									/>
									<span class="min-w-0 flex-1">
										<span class="block truncate">{channel.label}</span>
										<span class="block truncate text-xs font-normal text-base-content/55">
											{channelPlatformLabel(channel.identifier, channel.platform)}
											{#if channel.displayHandle}
												· {channel.displayHandle}
											{/if}
										</span>
									</span>
								</ExternalLink>
							{:else}
								<div
									class="flex items-center gap-3 rounded-xl border border-base-300/80 bg-base-100 px-3 py-2.5 text-sm"
								>
									<AbstractIcon
										name={socialProviderIcon(iconId)}
										class="size-5 shrink-0 text-base-content"
										width="20"
										height="20"
										aria-hidden="true"
									/>
									<span class="min-w-0 flex-1">
										<span class="block truncate font-medium text-base-content">{channel.label}</span>
										<span class="block truncate text-xs text-base-content/55">
											{channelPlatformLabel(channel.identifier, channel.platform)}
										</span>
									</span>
								</div>
							{/if}
						</li>
					{/each}
				</ul>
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