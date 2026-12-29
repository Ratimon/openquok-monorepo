import type { AutoLaunchProductProfileDto } from '$lib/auto-launch/auto-launch.types';

/**
 * Saved launch profile for a small indie utility (directory-style listing).
 * Use in composer / core-details presenter tests.
 */
export function GetSuccessfulProductProfileForComposerStub(
	overrides: Partial<AutoLaunchProductProfileDto> = {}
): Partial<AutoLaunchProductProfileDto> {
	return {
		id: 'profile-banoffee-1',
		organizationId: 'org-workspace-1',
		integrationCustomerId: null,
		name: 'Banoffee',
		tagline: 'Kitchen timers that stay out of your way',
		description: '<p>Count down batches, rests, and bakes without leaving the recipe.</p>',
		websiteUrl: 'https://banoffee.example',
		logoUrl: null,
		profileKind: 'main',
		parentProfileId: null,
		directorySiteKey: null,
		similarityToMainPercent: null,
		createdAt: '2026-01-15T10:00:00.000Z',
		updatedAt: '2026-01-20T14:30:00.000Z',
		profileData: {
			category: 'Productivity',
			categories: ['Productivity', 'Lifestyle'],
			pricing_type: 'freemium',
			use_cases: ['Recipe timing', 'Pomodoro'],
			target_audiences: ['Home cooks'],
			platforms: ['Web', 'iOS'],
			tech_stack: ['Svelte'],
			is_open_source: false,
			social_x: 'https://x.com/banoffee_app'
		},
		...overrides
	};
}