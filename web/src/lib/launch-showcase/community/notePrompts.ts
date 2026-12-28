import {
	getPromptQuestionTextByKey,
	isKnownPromptKey,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	type LaunchShowcaseCommunityNotePromptKey
} from 'openquok-common';

export {
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	type LaunchShowcaseCommunityNotePromptKey,
	isKnownPromptKey,
	getPromptQuestionTextByKey
};

export type LaunchShowcaseCommunityNotePrompt = {
	key: LaunchShowcaseCommunityNotePromptKey;
	questionText: string;
	answerPlaceholder: string;
};

const ANSWER_PLACEHOLDERS: Record<
	Exclude<LaunchShowcaseCommunityNotePromptKey, 'custom'>,
	string
> = {
	why_working: 'Share what this post gets right for reach or engagement…',
	why_viral: 'Call out the hook, timing, format, or friction that helped or hurt…',
	ai_slop: 'Note production choices, originality, and whether the voice feels human…',
	commercial_sells: 'Describe the offer, CTA, and how obvious the sell is…',
	audience_fit: 'Name the ideal viewer and who should skip this…',
	steal_vs_avoid: 'Separate tactics worth copying from moves that would backfire…',
	hook_payoff: 'Compare the opening promise to what the post actually delivers…'
};

export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS: LaunchShowcaseCommunityNotePrompt[] = [
	...LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS.map((preset) => ({
		key: preset.key,
		questionText: preset.questionText,
		answerPlaceholder: ANSWER_PLACEHOLDERS[preset.key]
	})),
	{
		key: 'custom',
		questionText: 'Your own question',
		answerPlaceholder: 'Answer your question in at least 20 characters…'
	}
];

const PROMPT_BY_KEY = new Map(
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS.map((prompt) => [prompt.key, prompt] as const)
);

export function getPromptByKey(
	key: LaunchShowcaseCommunityNotePromptKey
): LaunchShowcaseCommunityNotePrompt | undefined {
	return PROMPT_BY_KEY.get(key);
}