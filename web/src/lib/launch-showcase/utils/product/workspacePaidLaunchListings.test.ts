import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

import {
	bucketWorkspacePaidLaunchListings,
	paidLaunchListingsUsageSummary
} from '$lib/launch-showcase/utils/product/workspacePaidLaunchListings';

function row(
	partial: Partial<LaunchShowcaseWorkspaceEntryViewModel> &
		Pick<LaunchShowcaseWorkspaceEntryViewModel, 'launchSku' | 'slug'>
): LaunchShowcaseWorkspaceEntryViewModel {
	return {
		id: partial.id ?? 'entry-1',
		status: partial.status ?? 'draft',
		targetLaunchSku: partial.targetLaunchSku ?? 'standard',
		productProfileId: 'profile-1',
		productName: partial.productName ?? null,
		approvedAt: null,
		...partial
	};
}

describe('bucketWorkspacePaidLaunchListings', () => {
	it('groups entitled standard and premium listings', () => {
		const buckets = bucketWorkspacePaidLaunchListings([
			row({ slug: 'a', launchSku: 'standard' }),
			row({ slug: 'b', launchSku: 'premium', targetLaunchSku: 'premium' })
		]);
		expect(buckets.standard).toHaveLength(1);
		expect(buckets.premium).toHaveLength(1);
		expect(buckets.pendingPaidCheckout).toHaveLength(0);
	});

	it('tracks checkout-pending rows separately', () => {
		const buckets = bucketWorkspacePaidLaunchListings([
			row({ slug: 'pending', launchSku: 'free', targetLaunchSku: 'standard' })
		]);
		expect(buckets.pendingPaidCheckout).toHaveLength(1);
		expect(buckets.standard).toHaveLength(0);
	});

	it('builds usage summary for radial and billing copy', () => {
		const buckets = bucketWorkspacePaidLaunchListings([
			row({ slug: 'paid', launchSku: 'standard' }),
			row({ slug: 'pending', launchSku: 'free', targetLaunchSku: 'premium' })
		]);
		expect(paidLaunchListingsUsageSummary(buckets)).toMatch(/Standard on paid/);
		expect(paidLaunchListingsUsageSummary(buckets)).toMatch(/awaiting checkout/);
	});
});