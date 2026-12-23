<script lang="ts">
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';

	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		post: LaunchShowcaseProductPostViewModel;
		class?: string;
	};

	let { post, class: className = '' }: Props = $props();

	const platformLabel = $derived(
		resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform
	);

	const titleText = $derived(post.title?.trim() || platformLabel);

	const captionPlain = $derived(post.caption?.trim() ?? '');
</script>

<article
	class={cn(
		'flex h-full w-[13.5rem] shrink-0 snap-start flex-col rounded-xl border border-base-300/80 bg-base-100 p-3 shadow-sm transition-shadow hover:shadow-md sm:w-[15rem]',
		className
	)}
>
	<div class="flex items-start justify-between gap-2">
		<h3 class="line-clamp-2 text-sm font-bold leading-snug text-base-content">{titleText}</h3>
		<ExternalLink
			href={post.postUrl}
			class="shrink-0 text-base-content/45 transition-colors hover:text-primary"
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

	<p class="mt-1 text-xs font-medium tracking-wide text-base-content/55 uppercase">{platformLabel}</p>

	{#if captionPlain}
		<p class="mt-2 line-clamp-4 flex-1 text-xs leading-relaxed text-base-content/70">
			{captionPlain}
		</p>
	{/if}

	<div class="mt-3 flex flex-wrap gap-1">
		<span class="badge badge-xs badge-ghost capitalize">{post.mediaKind}</span>
	</div>
</article>