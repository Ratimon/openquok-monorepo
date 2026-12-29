<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import * as Dialog from '$lib/ui/dialog';
	import Button from '$lib/ui/buttons/Button.svelte';
	import LaunchShowcaseSubmitCommunityNotesPanel from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityNotesPanel.svelte';

	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_MODAL_EMPTY =
		'No community notes on this post yet. Post a note from the card actions, or pick another launch.';

	type Props = {
		open?: boolean;
		row: LaunchShowcaseChartRowViewModel | null;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		reloadNonce?: number;
	};

	let {
		open = $bindable(false),
		row,
		workspaceId,
		submitGate,
		onRefreshGate,
		reloadNonce = 0
	}: Props = $props();
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[min(92vh,36rem)] max-w-lg flex-col gap-0 p-0">
		<Dialog.Header class="shrink-0 border-b border-base-300 px-4 py-4 sm:px-6">
			<Dialog.Title>
				{row ? `Community notes · ${row.businessName}` : 'Community notes'}
			</Dialog.Title>
			<Dialog.Description>
				Rate a helpful note from another workspace to satisfy the submit checklist when required.
			</Dialog.Description>
		</Dialog.Header>

		<div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
			{#if row}
				<LaunchShowcaseSubmitCommunityNotesPanel
					{row}
					{workspaceId}
					{submitGate}
					{onRefreshGate}
					{reloadNonce}
					emptyMessage={LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_NOTES_MODAL_EMPTY}
				/>
			{:else}
				<p class="text-sm text-base-content/70">Select a launch to view notes.</p>
			{/if}
		</div>

		<Dialog.Footer class="shrink-0 border-t border-base-300 px-4 py-3 sm:px-6">
			<Button type="button" variant="ghost" onclick={() => (open = false)}>Done</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>