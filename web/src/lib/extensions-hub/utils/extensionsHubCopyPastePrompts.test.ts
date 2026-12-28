import { describe, expect, it } from 'vitest';

import { parseListingCopyPastePrompts } from '$lib/extensions-hub/utils/extensionsHubCopyPastePrompts';

describe('parseListingCopyPastePrompts', () => {
	it('returns prompts from skill_metadata.copy_paste_prompts', () => {
		const result = parseListingCopyPastePrompts({
			copy_paste_prompts: [
				{ label: 'First session', text: 'Read AGENTS.md in full.' },
				{ label: 'New episode', text: 'Topic: [ ]', description: 'One chat message.' }
			]
		});
		expect(result).toHaveLength(2);
		expect(result[0]?.label).toBe('First session');
	});

	it('returns empty array when metadata missing or invalid', () => {
		expect(parseListingCopyPastePrompts(null)).toEqual([]);
		expect(parseListingCopyPastePrompts({})).toEqual([]);
		expect(parseListingCopyPastePrompts({ copy_paste_prompts: [{ bad: true }] })).toEqual([]);
	});
});