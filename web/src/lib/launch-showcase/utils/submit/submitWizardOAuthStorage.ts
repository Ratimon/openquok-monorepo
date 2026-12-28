import type { ShowcasePostPlatform } from '$lib/launch-showcase/utils/chart/parseSocialPostUrl';

const STORAGE_KEY = 'launchShowcaseSubmitWizardOAuth';

export type LaunchShowcaseSubmitWizardOAuthResume = {
	postUrl: string;
	expectedPlatform: ShowcasePostPlatform;
};

export function persistSubmitWizardOAuthResume(payload: LaunchShowcaseSubmitWizardOAuthResume): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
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

export function peekSubmitWizardOAuthResume(): LaunchShowcaseSubmitWizardOAuthResume | null {
	if (typeof sessionStorage === 'undefined') return null;
	const raw = sessionStorage.getItem(STORAGE_KEY);
	if (!raw) return null;
	return parseSubmitWizardOAuthResume(raw);
}

export function clearSubmitWizardOAuthResume(): void {
	if (typeof sessionStorage === 'undefined') return;
	sessionStorage.removeItem(STORAGE_KEY);
}

export function consumeSubmitWizardOAuthResume(): LaunchShowcaseSubmitWizardOAuthResume | null {
	const resume = peekSubmitWizardOAuthResume();
	if (!resume) return null;
	clearSubmitWizardOAuthResume();
	return resume;
}