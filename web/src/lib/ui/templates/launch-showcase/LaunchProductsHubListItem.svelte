<script lang="ts">
	import type { LaunchShowcaseProductCatalogItemViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { buildLiveProductHref } from '$lib/launch-showcase/utils/product/buildLaunchShowcaseProductHref';
	import { slugifyLaunchProductTag } from '$lib/launch-showcase/utils/shared/slugifyLaunchProductTag';
	import { getRootPathPublicProductsTag } from '$lib/area-public/constants/getRootPathPublicProducts';
	import { route, url } from '$lib/utils/path';

	import { cn } from '$lib/ui/helpers/common';

	import InternalLink from '$lib/ui/links/InternalLink.svelte';

	type Props = {
		product: LaunchShowcaseProductCatalogItemViewModel;
		class?: string;
	};

	let { product, class: className = '' }: Props = $props();

	const detailHref = $derived(url(buildLiveProductHref(product.slug)));

	function tagHref(label: string): string {
		const slug = slugifyLaunchProductTag(label);
		if (!slug) return '';
		return url(route(getRootPathPublicProductsTag(slug)));
	}
</script>

<article class={cn('border-b border-base-content/12 last:border-b-0', className)}>
	<div class="flex gap-4 px-4 py-4 sm:gap-5 sm:px-5 sm:py-5">
		{#if product.logoUrl}
			<img
				src={product.logoUrl}
				alt=""
				width="56"
				height="56"
				class="size-12 shrink-0 rounded-lg border border-base-content/10 bg-base-200 object-cover sm:size-14"
				loading="lazy"
				decoding="async"
			/>
		{:else}
			<div
				class="flex size-12 shrink-0 items-center justify-center rounded-lg border border-base-content/10 bg-base-200 text-sm font-semibold text-base-content/50 sm:size-14"
				aria-hidden="true"
			>
				{product.name.slice(0, 1).toUpperCase()}
			</div>
		{/if}

		<div class="min-w-0 flex-1 space-y-2">
			<h2 class="text-base font-bold leading-snug tracking-tight text-base-content sm:text-lg">
				<InternalLink href={detailHref} class="hover:underline">
					{product.name}
				</InternalLink>
			</h2>

			{#if product.tagline?.trim()}
				<p class="text-sm leading-relaxed text-base-content/70">{product.tagline}</p>
			{/if}

			{#if product.tags.length > 0}
				<ul class="flex flex-wrap gap-x-3 gap-y-1 text-xs text-base-content/55">
					{#each product.tags.slice(0, 8) as tag (tag)}
						{@const href = tagHref(tag)}
						<li class="inline-flex items-center gap-1">
							<span class="text-[10px] text-base-content/35" aria-hidden="true">◇</span>
							{#if href}
								<a href={href} class="hover:text-base-content hover:underline">{tag}</a>
							{:else}
								<span>{tag}</span>
							{/if}
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	</div>
</article>