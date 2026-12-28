<script lang="ts">
	import type { LaunchShowcasePublicConnectedChannelViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import { socialProviderDisplayLabel, socialProviderIcon } from '$data/social-providers';
	import { showcasePlatformLabel } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import { toast } from '$lib/ui/sonner';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import IntegrationChannelPicture from '$lib/ui/components/posts/IntegrationChannelPicture.svelte';
	import LaunchShowcasePublicChartChannelShareDialog from '$lib/ui/components/launch-showcase/LaunchShowcasePublicChartChannelShareDialog.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		channel: LaunchShowcasePublicConnectedChannelViewModel;
		class?: string;
	};

	let { channel, class: className = '' }: Props = $props();

	let shareOpen = $state(false);
	let copyBusy = $state(false);

	const iconId = $derived(
		channel.identifier?.trim() ? channel.identifier.trim().toLowerCase() : (channel.platform ?? 'x')
	);
	const providerIcon = $derived(socialProviderIcon(iconId));
	const platformLabel = $derived(
		channel.platform ? showcasePlatformLabel(channel.platform as LaunchShowcasePlatformFilter) : socialProviderDisplayLabel(iconId)
	);
	const profileUrl = $derived(channel.profileUrl?.trim() || '');
	const canLink = $derived(Boolean(profileUrl));

	async function copyProfileUrl(): Promise<void> {
		if (!canLink || copyBusy) return;
		copyBusy = true;
		try {
			const ok = await copyToClipboard(profileUrl);
			if (ok) toast.success('Profile link copied.');
			else toast.error('Could not copy link.');
		} finally {
			copyBusy = false;
		}
	}
</script>

<div
	class={cn(
		'inline-flex max-w-full w-fit min-w-0 flex-wrap items-stretch overflow-hidden rounded-full border border-base-300 bg-base-100 text-base-content shadow-sm sm:flex-nowrap',
		className
	)}
>
	<div class="relative my-1 ml-1.5 h-8 w-8 shrink-0 self-center">
		<div class="relative h-full w-full overflow-hidden rounded-full ring-1 ring-base-300/80">
			<IntegrationChannelPicture
				profilePictureUrl={channel.pictureUrl}
				alt=""
				class="h-full w-full object-cover"
				fallbackIcon={providerIcon}
			/>
		</div>
		<span
			class="absolute -bottom-0.5 -right-0.5 z-[1] flex size-[14px] items-center justify-center rounded-full border border-base-300 bg-base-100 shadow-sm"
			aria-hidden="true"
		>
			<AbstractIcon name={providerIcon} class="size-2.5" width="10" height="10" />
		</span>
	</div>

	<div class="flex min-w-0 max-w-[11rem] shrink self-center flex-col justify-center py-1 pl-2 pr-1 sm:max-w-[14rem]">
		<div class="truncate text-sm font-medium text-base-content">{channel.label}</div>
		<div class="truncate text-xs text-base-content/55">
			{platformLabel}
			{#if channel.displayHandle}
				· {channel.displayHandle}
			{/if}
		</div>
	</div>

	<div
		class="flex shrink-0 flex-wrap items-center gap-0.5 border-l border-base-300 bg-base-100 py-0.5 pl-0.5 pr-1 sm:gap-0"
	>
		{#if canLink}
			<ExternalLink
				href={profileUrl}
				trusted
				follow
				ariaLabel="Visit {channel.label} on {platformLabel}"
				class="inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium text-base-content transition-colors hover:bg-base-200/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
			>
				<AbstractIcon name={icons.Link.name} class="size-3.5" width="14" height="14" aria-hidden="true" />
				<span class="hidden sm:inline">Visit</span>
			</ExternalLink>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="h-8 gap-1 px-2 text-xs"
				aria-label="Share {channel.label}"
				onclick={() => (shareOpen = true)}
			>
				<AbstractIcon name={icons.Share2.name} class="size-3.5" width="14" height="14" />
				<span class="hidden sm:inline">Share</span>
			</Button>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="h-8 gap-1 px-2 text-xs"
				disabled={copyBusy}
				aria-label="Copy profile URL for {channel.label}"
				onclick={() => void copyProfileUrl()}
			>
				<AbstractIcon name={icons.Copy.name} class="size-3.5" width="14" height="14" />
				<span class="hidden sm:inline">Copy URL</span>
			</Button>
		{/if}
	</div>
</div>

{#if canLink}
	<LaunchShowcasePublicChartChannelShareDialog
		bind:open={shareOpen}
		channelLabel={channel.label}
		profileUrl={profileUrl}
		pictureUrl={channel.pictureUrl}
	/>
{/if}