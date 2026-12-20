import {
	CommunityNotePromptValidationError,
	formatCommunityNoteExcerpt,
	getPromptQuestionTextByKey,
	isKnownPromptKey,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	resolveCommunityNotePrompt as resolveCommunityNotePromptShared,
	type LaunchShowcaseCommunityNotePromptKey,
	type LaunchShowcaseCommunityNotePromptPreset,
} from "openquok-common";

import { AppError } from "../../errors/AppError";

export {
	formatCommunityNoteExcerpt,
	getPromptQuestionTextByKey,
	isKnownPromptKey,
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPT_KEYS,
	type LaunchShowcaseCommunityNotePromptKey,
};

export const LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS: LaunchShowcaseCommunityNotePromptPreset[] =
	LAUNCH_SHOWCASE_COMMUNITY_NOTE_PRESETS;

export function resolveCommunityNotePrompt(input: {
	promptKey: string;
	questionText?: string | null;
}): { promptKey: LaunchShowcaseCommunityNotePromptKey; questionText: string } {
	try {
		return resolveCommunityNotePromptShared(input);
	} catch (error) {
		if (error instanceof CommunityNotePromptValidationError) {
			throw new AppError(error.message, 400);
		}
		throw error;
	}
}