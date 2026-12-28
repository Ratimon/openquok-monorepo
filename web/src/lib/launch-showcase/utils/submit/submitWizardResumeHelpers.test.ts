import { describe, expect, it } from 'vitest';

import {
	resolveDraftIntegrationIdForResume,
	resolveLeadPostUrlForResume
} from '$lib/launch-showcase/utils/submit/submitWizardResumeHelpers';

describe('resolveLeadPostUrlForResume', () => {
	it('prefers ingested showcase URL', () => {
		expect(
			resolveLeadPostUrlForResume(
				{ draftLeadPostUrl: 'https://x.com/draft' },
				'https://x.com/live'
			)
		).toBe('https://x.com/live');
	});

	it('falls back to entry draft column', () => {
		expect(
			resolveLeadPostUrlForResume({ draftLeadPostUrl: 'https://x.com/draft' }, '')
		).toBe('https://x.com/draft');
	});
});

describe('resolveDraftIntegrationIdForResume', () => {
	it('keeps current selection when set', () => {
		expect(
			resolveDraftIntegrationIdForResume({ draftIntegrationId: 'db-int' }, 'current-int')
		).toBe('current-int');
	});

	it('uses entry draft integration when form is empty', () => {
		expect(resolveDraftIntegrationIdForResume({ draftIntegrationId: 'db-int' }, '')).toBe(
			'db-int'
		);
	});
});