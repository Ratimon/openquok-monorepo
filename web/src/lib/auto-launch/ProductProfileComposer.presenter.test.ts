import { describe, expect, it } from 'vitest';

import { ProductProfileComposerPresenter } from '$lib/auto-launch/ProductProfileComposer.presenter.svelte';

import { GetSuccessfulProductProfileForComposerStub } from '$tests/utils/GetSuccessfulProductProfileForComposerStub';

describe('ProductProfileComposerPresenter', () => {
	describe('when a founder opens an existing launch profile', () => {
		it('should hydrate editable form state and clear field errors', () => {
			const presenter = new ProductProfileComposerPresenter();
			const savedProfile = GetSuccessfulProductProfileForComposerStub();

			presenter.hydrateFromInitial(savedProfile, { initialTab: 'pricing' });

			expect(presenter.formStateVm.name).toBe('Banoffee');
			expect(presenter.formStateVm.tagline).toBe('Kitchen timers that stay out of your way');
			expect(presenter.formStateVm.websiteUrl).toBe('https://banoffee.example');
			expect(presenter.formStateVm.categories).toEqual(['Productivity', 'Lifestyle']);
			expect(presenter.formStateVm.useCases).toEqual(['Recipe timing', 'Pomodoro']);
			expect(presenter.formStateVm.pricingType).toBe('freemium');
			expect(presenter.formStateVm.activeTab).toBe('pricing');
			expect(presenter.formFieldErrorsVm).toEqual({});
		});
	});

	describe('when the founder saves with an invalid pricing page URL', () => {
		it('should switch to the pricing tab and mark the source URL invalid', () => {
			const presenter = new ProductProfileComposerPresenter();
			presenter.hydrateFromInitial(GetSuccessfulProductProfileForComposerStub());
			presenter.formStateVm.activeTab = 'general';
			presenter.formStateVm.pricingPageSourceUrl = 'not-a-url';

			const result = presenter.validateForSubmit();

			expect(result.status).toBe('invalid');
			expect(presenter.formStateVm.activeTab).toBe('pricing');
			expect(presenter.fieldInvalid('profileData.pricing_page.source_url')).toBe(true);
		});
	});

	describe('when the product is not on the chart yet', () => {
		it('should derive a directory slug from the product name on submit', () => {
			const presenter = new ProductProfileComposerPresenter();
			presenter.hydrateFromInitial(
				GetSuccessfulProductProfileForComposerStub({ name: 'OpenQuok Chart Demo' })
			);
			presenter.setListingContext({ publicListingSlug: null });

			const validation = presenter.validateForSubmit();
			expect(validation.status).toBe('valid');
			if (validation.status !== 'valid') return;

			const built = presenter.buildSubmitValues({
				validated: validation.values,
				hadPendingGallery: false
			});
			expect(built.ok).toBe(true);
			if (!built.ok) return;

			expect(built.values.profileData.slug).toBe('openquok-chart-demo');
		});
	});

	describe('when an approved chart listing is linked', () => {
		it('should expose the public product URL section for the live slug', () => {
			const presenter = new ProductProfileComposerPresenter();
			presenter.hydrateFromInitial(
				GetSuccessfulProductProfileForComposerStub({ name: 'Renamed on chart' })
			);
			presenter.setListingContext({
				publicListingSlug: 'openquok-chart-demo',
				listingEntryStatus: 'approved',
				listingEntryId: 'entry-1'
			});

			const vm = presenter.publicUrlSectionVm;
			expect(vm.showSection).toBe(true);
			expect(vm.urlPreview).toBe('openquok.com/products/openquok-chart-demo');
			expect(vm.liveProductPageHref).toBe('/products/openquok-chart-demo');
		});
	});
});