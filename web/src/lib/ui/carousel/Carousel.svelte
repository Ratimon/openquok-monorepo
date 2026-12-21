<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import type { EmblaOptionsType, EmblaPluginType } from 'embla-carousel';

	import { cn } from '$lib/ui/helpers/common';

	import { setEmblaContext, type CarouselAPI } from './carouselContext';

	type Props = {
		opts?: EmblaOptionsType;
		plugins?: EmblaPluginType[];
		orientation?: 'horizontal' | 'vertical';
		setApi?: (api: CarouselAPI) => void;
		class?: string;
		children: import('svelte').Snippet;
	} & HTMLAttributes<HTMLDivElement>;

	let {
		opts = {},
		plugins = [],
		orientation = 'horizontal',
		setApi,
		class: className,
		children,
		...restProps
	}: Props = $props();

	let api = $state<CarouselAPI | undefined>(undefined);
	let canScrollPrev = $state(false);
	let canScrollNext = $state(false);

	function refreshScrollState(emblaApi: CarouselAPI): void {
		canScrollPrev = emblaApi.canScrollPrev();
		canScrollNext = emblaApi.canScrollNext();
	}

	function onInit(event: CustomEvent<CarouselAPI>): void {
		api = event.detail;
		setApi?.(event.detail);
		refreshScrollState(event.detail);
		event.detail.on('select', () => refreshScrollState(event.detail));
		event.detail.on('reInit', () => refreshScrollState(event.detail));
	}

	setEmblaContext({
		get api() {
			return api;
		},
		get options() {
			return opts;
		},
		get plugins() {
			return plugins;
		},
		get orientation() {
			return orientation;
		},
		onInit,
		scrollPrev: () => api?.scrollPrev(),
		scrollNext: () => api?.scrollNext(),
		get canScrollPrev() {
			return canScrollPrev;
		},
		get canScrollNext() {
			return canScrollNext;
		}
	});
</script>

<div
	class={cn('relative', className)}
	role="region"
	aria-roledescription="carousel"
	{...restProps}
>
	{@render children()}
</div>