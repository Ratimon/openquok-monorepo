import { getContext, setContext } from 'svelte';
import type { EmblaCarouselType, EmblaOptionsType, EmblaPluginType } from 'embla-carousel';

export type CarouselAPI = EmblaCarouselType;

export type CarouselContext = {
	api: CarouselAPI | undefined;
	options: EmblaOptionsType;
	plugins: EmblaPluginType[];
	orientation: 'horizontal' | 'vertical';
	onInit: (event: CustomEvent<CarouselAPI>) => void;
	scrollPrev: () => void;
	scrollNext: () => void;
	canScrollPrev: boolean;
	canScrollNext: boolean;
};

const EMBLA_CAROUSEL_CONTEXT = Symbol('embla-carousel');

export function setEmblaContext(context: CarouselContext): void {
	setContext(EMBLA_CAROUSEL_CONTEXT, context);
}

export function getEmblaContext(consumer: string): CarouselContext {
	const context = getContext<CarouselContext | undefined>(EMBLA_CAROUSEL_CONTEXT);
	if (!context) {
		throw new Error(`${consumer} must be used within a <Carousel.Root>`);
	}
	return context;
}