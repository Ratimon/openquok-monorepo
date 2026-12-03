import { icons, type IconName } from '$data/icons';

import type { PublicTestimonialSourcePlatform } from '$lib/content/constants/testimonials';

import type { PublicTestimonialItemViewModel } from '$lib/ui/templates/testimonials/publicTestimonialViewModel';

export function getTestimonialPlatformIconName(
	platform: PublicTestimonialSourcePlatform
): IconName {
	return platform === 'linkedin' ? icons.LinkedInGlyph.name : icons.PeerPush.name;
}

/** Letter fallback when `avatarSrc` is missing or fails to load. */
export function getTestimonialInitials(name: string): string {
	const cleaned = name.replace(/^@/, '').trim();
	const parts = cleaned.split(/\s+/).filter(Boolean);
	if (parts.length === 0) return '?';
	if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
	const first = parts[0]![0] ?? '';
	const last = parts[parts.length - 1]![0] ?? '';
	return `${first}${last}`.toUpperCase();
}

export function computeTestimonialAggregateRating(
	items: readonly Pick<PublicTestimonialItemViewModel, 'rating'>[]
): { average: number; count: number } {
	if (items.length === 0) return { average: 0, count: 0 };
	const sum = items.reduce((acc, item) => acc + item.rating, 0);
	return { average: sum / items.length, count: items.length };
}