import { describe, expect, it } from 'vitest';

import {
	launchShowcaseCommunityNoteAuthorLabel,
	launchShowcaseCommunityNotePostedByLine
} from '$lib/launch-showcase/utils/community/launchShowcaseCommunityNoteAuthorLabel';

describe('launchShowcaseCommunityNoteAuthorLabel', () => {
	it('prefers name with @username when both exist', () => {
		expect(
			launchShowcaseCommunityNoteAuthorLabel({
				userId: '1',
				fullName: 'Alex Dev',
				username: 'alexdev',
				avatarUrl: null
			})
		).toBe('Alex Dev (@alexdev)');
	});

	it('falls back to @username or name', () => {
		expect(
			launchShowcaseCommunityNoteAuthorLabel({
				userId: '1',
				fullName: null,
				username: 'member',
				avatarUrl: null
			})
		).toBe('@member');
		expect(
			launchShowcaseCommunityNotePostedByLine({
				userId: '1',
				fullName: 'Pat',
				username: null,
				avatarUrl: null
			})
		).toBe('Posted by Pat');
	});
});