<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	import { cn, type WithElementRef } from '$lib/ui/helpers/common';

	import { getEmblaContext } from './carouselContext';

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithElementRef<HTMLAttributes<HTMLDivElement>> = $props();

	const emblaCtx = getEmblaContext('<Carousel.Item/>');
</script>

<div
	bind:this={ref}
	role="group"
	aria-roledescription="slide"
	data-embla-slide=""
	class={cn(
		'min-w-0 shrink-0 grow-0 basis-full',
		emblaCtx.orientation === 'horizontal' ? 'w-full ps-4' : 'h-full pt-4',
		className
	)}
	{...restProps}
>
	{@render children?.()}
</div>