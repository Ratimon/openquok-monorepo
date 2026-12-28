import { describe, expect, it, vi } from 'vitest';

import {
	validateSubmitWizardStep1,
	validateSubmitWizardStep2
} from '$lib/launch-showcase/utils/submit/submitWizardValidation';

describe('submitWizardValidation', () => {
	it('accepts a supported post URL on step 1', () => {
		const parsed = validateSubmitWizardStep1('https://x.com/acme/status/123', vi.fn());
		expect(parsed?.platform).toBe('x');
	});

	it('rejects step 2 without integration', () => {
		const showError = vi.fn();
		const result = validateSubmitWizardStep2({
			postUrlInput: 'https://x.com/acme/status/123',
			parsedPost: { platform: 'x', externalId: '1' },
			selectedIntegrationId: '',
			selectedIntegration: undefined,
			showError
		});
		expect(result.ok).toBe(false);
		expect(showError).toHaveBeenCalled();
	});
});