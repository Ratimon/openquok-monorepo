import type {
	PublicTestimonialItem,
	PublicTestimonialItemId,
	PublicTestimonialSource,
	PublicTestimonialSourcePlatform,
	PublicTestimonialsSectionChrome
} from '$lib/content/constants/testimonials';

export type PublicTestimonialSourceViewModel = {
	platform: PublicTestimonialSourcePlatform;
	label: string;
	reviewUrl: string;
	serviceCategory?: string;
};

export type PublicTestimonialItemViewModel = {
	id: PublicTestimonialItemId;
	name: string;
	role: string;
	quote: string;
	rating: number;
	datePublished: string;
	avatarSrc?: string;
	source: PublicTestimonialSourceViewModel;
};

export type PublicTestimonialsSectionViewModel = {
	subtitle: string;
	title: string;
	description: string;
};

export function toPublicTestimonialSourceViewModel(
	source: PublicTestimonialSource
): PublicTestimonialSourceViewModel {
	return {
		platform: source.platform,
		label: source.label,
		reviewUrl: source.reviewUrl,
		serviceCategory: source.serviceCategory
	};
}

export function toPublicTestimonialItemViewModel(
	item: PublicTestimonialItem
): PublicTestimonialItemViewModel {
	return {
		id: item.id,
		name: item.name,
		role: item.role,
		quote: item.quote,
		rating: item.rating,
		datePublished: item.datePublished,
		avatarSrc: item.avatarSrc,
		source: toPublicTestimonialSourceViewModel(item.source)
	};
}

export function toPublicTestimonialItemViewModels(
	items: readonly PublicTestimonialItem[]
): readonly PublicTestimonialItemViewModel[] {
	return items.map(toPublicTestimonialItemViewModel);
}

export function toPublicTestimonialsSectionViewModel(
	section: PublicTestimonialsSectionChrome
): PublicTestimonialsSectionViewModel {
	return {
		subtitle: section.subtitle,
		title: section.title,
		description: section.description
	};
}