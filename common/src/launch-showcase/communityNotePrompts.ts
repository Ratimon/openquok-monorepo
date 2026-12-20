export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS = [
	'why_working',
	'why_viral',
	'ai_slop',
	'commercial_sells',
	'audience_fit',
	'steal_vs_avoid',
	'hook_payoff',
	'custom'
] as const;

export type LaunchShowcaseCommunityNotePromptKey =
	(typeof LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS)[number];

export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_LENGTH = 10;
export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_LENGTH = 200;
export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MIN_LENGTH = 20;
export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_BODY_MAX_LENGTH = 4000;

export type LaunchShowcaseCommunityNotePromptPreset = {
	key: Exclude<LaunchShowcaseCommunityNotePromptKey, 'custom'>;
	questionText: string;
};

/** Preset community-note questions (excludes `custom`). Keep in sync with `launch_showcase_notes.prompt_key` CHECK. */
export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS: LaunchShowcaseCommunityNotePromptPreset[] = [
	{ key: 'why_working', questionText: 'Why is this working?' },
	{ key: 'why_viral', questionText: 'Why did this go viral or stall?' },
	{ key: 'ai_slop', questionText: 'Is this AI slop or intentional craft?' },
	{
		key: 'commercial_sells',
		questionText: 'Is this commercial, and what are they actually selling?'
	},
	{ key: 'audience_fit', questionText: 'Who is this for, and who is it wrong for?' },
	{
		key: 'steal_vs_avoid',
		questionText: 'What would you steal vs what would you avoid?'
	},
	{ key: 'hook_payoff', questionText: 'Does the hook promise match the payoff?' }
];

const PRESET_BY_KEY = new Map(
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS.map((preset) => [preset.key, preset.questionText] as const)
);

const PROMPT_KEY_SET = new Set<string>(LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS);

export class CommunityNotePromptValidationError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'CommunityNotePromptValidationError';
	}
}

export function isKnownPromptKey(key: string): key is LaunchShowcaseCommunityNotePromptKey {
	return PROMPT_KEY_SET.has(key);
}

export function getPromptQuestionTextByKey(
	key: Exclude<LaunchShowcaseCommunityNotePromptKey, 'custom'>
): string {
	return PRESET_BY_KEY.get(key) ?? '';
}

export function resolveCommunityNotePrompt(input: {
	promptKey: string;
	questionText?: string | null;
}): { promptKey: LaunchShowcaseCommunityNotePromptKey; questionText: string } {
	if (!isKnownPromptKey(input.promptKey)) {
		throw new CommunityNotePromptValidationError('Choose a valid community note question');
	}

	if (input.promptKey === 'custom') {
		const trimmed = input.questionText?.trim() ?? '';
		if (trimmed.length < LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MIN_LENGTH) {
			throw new CommunityNotePromptValidationError(
				'Custom questions must be at least 10 characters'
			);
		}
		if (trimmed.length > LAUNCH_SHOWCASE_COMMUNITY_NOTE_CUSTOM_QUESTION_MAX_LENGTH) {
			throw new CommunityNotePromptValidationError('Custom questions cannot exceed 200 characters');
		}
		return { promptKey: 'custom', questionText: trimmed };
	}

	const questionText = getPromptQuestionTextByKey(input.promptKey);
	return { promptKey: input.promptKey, questionText };
}

export function formatCommunityNoteExcerpt(
	questionText: string,
	body: string,
	maxLen = 160
): string {
	const q = questionText.trim();
	const a = body.trim();
	const combined = `Q: ${q} / A: ${a}`;
	if (combined.length <= maxLen) return combined;
	return `${combined.slice(0, maxLen - 1).trimEnd()}…`;
}