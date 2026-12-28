import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';

const STORAGE_KEY = 'launch-showcase-submit-wizard-draft-v1';

export type SubmitWizardDraftCheckpoint = {
	organizationId: string;
	step: number;
	postUrlInput: string;
	selectedIntegrationId: string;
	/** Set after the listing row exists in the workspace (checkout / resume). */
	entryId?: string;
	listingSlug?: string;
	launchSku?: LaunchShowcaseSku;
	selectedProfileId?: string;
	profileSourceMode?: 'existing' | 'new' | null;
	savedAt: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function readSubmitWizardDraftCheckpoint(
	organizationId: string
): SubmitWizardDraftCheckpoint | null {
	if (typeof sessionStorage === 'undefined' || !organizationId.trim()) return null;
	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const parsed: unknown = JSON.parse(raw);
		if (!isRecord(parsed)) return null;
		if (parsed.organizationId !== organizationId) return null;
		if (typeof parsed.step !== 'number' || parsed.step < 1 || parsed.step > 4) return null;
		if (typeof parsed.postUrlInput !== 'string') return null;
		if (typeof parsed.selectedIntegrationId !== 'string') return null;
		if (parsed.entryId != null && typeof parsed.entryId !== 'string') return null;
		return parsed as SubmitWizardDraftCheckpoint;
	} catch {
		return null;
	}
}

export function writeSubmitWizardDraftCheckpoint(checkpoint: SubmitWizardDraftCheckpoint): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(checkpoint));
	} catch {
		/* ignore quota / private mode */
	}
}

export function clearSubmitWizardDraftCheckpoint(): void {
	if (typeof sessionStorage === 'undefined') return;
	try {
		sessionStorage.removeItem(STORAGE_KEY);
	} catch {
		/* ignore */
	}
}