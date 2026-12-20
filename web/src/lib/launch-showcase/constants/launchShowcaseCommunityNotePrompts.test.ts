import { describe, expect, it } from 'vitest';

import { LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS } from 'openquok-common';

import {
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS,
	getPromptByKey
} from '$lib/launch-showcase/constants/launchShowcaseCommunityNotePrompts';

describe('launch showcase community note prompts (web catalog)', () => {
	it('exposes every shared prompt key including custom', () => {
		expect([...LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS]).toEqual([
			'why_working',
			'why_viral',
			'ai_slop',
			'commercial_sells',
			'audience_fit',
			'steal_vs_avoid',
			'hook_payoff',
			'custom'
		]);
	});

	it('merges shared preset questions with web-only answer placeholders', () => {
		for (const preset of LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS) {
			const prompt = getPromptByKey(preset.key);
			expect(prompt?.questionText).toBe(preset.questionText);
			expect(prompt?.answerPlaceholder.length).toBeGreaterThan(10);
		}

		const custom = getPromptByKey('custom');
		expect(custom?.questionText).toBe('Your own question');
		expect(LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS).toHaveLength(8);
	});
});