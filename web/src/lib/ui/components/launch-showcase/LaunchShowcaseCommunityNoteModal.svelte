<script lang="ts">
	import type { LaunchShowcaseSubmitGateViewModel } from '$lib/launch-showcase/launch-showcase.types';

	import { LAUNCH_SHOWCASE_COMMUNITY_NOTE_POSTED_NOTE_NOT_QUALIFYING_TOAST } from '$lib/launch-showcase/utils/submit/submitCommunitySharedMessages';
	import { launchShowcaseSubmitPresenter } from '$lib/launch-showcase/index';

	import * as Dialog from '$lib/ui/dialog';
	import Button from '$lib/ui/buttons/Button.svelte';
	import LaunchShowcaseCommunityNoteComposer from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteComposer.svelte';
	import { toast } from '$lib/ui/sonner';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_MODAL_BLOCKED_DEFAULT =
		'Save a draft in step 4 to create your showcase post, then you can post a community note on it.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_MODAL_DESCRIPTION =
		'Community notes apply to the showcased social post for this launch, not the business profile page.';

	type Props = {
		open?: boolean;
		businessName: string;
		postGroupId: string | null;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		onGoToStep4?: () => void;
		blockedMessage?: string;
		compact?: boolean;
	};

	let {
		open = $bindable(false),
		businessName,
		postGroupId,
		workspaceId,
		submitGate,
		onRefreshGate,
		onGoToStep4,
		blockedMessage = LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_MODAL_BLOCKED_DEFAULT,
		compact = false
	}: Props = $props();

	const composerDisabled = $derived(submitGate?.waived === true);
	const canPost = $derived(Boolean(postGroupId));

	async function onNotePosted(): Promise<void> {
		await onRefreshGate();
		const gate = launchShowcaseSubmitPresenter.submitGate;
		if (gate?.waived || gate?.canQueue) {
			open = false;
			return;
		}
		if (gate && !gate.noteSatisfied) {
			toast.message(LAUNCH_SHOWCASE_COMMUNITY_NOTE_POSTED_NOTE_NOT_QUALIFYING_TOAST);
		}
		open = false;
	}

	function onContinueToStep4(): void {
		open = false;
		onGoToStep4?.();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[min(92vh,36rem)] max-w-lg flex-col gap-0 p-0">
		<Dialog.Header class="shrink-0 border-b border-base-300 px-4 py-4 sm:px-6">
			<Dialog.Title>Post community note · {businessName}</Dialog.Title>
			<Dialog.Description>{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTE_MODAL_DESCRIPTION}</Dialog.Description>
		</Dialog.Header>

		<div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
			{#if canPost && postGroupId}
				<LaunchShowcaseCommunityNoteComposer
					{postGroupId}
					{workspaceId}
					disabled={composerDisabled}
					{compact}
					onPosted={onNotePosted}
				/>
			{:else}
				<div class="space-y-4">
					<p class="text-sm text-base-content/85">{blockedMessage}</p>
					{#if onGoToStep4}
						<Button type="button" variant="primary" size="sm" onclick={onContinueToStep4}>
							Continue to step 4
						</Button>
					{/if}
				</div>
			{/if}
		</div>

		<Dialog.Footer class="shrink-0 border-t border-base-300 px-4 py-3 sm:px-6">
			<Button type="button" variant="ghost" onclick={() => (open = false)}>Cancel</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>