<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';

	import { icons } from '$data/icons';
	import { createRemotePagination } from '$lib/ui/helpers/createRemotePagination.svelte';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import PaginationComposite from '$lib/ui/pagination/pagination-composite.svelte';
	import LaunchShowcaseSubmitCommunityPostCard from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityPostCard.svelte';

	const GRID_INITIAL_ITEMS_PER_PAGE = 9;
	const GRID_PAGE_SIZE_OPTIONS = [6, 9, 12] as const;

	type Props = {
		rows: LaunchShowcaseChartRowViewModel[];
		totalItems: number;
		loading: boolean;
		workspaceId: string | null;
		submitGate: LaunchShowcaseSubmitGateViewModel | null;
		onRefreshGate: () => Promise<void>;
		onRequestLoad: (params: { page: number; itemsPerPage: number }) => void | Promise<void>;
		onPostNote: (row: LaunchShowcaseChartRowViewModel) => void;
		onRateNotes: (row: LaunchShowcaseChartRowViewModel) => void;
		/** When false, skips chart reload effects (e.g. closed browse dialog). */
		active?: boolean;
		/** Wider cards (e.g. inside browse dialog): at most two columns. */
		columns?: 'default' | 'twoMax';
		emptyMessage?: string;
		loadingMessage?: string;
	};

	let {
		rows,
		totalItems,
		loading,
		workspaceId,
		submitGate,
		onRefreshGate,
		onRequestLoad,
		onPostNote,
		onRateNotes,
		active = true,
		columns = 'default',
		emptyMessage = 'No launches to show yet. Try Browse All Launches or check back soon.',
		loadingMessage = 'Loading launches…'
	}: Props = $props();

	const gridClass = $derived(
		columns === 'twoMax'
			? 'grid list-none gap-4 p-0 grid-cols-1 sm:grid-cols-2 items-start'
			: 'grid list-none gap-4 p-0 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start'
	);

	const pagination = createRemotePagination({ initialItemsPerPage: GRID_INITIAL_ITEMS_PER_PAGE });

	const currentPage = $derived(pagination.currentPage);
	const itemsPerPage = $derived(pagination.itemsPerPage);
	const totalPages = $derived(Math.max(1, Math.ceil(totalItems / Math.max(itemsPerPage, 1))));
	const showPagination = $derived(totalPages > 1 || totalItems > itemsPerPage);

	function setCurrentPage(page: number): void {
		if (page < 1 || page === pagination.currentPage) return;
		pagination.currentPage = page;
	}

	function setItemsPerPage(size: number): void {
		pagination.setItemsPerPage(size);
	}

	function paginateFrontFF(): void {
		const tp = Math.max(totalPages, 1);
		if (tp > 1) setCurrentPage(tp);
	}

	function paginateBackFF(): void {
		setCurrentPage(1);
	}

	export function resetToFirstPage(): void {
		pagination.resetToFirstPage();
	}

	$effect(() => {
		if (!active) return;
		const page = pagination.currentPage;
		const perPage = pagination.itemsPerPage;
		void onRequestLoad({ page, itemsPerPage: perPage });
	});
</script>

<div class="flex flex-col gap-4">
	{#if loading && rows.length === 0}
		<p class="flex items-center gap-2 py-8 text-sm text-base-content/70">
			<AbstractIcon
				name={icons.LoaderCircle.name}
				class="size-4 animate-spin"
				width="16"
				height="16"
				aria-hidden="true"
			/>
			{loadingMessage}
		</p>
	{:else if !loading && rows.length === 0}
		<p class="py-8 text-center text-sm text-base-content/70">{emptyMessage}</p>
	{:else}
		<ul class={gridClass} role="list">
			{#each rows as row (row.postGroupId)}
				<li>
					<LaunchShowcaseSubmitCommunityPostCard
						{row}
						{workspaceId}
						{submitGate}
						{onRefreshGate}
						onPostNote={() => onPostNote(row)}
						onRateNotes={() => onRateNotes(row)}
					/>
				</li>
			{/each}
		</ul>
	{/if}

	{#if showPagination && active}
		<PaginationComposite
			class="!mt-0 shrink-0 gap-2 border-t border-base-300/60 pt-3"
			compact
			{itemsPerPage}
			{totalItems}
			currentPage={currentPage}
			{totalPages}
			{setItemsPerPage}
			{setCurrentPage}
			{paginateFrontFF}
			{paginateBackFF}
			nameOfItems="launches"
			pageSizeOptions={[...GRID_PAGE_SIZE_OPTIONS]}
		/>
	{/if}
</div>