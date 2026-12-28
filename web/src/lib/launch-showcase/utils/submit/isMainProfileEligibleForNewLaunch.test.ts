import { describe, expect, it } from 'vitest';

import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

import { isMainProfileEligibleForNewLaunch } from '$lib/launch-showcase/utils/submit/isMainProfileEligibleForNewLaunch';

function entry(status: LaunchShowcaseWorkspaceEntryViewModel['status']): LaunchShowcaseWorkspaceEntryViewModel {
	return {
		id: 'entry-1',
		slug: 'acme',
		status,
		launchSku: 'free',
		targetLaunchSku: 'standard',
		productProfileId: 'profile-1',
		productName: 'Acme',
		approvedAt: status === 'approved' ? '2026-01-02T00:00:00.000Z' : null
	};
}

describe('isMainProfileEligibleForNewLaunch', () => {
	it('allows profiles with no listing entry', () => {
		expect(isMainProfileEligibleForNewLaunch(undefined)).toBe(true);
	});

	it('allows draft and rejected listings to resume', () => {
		expect(isMainProfileEligibleForNewLaunch(entry('draft'))).toBe(true);
		expect(isMainProfileEligibleForNewLaunch(entry('rejected'))).toBe(true);
	});

	it('blocks queued, approved, and unpublished listings', () => {
		expect(isMainProfileEligibleForNewLaunch(entry('queued'))).toBe(false);
		expect(isMainProfileEligibleForNewLaunch(entry('approved'))).toBe(false);
		expect(isMainProfileEligibleForNewLaunch(entry('unpublished'))).toBe(false);
	});
});