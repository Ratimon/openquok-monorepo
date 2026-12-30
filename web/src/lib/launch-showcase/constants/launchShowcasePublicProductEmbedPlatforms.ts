import type { LaunchShowcasePlatformFilter } from '$lib/launch-showcase/launch-showcase.types';

/** Mirrors backend `DEFAULT_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS`. */
const DEFAULT_EMBED_PLATFORMS_CSV = 'instagram,facebook,threads';

function parseEmbedPlatformCsv(csv: string): LaunchShowcasePlatformFilter[] {
	const known = new Set<LaunchShowcasePlatformFilter>([
		'x',
		'youtube',
		'facebook',
		'instagram',
		'threads',
		'tiktok'
	]);
	const seen = new Set<LaunchShowcasePlatformFilter>();
	const out: LaunchShowcasePlatformFilter[] = [];
	for (const part of csv.split(',')) {
		const token = part.trim().toLowerCase() as LaunchShowcasePlatformFilter;
		if (!token || !known.has(token) || seen.has(token)) continue;
		seen.add(token);
		out.push(token);
	}
	return out;
}

const envCsv =
	typeof import.meta.env.VITE_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS === 'string'
		? import.meta.env.VITE_LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS
		: '';

export const LAUNCH_SHOWCASE_PUBLIC_PRODUCT_EMBED_PLATFORMS: readonly LaunchShowcasePlatformFilter[] =
	parseEmbedPlatformCsv(envCsv.trim() || DEFAULT_EMBED_PLATFORMS_CSV);