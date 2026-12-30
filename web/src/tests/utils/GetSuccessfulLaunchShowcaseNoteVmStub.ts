import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';

/** Matches backend submit-gate and API minimum (20 characters). */
export const LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB =
	'This is a helpful community note for presenter and gate tests.';

export function GetSuccessfulLaunchShowcaseNoteVmStub(
	overrides: Partial<LaunchShowcaseNoteViewModel> = {}
): LaunchShowcaseNoteViewModel {
	const id = overrides.id ?? 'note-stub-1';
	const authorUserId = overrides.authorUserId ?? 'author-peer-1';
	return {
		id,
		promptKey: 'why_working',
		questionText: 'Why is this working?',
		body: LAUNCH_SHOWCASE_QUALIFYING_NOTE_BODY_STUB,
		authorUserId,
		author: {
			userId: authorUserId,
			username: 'peerfounder',
			fullName: 'Peer Founder',
			avatarUrl: null
		},
		authorProductProfileId: null,
		createdAt: '2026-03-10T12:00:00.000Z',
		score: 0,
		ratingCount: 0,
		viewerRating: null,
		...overrides
	};
}