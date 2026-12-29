<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import type { SubmitCommunityChartSort } from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';

	import { cn } from '$lib/ui/helpers/common';

	import * as Dialog from '$lib/ui/dialog';
	import Button from '$lib/ui/buttons/Button.svelte';
	import PublicHubSearchBar from '$lib/ui/templates/public-hub/PublicHubSearchBar.svelte';
	import LaunchShowcaseCommunityNoteModal from '$lib/ui/components/launch-showcase/LaunchShowcaseCommunityNoteModal.svelte';
	import LaunchShowcaseSubmitCommunityGrid from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityGrid.svelte';
	import LaunchShowcaseSubmitCommunityNotesModal from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityNotesModal.svelte';

	const SEARCH_DEBOUNCE_MS = 300;
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_DESCRIPTION =
		'Pick any listed launch, post a community note, and rate an existing note from another workspace.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_EMPTY =
		'No listings match your search.';
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_LOADING = 'Loading listings…';

	type Props = {
		open?: boolean;
		sort: SubmitCommunityChartSort;
		onSortChange: (sort: SubmitCommunityChartSort) => void;
		rows: LaunchShowcaseChartRowViewModel[];
		totalItems: number;
		loading: boolean;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		onRequestLoad: (params: {
			page: number;
			itemsPerPage: number;
			search: string;
			sort: SubmitCommunityChartSort;
		}) => void | Promise<void>;
	};

	let {
		open = $bindable(false),
		sort,
		onSortChange,
		rows,
		totalItems,
		loading,
		workspaceId,
		submitGate,
		onRefreshGate,
		onRequestLoad
	}: Props = $props();

	let searchQuery = $state('');
	let debouncedSearch = $state('');
	let debounceTimer: ReturnType<typeof setTimeout> | undefined;

	let noteModalOpen = $state(false);
	let notesModalOpen = $state(false);
	let noteModalPostGroupId = $state<string | null>(null);
	let noteModalBusinessName = $state('');
	let notesModalRow = $state<LaunchShowcaseChartRowViewModel | null>(null);
	let notesReloadNonce = $state(0);

	type SubmitCommunityGridHandle = { resetToFirstPage: () => void };
	let gridRef = $state<SubmitCommunityGridHandle | undefined>();

	function onSearchChange(value: string): void {
		searchQuery = value;
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			debouncedSearch = value.trim();
			gridRef?.resetToFirstPage();
		}, SEARCH_DEBOUNCE_MS);
	}

	function setSort(next: SubmitCommunityChartSort): void {
		if (next === sort) return;
		onSortChange(next);
	}

	function onGridRequestLoad(params: { page: number; itemsPerPage: number }): void {
		void onRequestLoad({
			page: params.page,
			itemsPerPage: params.itemsPerPage,
			search: debouncedSearch,
			sort
		});
	}

	function openPostNoteForRow(row: LaunchShowcaseChartRowViewModel): void {
		noteModalBusinessName = row.businessName;
		noteModalPostGroupId = row.postGroupId;
		noteModalOpen = true;
	}

	function openRateNotesForRow(row: LaunchShowcaseChartRowViewModel): void {
		notesModalRow = row;
		notesModalOpen = true;
	}

	async function onGateRefreshed(): Promise<void> {
		await onRefreshGate();
		notesReloadNonce += 1;
	}

	$effect(() => {
		if (!open) {
			searchQuery = '';
			debouncedSearch = '';
			clearTimeout(debounceTimer);
			gridRef?.resetToFirstPage();
			noteModalOpen = false;
			notesModalOpen = false;
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[min(92vh,44rem)] max-w-5xl flex-col gap-0 p-0">
		<Dialog.Header class="shrink-0 border-b border-base-300 px-4 py-4 sm:px-6">
			<Dialog.Title>Browse product listings</Dialog.Title>
			<Dialog.Description>
				{LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_DESCRIPTION}
			</Dialog.Description>
		</Dialog.Header>

		<div class="flex min-h-0 flex-1 flex-col gap-3 px-4 py-4 sm:px-6">
			<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div class="flex gap-1.5" role="group" aria-label="Sort product listings">
					<button
						type="button"
						class={cn(
							'btn btn-sm',
							sort === 'top' ? 'btn-primary' : 'btn-ghost'
						)}
						aria-pressed={sort === 'top'}
						onclick={() => setSort('top')}
					>
						Top
					</button>
					<button
						type="button"
						class={cn(
							'btn btn-sm',
							sort === 'new' ? 'btn-primary' : 'btn-ghost'
						)}
						aria-pressed={sort === 'new'}
						onclick={() => setSort('new')}
					>
						Latest
					</button>
				</div>
				<PublicHubSearchBar
					class="w-full sm:max-w-xs"
					bind:value={searchQuery}
					placeholder="Search businesses…"
					onchange={onSearchChange}
				/>
			</div>

			<div class="min-h-0 flex-1 overflow-y-auto max-h-[min(60vh,36rem)] pr-1">
				{#key sort}
					<LaunchShowcaseSubmitCommunityGrid
						bind:this={gridRef}
						columns="twoMax"
						{rows}
						totalItems={totalItems}
						{loading}
						{workspaceId}
						{submitGate}
						active={open}
						onRefreshGate={onGateRefreshed}
						onRequestLoad={onGridRequestLoad}
						onPostNote={openPostNoteForRow}
						onRateNotes={openRateNotesForRow}
						emptyMessage={LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_EMPTY}
						loadingMessage={LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_LOADING}
					/>
				{/key}
			</div>
		</div>

		<Dialog.Footer class="shrink-0 border-t border-base-300 px-4 py-3 sm:px-6">
			<Button type="button" variant="ghost" onclick={() => (open = false)}>Done</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

<LaunchShowcaseCommunityNoteModal
	bind:open={noteModalOpen}
	businessName={noteModalBusinessName}
	postGroupId={noteModalPostGroupId}
	{workspaceId}
	{submitGate}
	onRefreshGate={onGateRefreshed}
/>

<LaunchShowcaseSubmitCommunityNotesModal
	bind:open={notesModalOpen}
	row={notesModalRow}
	{workspaceId}
	{submitGate}
	onRefreshGate={onGateRefreshed}
	reloadNonce={notesReloadNonce}
/>