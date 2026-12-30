<script lang="ts">
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { launchShowcaseProductPostHasStoredPreview } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostStoredPreview';

	import Button from '$lib/ui/buttons/Button.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		post: LaunchShowcaseProductPostViewModel;
		removing?: boolean;
		onRemove?: () => void;
		class?: string;
	};

	let { post, removing = false, onRemove, class: className = '' }: Props = $props();

	const platformLabel = $derived(
		resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform
	);
	const previewUrl = $derived(post.previewImageUrl?.trim() || null);
	const showPreview = $derived(launchShowcaseProductPostHasStoredPreview(post));
	let previewBroken = $state(false);
</script>

<li class={cn('flex gap-3 text-base-content/80', className)}>
	{#if showPreview && previewUrl && !previewBroken}
		<div
			class="h-16 w-16 shrink-0 overflow-hidden rounded-md border border-base-300/80 bg-base-200"
		>
			<img
				src={previewUrl}
				alt=""
				width="64"
				height="64"
				class={post.platform === 'tiktok' || post.platform === 'instagram'
					? 'h-full w-full object-contain'
					: 'h-full w-full object-cover'}
				loading="lazy"
				decoding="async"
				onerror={() => {
					previewBroken = true;
				}}
			/>
		</div>
	{:else if showPreview}
		<div
			class="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-base-300/80 bg-base-200 text-[10px] uppercase tracking-wide text-base-content/45"
			aria-hidden="true"
		>
			{post.mediaKind}
		</div>
	{/if}
	<div class="min-w-0 flex-1 text-sm">
		<p class="font-medium text-base-content">
			<span class="capitalize">{platformLabel}</span>
			{#if post.title?.trim()}
				<span class="font-normal text-base-content/80"> — {post.title.trim()}</span>
			{/if}
		</p>
		{#if post.caption?.trim()}
			<p class="mt-0.5 line-clamp-2 text-base-content/70">{post.caption.trim()}</p>
		{/if}
		<div class="mt-2 flex flex-wrap items-center gap-2">
			<ExternalLink href={post.postUrl} class="text-primary">
				Open on {platformLabel}
			</ExternalLink>
			{#if onRemove}
				<Button
					type="button"
					variant="ghost"
					size="sm"
					class="h-7 min-h-0 px-2 text-error hover:bg-error/10 hover:text-error"
					disabled={removing}
					onclick={onRemove}
				>
					{removing ? 'Removing…' : 'Remove'}
				</Button>
			{/if}
		</div>
	</div>
</li>