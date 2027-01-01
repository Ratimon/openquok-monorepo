import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

const ADD_POST_STORAGE_KEY = 'launchShowcaseAddPostOAuth';
const SUBMIT_WIZARD_STORAGE_KEY = 'launchShowcaseSubmitWizardOAuth';

export type LaunchShowcaseAddPostOAuthResume = {
	postUrl: string;
	expectedPlatform: ShowcasePostPlatform;
	listingSlug: string;
	entryId: string;
};

export type LaunchShowcaseSubmitWizardOAuthResume = {
	postUrl: string;
	expectedPlatform: ShowcasePostPlatform;
};

function persistOAuthResume<T>(storageKey: string, payload: T): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.setItem(storageKey, JSON.stringify(payload));
}

function peekOAuthResume<T>(storageKey: string, parse: (raw: string) => T | null): T | null {
	if (typeof sessionStorage === 'undefined') return null;
	const raw = sessionStorage.getItem(storageKey);
	if (!raw) return null;
	return parse(raw);
}

function clearOAuthResume(storageKey: string): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.removeItem(storageKey);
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

function parseSubmitWizardOAuthResume(raw: string): LaunchShowcaseSubmitWizardOAuthResume | null {
	try {
		const parsed = JSON.parse(raw) as LaunchShowcaseSubmitWizardOAuthResume;
		if (!parsed?.postUrl?.trim() || !parsed.expectedPlatform) return null;
		return parsed;
	} catch {
		return null;
	}
}

export function persistAddPostOAuthResume(payload: LaunchShowcaseAddPostOAuthResume): void {
	persistOAuthResume(ADD_POST_STORAGE_KEY, payload);
}

export function peekAddPostOAuthResume(
	listingSlug: string
): LaunchShowcaseAddPostOAuthResume | null {
	return peekOAuthResume(ADD_POST_STORAGE_KEY, (raw) => parseAddPostOAuthResume(raw, listingSlug));
}

export function clearAddPostOAuthResume(): void {
	clearOAuthResume(ADD_POST_STORAGE_KEY);
}

export function consumeAddPostOAuthResume(
	listingSlug: string
): LaunchShowcaseAddPostOAuthResume | null {
	const resume = peekAddPostOAuthResume(listingSlug);
	if (!resume) return null;
	clearAddPostOAuthResume();
	return resume;
}

export function persistSubmitWizardOAuthResume(
	payload: LaunchShowcaseSubmitWizardOAuthResume
): void {
	persistOAuthResume(SUBMIT_WIZARD_STORAGE_KEY, payload);
}

export function peekSubmitWizardOAuthResume(): LaunchShowcaseSubmitWizardOAuthResume | null {
	return peekOAuthResume(SUBMIT_WIZARD_STORAGE_KEY, parseSubmitWizardOAuthResume);
}

export function clearSubmitWizardOAuthResume(): void {
	clearOAuthResume(SUBMIT_WIZARD_STORAGE_KEY);
}

export function consumeSubmitWizardOAuthResume(): LaunchShowcaseSubmitWizardOAuthResume | null {
	const resume = peekSubmitWizardOAuthResume();
	if (!resume) return null;
	clearSubmitWizardOAuthResume();
	return resume;
}