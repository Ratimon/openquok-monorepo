import { describe, expect, it } from 'vitest';

import { buildProductProfilePublicUrlSectionViewModel } from '$lib/auto-launch/utils/buildProductProfilePublicUrlSectionViewModel';

describe('buildProductProfilePublicUrlSectionViewModel', () => {
	it('uses chart listing UI for an approved product with a live page link', () => {
		const vm = buildProductProfilePublicUrlSectionViewModel({
			publicListingSlug: 'openquok-chart-demo',
			directoryFormSlug: 'renamed-product',
			listingEntryStatus: 'approved',
			listingEntryId: 'entry-1'
		});

		expect(vm.showSection).toBe(true);
		expect(vm.urlPreview).toBe('openquok.com/products/openquok-chart-demo');
		expect(vm.helperCopy).toBe('Live link from your listing slug.');
		expect(vm.showQueuedWizardHint).toBe(false);
		expect(vm.liveProductPageHref).toBe('/products/openquok-chart-demo');
		expect(vm.submitWizardResumeHref).toBeNull();
	});

	it('offers submit wizard resume when queued with a listing entry id', () => {
		const vm = buildProductProfilePublicUrlSectionViewModel({
			publicListingSlug: 'openquok-chart-demo',
			directoryFormSlug: 'openquok-chart-demo',
			listingEntryStatus: 'queued',
			listingEntryId: 'listing-row-99'
		});

		expect(vm.showSection).toBe(true);
		expect(vm.showQueuedWizardHint).toBe(true);
		expect(vm.helperCopy).toContain('launch wizard');
		expect(vm.liveProductPageHref).toBeNull();
		expect(vm.submitWizardResumeHref).toBe('/submit/new?entryId=listing-row-99');
	});

	it('shows name-derived slug preview when there is no chart listing', () => {
		const vm = buildProductProfilePublicUrlSectionViewModel({
			publicListingSlug: null,
			directoryFormSlug: 'my-new-product',
			listingEntryStatus: null,
			listingEntryId: null
		});

		expect(vm.showSection).toBe(false);
		expect(vm.urlPreview).toBe('openquok.com/products/my-new-product');
		expect(vm.helperCopy).toContain('product name');
		expect(vm.liveProductPageHref).toBeNull();
		expect(vm.submitWizardResumeHref).toBeNull();
		expect(vm.showQueuedWizardHint).toBe(false);
	});
});