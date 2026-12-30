<script lang="ts">
	import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';
	import type { LaunchShowcaseProductPostDisplayMode } from '$lib/launch-showcase/utils/product/publicLaunchShowcaseProductPostDisplayMode';
	import { launchShowcaseRepository } from '$lib/launch-showcase/index';
	import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { resolveLaunchShowcaseEmbedPlatform } from '$lib/launch-showcase/utils/embed/resolveLaunchShowcaseEmbedPlatform';
	import {
		activateMetaOEmbedMarkup,
		splitMetaOEmbedHtml
	} from '$lib/launch-showcase/utils/embed/processMetaOEmbedHtml';

	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		postUrl: string;
		platform: LaunchShowcasePlatformFilter;
		displayMode: LaunchShowcaseProductPostDisplayMode;
		/** Persisted showcase preview (R2) — shown when official oEmbed is unavailable. */
		fallbackPreviewImageUrl?: string | null;
		class?: string;
	};

	let {
		postUrl,
		platform,
		displayMode,
		fallbackPreviewImageUrl = null,
		class: className = ''
	}: Props = $props();

	const storedPreviewUrl = $derived(fallbackPreviewImageUrl?.trim() || null);

	const platformLabel = $derived(
		resolveLaunchShowcaseLeadPostPlatformLabel(platform) ?? platform
	);

	const embedProvider = $derived(resolveLaunchShowcaseEmbedPlatform(platform));
	const shouldFetchEmbed = $derived(displayMode === 'embed' && embedProvider === 'meta');

	let embedMarkup = $state('');
	let embedScriptSrcs = $state<string[]>([]);
	let loading = $state(false);
	let failed = $state(false);
	let fallbackPreviewBroken = $state(false);
	let embedRoot = $state<HTMLElement | null>(null);

	$effect(() => {
		const url = postUrl.trim();
		if (!shouldFetchEmbed || !url) {
			embedMarkup = '';
			embedScriptSrcs = [];
			loading = false;
			failed = false;
			return;
		}

		let cancelled = false;
		loading = true;
		failed = false;
		fallbackPreviewBroken = false;
		embedMarkup = '';
		embedScriptSrcs = [];

		void (async () => {
			try {
				const result = await launchShowcaseRepository.fetchPostEmbed(url);
				if (cancelled) return;
				if (!result?.html?.trim()) {
					failed = true;
					return;
				}
				const split = splitMetaOEmbedHtml(result.html);
				embedMarkup = split.markup;
				embedScriptSrcs = split.scriptSrcs;
				failed = false;
			} catch {
				if (!cancelled) {
					failed = true;
					embedMarkup = '';
					embedScriptSrcs = [];
				}
			} finally {
				if (!cancelled) {
					loading = false;
				}
			}
		})();

		return () => {
			cancelled = true;
			loading = false;
		};
	});

	$effect(() => {
		if (!embedMarkup || !embedRoot) return;
		const root = embedRoot;
		const scripts = embedScriptSrcs;
		void activateMetaOEmbedMarkup(root, scripts);
	});
</script>

{#if displayMode === 'embed'}
	<div
		class={cn(
			'overflow-hidden rounded-xl border border-base-300/70 bg-base-100',
			className
		)}
		data-testid="launch-showcase-post-embed"
	>
		{#if loading}
			<div
				class="flex min-h-[12rem] items-center justify-center px-4 py-8 text-sm text-base-content/55"
				role="status"
			>
				Loading official embed…
			</div>
		{:else if embedMarkup}
			<div class="min-w-0 p-2 sm:p-3" bind:this={embedRoot}>
				<!-- Meta oEmbed HTML is sanitized server-side; loader scripts are injected separately. -->
				{@html embedMarkup}
			</div>
		{:else if failed}
			{#if storedPreviewUrl && !fallbackPreviewBroken}
				<div class="bg-base-200 p-2 sm:p-3">
					<img
						src={storedPreviewUrl}
						alt=""
						width="640"
						height="360"
						class="max-h-80 w-full rounded-lg object-cover"
						loading="lazy"
						decoding="async"
						onerror={() => {
							fallbackPreviewBroken = true;
						}}
					/>
				</div>
			{:else}
				<div class="px-4 py-6 text-center text-sm text-base-content/70">
					<p>Official embed is unavailable for this post.</p>
				</div>
			{/if}
		{/if}

		{#if embedMarkup || failed}
			<p class="border-t border-base-300/60 px-4 py-2 text-center text-xs text-base-content/55">
				<ExternalLink href={postUrl} class="link link-primary" trusted>
					View on {platformLabel}
				</ExternalLink>
			</p>
		{/if}
	</div>
{/if}