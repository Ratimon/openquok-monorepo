import {
	CommunityNotePromptValidationError,
	formatCommunityNoteExcerpt,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	resolveCommunityNotePrompt
} from './communityNotePrompts.js';

describe('launch showcase community note prompts', () => {
	it('exposes stable prompt keys including custom', () => {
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

	describe('resolveCommunityNotePrompt', () => {
		it('resolves preset keys to catalog question text', () => {
			expect(resolveCommunityNotePrompt({ promptKey: 'why_working' })).toEqual({
				promptKey: 'why_working',
				questionText: 'Why is this working?'
			});
			expect(resolveCommunityNotePrompt({ promptKey: 'hook_payoff' })).toEqual({
				promptKey: 'hook_payoff',
				questionText: 'Does the hook promise match the payoff?'
			});
		});

		it('resolves every catalog preset key', () => {
			for (const preset of LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS) {
				const resolved = resolveCommunityNotePrompt({ promptKey: preset.key });
				expect(resolved.promptKey).toBe(preset.key);
				expect(resolved.questionText).toBe(preset.questionText);
			}
		});

		it('ignores questionText for presets', () => {
			expect(
				resolveCommunityNotePrompt({
					promptKey: 'ai_slop',
					questionText: 'Override should be ignored'
				})
			).toEqual({
				promptKey: 'ai_slop',
				questionText: 'Is this AI slop or intentional craft?'
			});
		});

		it('requires trimmed custom question between 10 and 200 characters', () => {
			expect(
				resolveCommunityNotePrompt({
					promptKey: 'custom',
					questionText: '  What makes this hook land?  '
				})
			).toEqual({
				promptKey: 'custom',
				questionText: 'What makes this hook land?'
			});

			expect(() =>
				resolveCommunityNotePrompt({ promptKey: 'custom', questionText: 'short' })
			).toThrow(CommunityNotePromptValidationError);
			expect(() =>
				resolveCommunityNotePrompt({
					promptKey: 'custom',
					questionText: 'x'.repeat(201)
				})
			).toThrow(CommunityNotePromptValidationError);
		});

		it('rejects unknown keys', () => {
			expect(() => resolveCommunityNotePrompt({ promptKey: 'not_a_prompt' })).toThrow(
				CommunityNotePromptValidationError
			);
		});
	});

	describe('formatCommunityNoteExcerpt', () => {
		it('combines question and answer with Q/A labels', () => {
			expect(
				formatCommunityNoteExcerpt('Why is this working?', 'Strong hook and clear payoff.')
			).toBe('Q: Why is this working? / A: Strong hook and clear payoff.');
		});

		it('truncates long combined text', () => {
			const longAnswer = 'a'.repeat(200);
			const excerpt = formatCommunityNoteExcerpt('Why?', longAnswer, 40);
			expect(excerpt.length).toBeLessThanOrEqual(40);
			expect(excerpt.endsWith('…')).toBe(true);
		});
	});
});