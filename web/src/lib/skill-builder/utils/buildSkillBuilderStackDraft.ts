import type { ExtensionDetailViewModel } from '$lib/extensions-hub/ExtensionsHub.presenter.svelte';
import type { SkillBuilderStackDraft } from '$lib/skill-builder/constants/skillBuilderDraftStorage';
import type { SkillBuilderWorkflowStepViewModel } from '$lib/skill-builder/skillBuilder.types';

export function buildSkillBuilderStackDraft(params: {
	title: string;
	markdown: string;
	extensionSlugs: string[];
	workflowSteps: SkillBuilderWorkflowStepViewModel[];
	extensions: ExtensionDetailViewModel[];
	extensionIdsBySlugOverride?: Record<string, string>;
	extensionTypesBySlugOverride?: Record<string, string | null>;
}): SkillBuilderStackDraft {
	const extensionIdsBySlug = {
		...params.extensionIdsBySlugOverride,
		...Object.fromEntries(params.extensions.map((extension) => [extension.slug, extension.id]))
	};

	return {
		title: params.title,
		markdown: params.markdown,
		extensionSlugs: params.extensionSlugs,
		workflowSteps: params.workflowSteps,
		extensionIdsBySlug,
		extensionTypesBySlug: params.extensionTypesBySlugOverride
	};
}
