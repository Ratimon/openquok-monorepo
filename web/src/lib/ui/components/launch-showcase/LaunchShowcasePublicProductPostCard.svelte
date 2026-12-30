<script lang="ts">
	import type { LaunchShowcaseProductPostExportContext } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExport';
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';

	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import LaunchShowcaseProductPostExportMenu from '$lib/ui/components/launch-showcase/LaunchShowcaseProductPostExportMenu.svelte';
	import LaunchShowcasePostEmbed from '$lib/ui/components/launch-showcase/LaunchShowcasePostEmbed.svelte';
	import { launchShowcaseProductPostHasStoredPreview } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostStoredPreview';
	import { resolveLaunchShowcasePreviewFrame } from '$lib/launch-showcase/utils/product/launchShowcasePreviewFrame';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		post: LaunchShowcaseProductPostViewModel;
		exportContext: LaunchShowcaseProductPostExportContext;
		class?: string;
	};

	let { post, exportContext, class: className = '' }: Props = $props();

	const platformLabel = $derived(
		resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform
	);

	const titleText = $derived(post.title?.trim() || platformLabel);

	const captionPlain = $derived(post.caption?.trim() ?? '');
	const previewImageUrl = $derived(post.previewImageUrl?.trim() || null);
	const useEmbed = $derived(post.displayMode === 'embed');
	const hasStoredPreview = $derived(launchShowcaseProductPostHasStoredPreview(post));
	const showPreviewImage = $derived(!useEmbed && hasStoredPreview);
	const embedFallbackPreviewUrl = $derived(hasStoredPreview ? previewImageUrl : null);
	const previewFrame = $derived(resolveLaunchShowcasePreviewFrame(post.platform));
</script>

<article
	class={cn(
		'flex h-full w-[13.5rem] shrink-0 snap-start flex-col rounded-xl border border-base-300/80 bg-base-100 p-3 shadow-sm transition-shadow hover:shadow-md sm:w-[15rem]',
		className
	)}
>
	<div class="flex items-start justify-between gap-2">
		<h3 class="line-clamp-2 min-w-0 flex-1 text-sm font-bold leading-snug text-base-content">
			{titleText}
		</h3>
		<div class="flex shrink-0 items-center gap-1">
			<LaunchShowcaseProductPostExportMenu {post} {exportContext} />
			<ExternalLink
				href={post.postUrl}
				class="text-base-content/45 transition-colors hover:text-primary"
				aria-label="Open post on {platformLabel}"
				trusted
			>
				<AbstractIcon
					name={icons.ArrowRight.name}
					class="size-4 -rotate-45"
					width="16"
					height="16"
					aria-hidden="true"
				/>
			</ExternalLink>
		</div>
	</div>

	<p class="mt-1 text-xs font-medium tracking-wide text-base-content/55 uppercase">{platformLabel}</p>

	{#if useEmbed}
		<LaunchShowcasePostEmbed
			postUrl={post.postUrl}
			platform={post.platform}
			displayMode={post.displayMode}
			fallbackPreviewImageUrl={embedFallbackPreviewUrl}
			class="mt-2"
		/>
	{/if}

	{#if showPreviewImage && previewImageUrl}
		<div class={previewFrame.containerClass}>
			<img
				src={previewImageUrl}
				alt=""
				width={previewFrame.width}
				height={previewFrame.height}
				class={previewFrame.imageClass}
				loading="lazy"
				decoding="async"
			/>
		</div>
	{/if}

	{#if !useEmbed && captionPlain}
		<p class="mt-2 line-clamp-4 flex-1 text-base leading-relaxed text-base-content/90 sm:text-lg">
			{captionPlain}
		</p>
	{/if}

	<div class="mt-3 flex flex-wrap gap-1">
		<span class="badge badge-xs badge-ghost capitalize">{post.mediaKind}</span>
	</div>
</article>