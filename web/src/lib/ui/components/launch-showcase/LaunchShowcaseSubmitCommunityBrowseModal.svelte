<script lang="ts">
	import type {
		LaunchShowcaseChartRowViewModel,
		LaunchShowcaseSubmitGateViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import type { SubmitCommunityChartSort } from '$lib/launch-showcase/utils/chart/rankSubmitCommunityChartRows';

	import { icons } from '$data/icons';
	import { buildLaunchShowcaseLeadPostPreview } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';
	import { createRemotePagination } from '$lib/ui/helpers/createRemotePagination.svelte';
	import { cn } from '$lib/ui/helpers/common';

	import * as Accordion from '$lib/ui/accordion';
	import * as Dialog from '$lib/ui/dialog';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import PaginationComposite from '$lib/ui/pagination/pagination-composite.svelte';
	import PublicHubSearchBar from '$lib/ui/templates/public-hub/PublicHubSearchBar.svelte';
	import LaunchShowcaseSubmitCommunityRow from '$lib/ui/components/launch-showcase/LaunchShowcaseSubmitCommunityRow.svelte';

	const BROWSE_PAGE_SIZE = 10;
	const SEARCH_DEBOUNCE_MS = 300;
	const LAUNCH_SHOWCASE_SUBMIT_COMMUNITY_BROWSE_DESCRIPTION =
		'Pick any listed launch, post a community note, and rate an existing note from another workspace.';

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

	const pagination = createRemotePagination({ initialItemsPerPage: BROWSE_PAGE_SIZE });

	let searchQuery = $state('');
	let debouncedSearch = $state('');
	let openPostGroupId = $state<string | undefined>(undefined);
	let debounceTimer: ReturnType<typeof setTimeout> | undefined;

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

	function onSearchChange(value: string): void {
		searchQuery = value;
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			debouncedSearch = value.trim();
			pagination.resetToFirstPage();
		}, SEARCH_DEBOUNCE_MS);
	}

	function setSort(next: SubmitCommunityChartSort): void {
		if (next === sort) return;
		onSortChange(next);
		pagination.resetToFirstPage();
	}

	function onAccordionOpenChange(postGroupId: string, nextOpen: boolean): void {
		if (nextOpen) {
			openPostGroupId = postGroupId;
			return;
		}
		if (openPostGroupId === postGroupId) {
			openPostGroupId = undefined;
		}
	}

	$effect(() => {
		if (!open) {
			searchQuery = '';
			debouncedSearch = '';
			clearTimeout(debounceTimer);
			pagination.resetToFirstPage();
			openPostGroupId = undefined;
		}
	});

	$effect(() => {
		if (!open) return;
		const page = pagination.currentPage;
		const perPage = pagination.itemsPerPage;
		const term = debouncedSearch;
		const activeSort = sort;
		void onRequestLoad({ page, itemsPerPage: perPage, search: term, sort: activeSort });
	});

	$effect(() => {
		if (!open || rows.length === 0) return;
		if (!openPostGroupId || !rows.some((row) => row.postGroupId === openPostGroupId)) {
			openPostGroupId = rows[0]?.postGroupId;
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[min(92vh,40rem)] max-w-2xl flex-col gap-0 p-0">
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

			<div class="min-h-0 flex-1 overflow-y-auto max-h-[min(60vh,32rem)] pr-1">
				{#if loading}
					<p class="flex items-center gap-2 py-8 text-sm text-base-content/70">
						<AbstractIcon
							name={icons.LoaderCircle.name}
							class="size-4 animate-spin"
							width="16"
							height="16"
						/>
						Loading listings…
					</p>
				{:else if rows.length === 0}
					<p class="py-8 text-center text-sm text-base-content/70">No listings match your search.</p>
				{:else}
					<Accordion.Root class="space-y-2">
						{#each rows as row (row.postGroupId)}
							<Accordion.Item
								class="rounded-lg border border-base-300/80 bg-base-100"
								open={openPostGroupId === row.postGroupId}
								onOpenChange={(next) => onAccordionOpenChange(row.postGroupId, next)}
							>
								<Accordion.Trigger
									class="flex items-center gap-2 px-3 py-3 text-left"
								>
									{@const preview = buildLaunchShowcaseLeadPostPreview({
										leadPost: row.leadPost,
										businessName: row.businessName,
										listingSlug: row.listingSlug
									})}
									<span class="min-w-0 flex-1">
										<span class="block truncate text-sm font-semibold text-base-content">
											{row.businessName}
										</span>
										<span class="mt-0.5 block truncate text-sm font-medium text-base-content">
											{preview.titleText}
										</span>
										{#if preview.captionText}
											<span class="mt-0.5 line-clamp-1 block text-xs text-base-content/65">
												{preview.captionText}
											</span>
										{/if}
										{#if preview.platformLabel}
											<span class="mt-0.5 block text-xs text-base-content/55">
												{preview.platformLabel}
											</span>
										{/if}
									</span>
									{#if row.weekCommunityNoteCount === 0}
										<span class="badge badge-warning badge-xs shrink-0">No notes</span>
									{/if}
									<AbstractIcon
										name={
											openPostGroupId === row.postGroupId
												? icons.Minus.name
												: icons.Plus.name
										}
										class="size-4 shrink-0 text-base-content/50"
										width="16"
										height="16"
										aria-hidden="true"
									/>
								</Accordion.Trigger>
								<Accordion.Content class="border-t border-base-300/60 px-3 pb-3">
									<LaunchShowcaseSubmitCommunityRow
										{row}
										{workspaceId}
										{submitGate}
										{onRefreshGate}
										compact
									/>
								</Accordion.Content>
							</Accordion.Item>
						{/each}
					</Accordion.Root>
				{/if}
			</div>

			{#if showPagination}
				<PaginationComposite
					class="!mt-0 shrink-0 gap-2 border-t border-base-300/60 pt-3"
					compact
					{itemsPerPage}
					totalItems={totalItems}
					currentPage={currentPage}
					{totalPages}
					{setItemsPerPage}
					{setCurrentPage}
					{paginateFrontFF}
					{paginateBackFF}
					nameOfItems="listings"
					pageSizeOptions={[10, 20, 30]}
				/>
			{/if}
		</div>

		<Dialog.Footer class="shrink-0 border-t border-base-300 px-4 py-3 sm:px-6">
			<Button type="button" variant="ghost" onclick={() => (open = false)}>Done</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>