<script lang="ts">
	import type { LaunchShowcaseCommunityNotePromptKey } from '$lib/launch-showcase/constants/launchShowcaseCommunityNotePrompts';
	import {
		getPromptByKey,
		LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS
	} from '$lib/launch-showcase/constants/launchShowcaseCommunityNotePrompts';
	import { launchShowcaseCommunityPresenter } from '$lib/launch-showcase/index';

	import Button from '$lib/ui/buttons/Button.svelte';

	type Props = {
		postGroupId: string;
		workspaceId: string | null;
		disabled?: boolean;
		compact?: boolean;
		onPosted?: () => void | Promise<void>;
		onAuthRequired?: () => void;
	};

	let {
		postGroupId,
		workspaceId,
		disabled = false,
		compact = false,
		onPosted,
		onAuthRequired
	}: Props = $props();

	let selectedKey = $state<LaunchShowcaseCommunityNotePromptKey>('why_working');
	let customQuestion = $state('');
	let answerDraft = $state('');

	const selectedPrompt = $derived(getPromptByKey(selectedKey));
	const answerFieldId = $derived(`community-note-answer-${postGroupId}`);
	const customQuestionFieldId = $derived(`community-note-custom-question-${postGroupId}`);
	const promptGroupName = $derived(`community-note-prompt-${postGroupId}`);

	const answerPlaceholder = $derived(
		selectedPrompt?.answerPlaceholder ?? 'Write your community note…'
	);

	const displayQuestion = $derived(
		selectedKey === 'custom'
			? customQuestion.trim() || 'Your own question'
			: (selectedPrompt?.questionText ?? '')
	);

	const canSubmit = $derived.by(() => {
		if (disabled || !workspaceId || launchShowcaseCommunityPresenter.submitting) return false;
		const answerLen = answerDraft.trim().length;
		if (answerLen < 20 || answerLen > 4000) return false;
		if (selectedKey === 'custom') {
			const qLen = customQuestion.trim().length;
			return qLen >= 10 && qLen <= 200;
		}
		return true;
	});

	function selectPrompt(key: LaunchShowcaseCommunityNotePromptKey) {
		selectedKey = key;
	}

	async function onSubmit() {
		if (!workspaceId || !canSubmit) return;
		const result = await launchShowcaseCommunityPresenter.postNote({
			organizationId: workspaceId,
			postGroupId,
			promptKey: selectedKey,
			...(selectedKey === 'custom' ? { questionText: customQuestion.trim() } : {}),
			body: answerDraft
		});
		if (result === 'auth_required') {
			onAuthRequired?.();
			return;
		}
		if (result === 'ok') {
			answerDraft = '';
			customQuestion = '';
			selectedKey = 'why_working';
			await onPosted?.();
		}
	}
</script>

<div class="space-y-3">
	<fieldset class="space-y-2">
		<legend class="text-xs font-medium text-base-content/70">Choose a question</legend>
		<div
			class="flex flex-wrap gap-1.5"
			role="radiogroup"
			aria-label="Community note question"
		>
			{#each LAUNCH_SHOWCASE_COMMUNITY_NOTE_PROMPTS as prompt (prompt.key)}
				<button
					type="button"
					role="radio"
					aria-checked={selectedKey === prompt.key}
					name={promptGroupName}
					class="btn btn-xs h-auto min-h-7 whitespace-normal px-2 py-1 text-left leading-snug {selectedKey ===
					prompt.key
						? 'btn-primary'
						: 'btn-ghost border border-base-300/80'}"
					disabled={disabled}
					onclick={() => selectPrompt(prompt.key)}
				>
					{prompt.questionText}
				</button>
			{/each}
		</div>
	</fieldset>

	{#if selectedKey === 'custom'}
		<div class="space-y-1">
			<label class="text-xs font-medium text-base-content/70" for={customQuestionFieldId}>
				Your question (10–200 characters)
			</label>
			<input
				id={customQuestionFieldId}
				type="text"
				class="input input-bordered input-sm w-full"
				placeholder="What do you want the community to weigh in on?"
				bind:value={customQuestion}
				maxlength={200}
				disabled={disabled}
			/>
		</div>
	{/if}

	<div class="space-y-1">
		<label class="text-sm font-medium text-base-content" for={answerFieldId}>
			{displayQuestion}
		</label>
		<textarea
			id={answerFieldId}
			class="textarea textarea-bordered w-full text-sm"
			rows={compact ? 3 : 4}
			placeholder={answerPlaceholder}
			bind:value={answerDraft}
			maxlength={4000}
			disabled={disabled}
		></textarea>
	</div>

	<Button
		type="button"
		variant="primary"
		size="sm"
		disabled={!canSubmit}
		onclick={() => void onSubmit()}
	>
		Post note
	</Button>
</div>