import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
	clearSubmitWizardDraftCheckpoint,
	readSubmitWizardDraftCheckpoint,
	writeSubmitWizardDraftCheckpoint
} from '$lib/launch-showcase/utils/submit/submitWizardDraftStorage';

const ORG_A = '00000000-0000-4000-8000-000000000001';
const ORG_B = '00000000-0000-4000-8000-000000000002';

describe('submitWizardDraftStorage', () => {
	beforeEach(() => {
		const store = new Map<string, string>();
		vi.stubGlobal('sessionStorage', {
			getItem: (key: string) => store.get(key) ?? null,
			setItem: (key: string, value: string) => {
				store.set(key, value);
			},
			removeItem: (key: string) => {
				store.delete(key);
			}
		});
	});

	afterEach(() => {
		clearSubmitWizardDraftCheckpoint();
		vi.unstubAllGlobals();
	});

	it('round-trips a checkpoint for the same workspace', () => {
		writeSubmitWizardDraftCheckpoint({
			organizationId: ORG_A,
			step: 2,
			postUrlInput: 'https://x.com/acme/status/1',
			selectedIntegrationId: 'int-1',
			savedAt: new Date().toISOString()
		});
		expect(readSubmitWizardDraftCheckpoint(ORG_A)?.step).toBe(2);
		expect(readSubmitWizardDraftCheckpoint(ORG_B)).toBeNull();
	});

	it('stores entryId after workspace draft save', () => {
		writeSubmitWizardDraftCheckpoint({
			organizationId: ORG_A,
			step: 4,
			postUrlInput: 'https://x.com/acme/status/1',
			selectedIntegrationId: 'int-1',
			entryId: 'entry-abc',
			listingSlug: 'openquok4',
			savedAt: new Date().toISOString()
		});
		const read = readSubmitWizardDraftCheckpoint(ORG_A);
		expect(read?.entryId).toBe('entry-abc');
		expect(read?.listingSlug).toBe('openquok4');
	});
});