import { describe, expect, it } from 'vitest';

import {
	hasLaunchChartListing,
	isLaunchListingPublicUrlLocked,
	resolveLaunchProductPublicUrlPreview
} from '$lib/launch-showcase/utils/product/listingSlugUiPolicy';

describe('listingSlugUiPolicy', () => {
	describe('hasLaunchChartListing', () => {
		it('is true when public listing slug is non-empty', () => {
			expect(hasLaunchChartListing('acme')).toBe(true);
			expect(hasLaunchChartListing('  acme  ')).toBe(true);
		});

		it('is false when slug is missing or whitespace', () => {
			expect(hasLaunchChartListing(null)).toBe(false);
			expect(hasLaunchChartListing(undefined)).toBe(false);
			expect(hasLaunchChartListing('')).toBe(false);
			expect(hasLaunchChartListing('   ')).toBe(false);
		});
	});

	describe('resolveLaunchProductPublicUrlPreview', () => {
		it('uses public listing slug when chart listing exists (ignores directory autofill slug)', () => {
			const preview = resolveLaunchProductPublicUrlPreview({
				publicListingSlug: 'live-slug',
				directoryFormSlug: 'renamed-product'
			});
			expect(preview).toBe('openquok.com/products/live-slug');
			expect(preview).not.toContain('renamed-product');
		});

		it('falls back to directory form slug when there is no chart listing', () => {
			expect(
				resolveLaunchProductPublicUrlPreview({
					publicListingSlug: null,
					directoryFormSlug: 'my-new-product'
				})
			).toBe('openquok.com/products/my-new-product');
		});

		it('returns null when neither slug is usable', () => {
			expect(
				resolveLaunchProductPublicUrlPreview({
					publicListingSlug: '',
					directoryFormSlug: '   '
				})
			).toBeNull();
		});
	});

	describe('isLaunchListingPublicUrlLocked', () => {
		it('locks public URL for approved and queued listings with a chart slug', () => {
			expect(isLaunchListingPublicUrlLocked('acme', 'approved')).toBe(true);
			expect(isLaunchListingPublicUrlLocked('acme', 'queued')).toBe(true);
		});

		it('does not lock for draft, rejected, or unpublished when chart slug exists', () => {
			expect(isLaunchListingPublicUrlLocked('acme', 'draft')).toBe(false);
			expect(isLaunchListingPublicUrlLocked('acme', 'rejected')).toBe(false);
			expect(isLaunchListingPublicUrlLocked('acme', 'unpublished')).toBe(false);
		});

		it('does not lock when there is no chart listing', () => {
			expect(isLaunchListingPublicUrlLocked(null, 'approved')).toBe(false);
			expect(isLaunchListingPublicUrlLocked('  ', 'queued')).toBe(false);
		});

		it('does not lock when entry status is unknown', () => {
			expect(isLaunchListingPublicUrlLocked('acme', null)).toBe(false);
			expect(isLaunchListingPublicUrlLocked('acme', undefined)).toBe(false);
		});
	});
});