<script lang="ts">
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { launchShowcaseYoutubeVideoId } from '$lib/launch-showcase/utils/product/launchShowcaseYoutubeVideoId';

	import { icons } from '$data/icons';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		galleryUrls: string[];
		leadPost: LaunchShowcaseProductPostViewModel | null;
		launchVideoUrl: string | null;
		productName: string;
		openGalleryAtIndex: (index: number) => void;
	};

	let { galleryUrls, leadPost, launchVideoUrl, productName, openGalleryAtIndex }: Props = $props();

	const youtubeId = $derived.by(() => {
		if (leadPost?.platform === 'youtube' && leadPost.postUrl) {
			return launchShowcaseYoutubeVideoId(leadPost.postUrl);
		}
		if (launchVideoUrl) {
			return launchShowcaseYoutubeVideoId(launchVideoUrl);
		}
		return null;
	});

	const gallerySide = $derived(galleryUrls.slice(youtubeId ? 0 : 1, youtubeId ? 2 : 3));
	const gallerySideStartIndex = $derived(youtubeId ? 0 : 1);
	const galleryOverflow = $derived(
		Math.max(0, galleryUrls.length - (youtubeId ? gallerySide.length : 1 + gallerySide.length))
	);
</script>

{#snippet galleryThumb(
	url: string,
	galleryIndex: number,
	thumbIndex: number,
	showOverflow: boolean
)}
	<button
		type="button"
		class="group relative min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-200 text-left transition hover:ring-2 hover:ring-primary/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
		aria-label="Open screenshot {galleryIndex + 1}{showOverflow && galleryOverflow > 0
			? ` and ${galleryOverflow} more`
			: ''}"
		onclick={(event) => {
			event.preventDefault();
			event.stopPropagation();
			openGalleryAtIndex(galleryIndex);
		}}
	>
		<img
			src={url}
			alt=""
			class="pointer-events-none aspect-[4/3] w-full object-cover transition group-hover:scale-[1.02]"
			loading="lazy"
		/>
		<div
			class="pointer-events-none absolute inset-0 bg-base-content/0 transition group-hover:bg-base-content/15"
		></div>
		{#if showOverflow && galleryOverflow > 0}
			<div
				class="pointer-events-none absolute inset-0 flex items-center justify-center bg-base-content/50 text-sm font-semibold text-base-100"
			>
				<span class="flex items-center gap-1.5">
					<AbstractIcon name={icons.Images.name} width="16" height="16" aria-hidden="true" />
					+{galleryOverflow} more
				</span>
			</div>
		{/if}
	</button>
{/snippet}

{#if youtubeId || galleryUrls.length > 0}
	<div class={cn('w-full min-w-0 max-w-full')}>
		{#if youtubeId}
			<div
				class="grid w-full min-w-0 max-w-full grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,9.5rem)] md:items-start"
			>
				<div
					class="relative aspect-video min-h-0 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-base-300 bg-base-200"
				>
					<iframe
						class="absolute inset-0 h-full w-full max-w-full border-0"
						src="https://www.youtube-nocookie.com/embed/{youtubeId}"
						title="{productName} launch video"
						allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
						allowfullscreen
						loading="lazy"
					></iframe>
				</div>
				{#if gallerySide.length > 0}
					<div class="grid min-h-0 min-w-0 grid-cols-2 gap-3 md:grid-cols-1 md:content-start md:gap-3">
						{#each gallerySide as url, thumbIndex (url + thumbIndex)}
							{@render galleryThumb(
								url,
								gallerySideStartIndex + thumbIndex,
								thumbIndex,
								thumbIndex === gallerySide.length - 1
							)}
						{/each}
					</div>
				{/if}
			</div>
		{:else}
			<div
				class="grid w-full min-w-0 max-w-full grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] md:items-stretch"
			>
				<button
					type="button"
					class="group relative min-w-0 overflow-hidden rounded-2xl border border-base-300 bg-base-200 text-left transition hover:ring-2 hover:ring-primary/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
					aria-label="Open screenshot 1"
					onclick={(event) => {
						event.preventDefault();
						event.stopPropagation();
						openGalleryAtIndex(0);
					}}
				>
					<img
						src={galleryUrls[0]}
						alt=""
						class="pointer-events-none aspect-video w-full object-cover transition group-hover:scale-[1.01]"
						loading="eager"
					/>
				</button>
				{#if gallerySide.length > 0}
					<div class="grid min-h-0 min-w-0 grid-cols-2 gap-3 md:grid-cols-1 md:content-start md:gap-3">
						{#each gallerySide as url, thumbIndex (url + thumbIndex)}
							{@render galleryThumb(
								url,
								gallerySideStartIndex + thumbIndex,
								thumbIndex,
								thumbIndex === gallerySide.length - 1
							)}
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
{/if}