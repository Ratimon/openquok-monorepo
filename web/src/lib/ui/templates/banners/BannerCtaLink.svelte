<script lang="ts">
	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import { cn } from '$lib/ui/helpers/common';
	import { hostedMarketingAnchorAttrs } from '$lib/utils/hostedMarketingHref';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	type BannerCtaVariant = 'accent' | 'inverted' | 'outline';

	type Props = {
		ctaText: string;
		ctaHref: string;
		variant?: BannerCtaVariant;
		class?: string;
	};

	let { ctaText, ctaHref, variant = 'accent', class: className }: Props = $props();

	const marketing = $derived(hostedMarketingAnchorAttrs(ctaHref, page.url.origin));

	const variantClass = $derived(
		variant === 'inverted'
			? 'bg-white text-neutral-950 hover:bg-white/90'
			: variant === 'outline'
				? 'border border-base-300 bg-base-100 text-base-content shadow-sm hover:bg-base-200/80'
				: 'bg-accent text-accent-content hover:bg-accent/90'
	);

	const shapeClass = $derived(variant === 'outline' ? 'rounded-lg' : 'rounded-full');
</script>

<a
	href={marketing.href}
	target={marketing.target}
	rel={marketing.rel}
	data-sveltekit-preload-data="off"
	class={cn(
		'inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold transition-colors',
		shapeClass,
		variantClass,
		className
	)}
>
	{ctaText}
	{#if variant === 'outline'}
		<AbstractIcon name={icons.ArrowRight.name} class="size-4 shrink-0 opacity-70" width="16" height="16" />
	{:else}
		<AbstractIcon name={icons.ChevronRight.name} class="size-4 shrink-0" width="16" height="16" />
		<AbstractIcon
			name={icons.ChevronRight.name}
			class="-ms-2 size-4 shrink-0"
			width="16"
			height="16"
			aria-hidden="true"
		/>
	{/if}
</a>
