import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

const STORAGE_KEY = 'launchShowcaseAddPostOAuth';

export type LaunchShowcaseAddPostOAuthResume = {
	postUrl: string;
	expectedPlatform: ShowcasePostPlatform;
	listingSlug: string;
	entryId: string;
};

export function persistAddPostOAuthResume(payload: LaunchShowcaseAddPostOAuthResume): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

function parseAddPostOAuthResume(
	raw: string,
	listingSlug: string
): LaunchShowcaseAddPostOAuthResume | null {
	try {
		const parsed = JSON.parse(raw) as LaunchShowcaseAddPostOAuthResume;
		if (!parsed?.postUrl?.trim() || !parsed.expectedPlatform) return null;
		if (parsed.listingSlug !== listingSlug) return null;
		return parsed;
	} catch {
		return null;
	}
}

export function peekAddPostOAuthResume(
	listingSlug: string
): LaunchShowcaseAddPostOAuthResume | null {
	if (typeof sessionStorage === 'undefined') return null;
	const raw = sessionStorage.getItem(STORAGE_KEY);
	if (!raw) return null;
	return parseAddPostOAuthResume(raw, listingSlug);
}

export function clearAddPostOAuthResume(): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.removeItem(STORAGE_KEY);
}

export function consumeAddPostOAuthResume(
	listingSlug: string
): LaunchShowcaseAddPostOAuthResume | null {
	const resume = peekAddPostOAuthResume(listingSlug);
	if (!resume) return null;
	clearAddPostOAuthResume();
	return resume;
}