import { describe, expect, it } from 'vitest';

import {
	newPricingPlanEditorRow,
	pricingPageFromEditorState,
} from '$lib/auto-launch/utils/businessProfilePricingPageForm';
import { autoLaunchProductProfileFormSchema } from '$lib/auto-launch/auto-launch.types';

describe('pricingPageFromEditorState', () => {
	it('omits pricing page when summary, URL, and plans are all empty', () => {
		expect(
			pricingPageFromEditorState({
				summary: '',
				sourceUrl: '',
				plans: [],
			})
		).toBeUndefined();
	});

	it('allows summary without plan rows', () => {
		expect(
			pricingPageFromEditorState({
				summary: 'Freemium with paid upgrades',
				sourceUrl: '',
				plans: [],
			})
		).toEqual({
			summary: 'Freemium with paid upgrades',
			source_url: null,
			plans: [],
		});
	});

	it('skips blank plan editor rows', () => {
		const blank = newPricingPlanEditorRow();
		expect(
			pricingPageFromEditorState({
				summary: '',
				sourceUrl: '',
				plans: [blank],
			})
		).toBeUndefined();
	});
});

describe('autoLaunchProductProfileFormSchema pricing_page', () => {
	it('accepts a new profile with empty pricing tab', () => {
		const result = autoLaunchProductProfileFormSchema.safeParse({
			name: 'Acme',
			profileData: {
				pricing_page: {
					summary: 'Optional summary only',
					plans: null,
				},
			},
		});
		expect(result.success).toBe(true);
	});
});