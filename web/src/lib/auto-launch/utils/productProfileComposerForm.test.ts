import { describe, expect, it } from 'vitest';

import {
	buildProfileDataFormInput,
	hydrateComposerFormFromProfile,
	validateProductProfileComposerForm
} from '$lib/auto-launch/utils/productProfileComposerForm';
import { newPricingPlanEditorRow } from '$lib/auto-launch/utils/businessProfilePricingPageForm';

import { GetSuccessfulProductProfileForComposerStub } from '$tests/utils/GetSuccessfulProductProfileForComposerStub';
import { GetSuccessfulProductProfileComposerFormStateStub } from '$tests/utils/GetSuccessfulProductProfileComposerFormStateStub';

describe('buildProfileDataFormInput', () => {
	it('puts a name-derived slug in profileData when there is no chart listing slug field', () => {
		const form = GetSuccessfulProductProfileComposerFormStateStub({
			name: 'OpenQuok Chart Demo'
		});

		const profileData = buildProfileDataFormInput(form);

		expect(profileData.slug).toBe('openquok-chart-demo');
		expect(profileData.categories).toEqual(['Productivity', 'Lifestyle']);
	});

	it('omits pricing plan features when the editor row has no features list', () => {
		const proPlan = newPricingPlanEditorRow();
		proPlan.name = 'Pro';

		const form = GetSuccessfulProductProfileComposerFormStateStub({
			pricingPageSummary: 'Free and paid kitchen timer tiers',
			pricingPagePlans: [proPlan]
		});

		const profileData = buildProfileDataFormInput(form);

		expect(profileData.pricing_page?.summary).toBe('Free and paid kitchen timer tiers');
		expect(profileData.pricing_page?.plans?.[0]?.name).toBe('Pro');
		expect(profileData.pricing_page?.plans?.[0]?.features).toBeUndefined();
	});
});

describe('validateProductProfileComposerForm', () => {
	it('should accept a complete founder profile from hydrated form state', () => {
		const form = GetSuccessfulProductProfileComposerFormStateStub();
		const profileData = buildProfileDataFormInput(form);

		const result = validateProductProfileComposerForm({
			name: form.name,
			tagline: form.tagline,
			description: form.description,
			websiteUrl: form.websiteUrl,
			logoUrl: form.logoUrl,
			profileData
		});

		expect(result.status).toBe('valid');
		if (result.status === 'valid') {
			expect(result.values.name).toBe('Banoffee');
			expect(result.values.websiteUrl).toBe('https://banoffee.example');
			expect(result.values.profileData.pricing_type).toBe('freemium');
		}
	});

	it('routes validation errors to the pricing tab for pricing_page issues', () => {
		const form = GetSuccessfulProductProfileComposerFormStateStub({
			pricingPageSourceUrl: 'https://banoffee.example/pricing'
		});
		const profileData = buildProfileDataFormInput({
			...form,
			pricingPageSourceUrl: 'not-a-url'
		});

		const invalid = validateProductProfileComposerForm({
			name: form.name,
			tagline: form.tagline,
			description: form.description,
			websiteUrl: form.websiteUrl,
			logoUrl: form.logoUrl,
			profileData
		});

		expect(invalid.status).toBe('invalid');
		if (invalid.status === 'invalid') {
			expect(invalid.firstTabWithError).toBe('pricing');
			expect(invalid.fieldErrors['profileData.pricing_page.source_url']).toBeTruthy();
		}
	});
});

describe('hydrateComposerFormFromProfile', () => {
	it('hydrates core fields and respects initialTab', () => {
		const form = hydrateComposerFormFromProfile(GetSuccessfulProductProfileForComposerStub(), {
			initialTab: 'discovery'
		});

		expect(form.name).toBe('Banoffee');
		expect(form.tagline).toBe('Kitchen timers that stay out of your way');
		expect(form.websiteUrl).toBe('https://banoffee.example');
		expect(form.categories).toEqual(['Productivity', 'Lifestyle']);
		expect(form.useCases).toEqual(['Recipe timing', 'Pomodoro']);
		expect(form.pricingType).toBe('freemium');
		expect(form.socialX).toBe('https://x.com/banoffee_app');
		expect(form.activeTab).toBe('discovery');
		expect(form.categoriesInput).toBe('');
	});
});