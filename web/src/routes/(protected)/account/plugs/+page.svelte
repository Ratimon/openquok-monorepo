<script lang="ts">
	import type { IApi } from '@svar-ui/svelte-grid';
	import type {
		GlobalPlugCatalogEntryProgrammerModel,
		IntegrationPlugRowProgrammerModel
	} from '$lib/plugs/Plug.repository.svelte';
	import type { PlugRuleTableRowViewModel } from '$lib/plugs/GetPlug.presenter.svelte';

	import { browser } from '$app/environment';
	import { setContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { route } from '$lib/utils/path';
	import {
		getRootPathAccount,
		getRootPathCalendar,
		protectedPlugsPagePresenter
	} from '$lib/area-protected';
	import { protectedAppBillingPresenter, isSubscriptionSchedulerLocked } from '$lib/billing';
	import SubscriptionSchedulerLockPanel from '$lib/ui/components/billing/SubscriptionSchedulerLockPanel.svelte';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { createPlugGridTableFilter } from '$lib/plugs';
	import { plugsGridActionsKey } from '$lib/ui/components/plugs/plugsGridContext';
	import { toast } from '$lib/ui/sonner';
	import { icons } from '$data/icons';
	import { Pager, Willow as CoreWillow } from '@svar-ui/svelte-core';
	import { FilterBuilder, Willow as FilterWillow } from '@svar-ui/svelte-filter';
	import { Willow, Grid, Tooltip } from '@svar-ui/svelte-grid';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import AddPlugRuleModal from '$lib/ui/components/plugs/AddPlugRuleModal.svelte';
	import EditPlugModal from '$lib/ui/components/plugs/EditPlugModal.svelte';
	import RemovePlugRuleModal from '$lib/ui/components/plugs/RemovePlugRuleModal.svelte';

	// /account
	const rootPathAccount = getRootPathAccount();
	const accountPath = route(rootPathAccount);

	// /account/calendar
	const rootPathCalendar = getRootPathCalendar();
	const calendarPath = route(`${rootPathAccount}/${rootPathCalendar}`);

	const pagePresenter = protectedPlugsPagePresenter;
	const gridPresenter = pagePresenter.plugGridTable;
	const filterPresenter = pagePresenter.plugGridFilterBuilder;
	const schedulerLocked = $derived(
		isSubscriptionSchedulerLocked(protectedAppBillingPresenter.subscriptionSchedulerLocked)
	);

	function readViewportWidthPx(): number {
		if (!browser || typeof window === 'undefined') return 0;
		const inner = window.innerWidth;
		const vv = window.visualViewport?.width;
		return Math.floor(Math.min(inner, vv != null && vv > 0 ? vv : inner));
	}

	let windowWidthPx = $state(0);
	let plugsGridApi = $state<IApi | undefined>(undefined);

	$effect.pre(() => {
		if (!browser) return;
		windowWidthPx = readViewportWidthPx();
	});

	$effect(() => {
		if (!browser) return;
		const update = () => {
			windowWidthPx = readViewportWidthPx();
		};
		window.addEventListener('resize', update);
		window.visualViewport?.addEventListener('resize', update);
		return () => {
			window.removeEventListener('resize', update);
			window.visualViewport?.removeEventListener('resize', update);
		};
	});

	const layoutTierWidthPx = $derived.by(() => {
		if (!browser) return 0;
		return windowWidthPx > 0 ? windowWidthPx : readViewportWidthPx();
	});

	let plugsGridHostEl = $state<HTMLDivElement | null>(null);
	let plugsGridHostWidthPx = $state(0);

	$effect(() => {
		if (!browser) return;
		const el = plugsGridHostEl;
		if (!el) {
			plugsGridHostWidthPx = 0;
			return;
		}
		let raf = 0;
		const commit = () => {
			raf = 0;
			const next = Math.round(el.getBoundingClientRect().width);
			if (plugsGridHostWidthPx === 0 || Math.abs(next - plugsGridHostWidthPx) >= 6) {
				plugsGridHostWidthPx = next;
			}
		};
		const schedule = () => {
			if (raf) cancelAnimationFrame(raf);
			raf = requestAnimationFrame(commit);
		};
		schedule();
		const ro = new ResizeObserver(schedule);
		ro.observe(el);
		return () => {
			ro.disconnect();
			if (raf) cancelAnimationFrame(raf);
		};
	});

	/**
	 * Width basis for splitting columns: `min(host, vw)` above 640px so Message does not use viewport
	 * while the table lives inside `max-w-6xl` / sidebars (flexgrow was clipping Active / Actions).
	 * At ≤640px use viewport only (same idea as templates compact).
	 */
	const plugGridLayoutWidthPx = $derived.by(() => {
		if (!browser) return 0;
		const vw = layoutTierWidthPx;
		if (vw <= 0) return 0;
		if (vw <= 640) return vw;
		const host = plugsGridHostWidthPx;
		if (host > 0) return Math.min(vw, Math.floor(host));
		return vw;
	});


	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);

	const plugRulesRowsVm = $derived(gridPresenter.plugRulesRowsVm);

	const PLUGS_GRID_PAGE_SIZE = 25;

	let plugsGridPage = $state(1);
	let plugsGridPageSize = $state(PLUGS_GRID_PAGE_SIZE);

	const plugsGridFilteredRowsVm = $derived.by(() => {
		const filter = createPlugGridTableFilter(filterPresenter.value);
		return plugRulesRowsVm.filter(filter);
	});

	const plugsGridPagedRowsVm = $derived.by(() => {
		const from = (plugsGridPage - 1) * plugsGridPageSize;
		const to = Math.min(from + plugsGridPageSize, plugsGridFilteredRowsVm.length);
		return plugsGridFilteredRowsVm.slice(from, to);
	});

	const loading = $derived(pagePresenter.loading);
	const supportedChannelsVm = $derived(pagePresenter.supportedChannelsVm);
	const channelIndexForModal = $derived(pagePresenter.channelIndexForModal);
	const catalogForModalChannelVm = $derived(pagePresenter.catalogForModalChannelVm);
	const singleRuleEditorVm = $derived(pagePresenter.singleRuleEditorVm);

	const plugGridColumnsForHost = $derived.by(() => {
		return gridPresenter.getPlugsGridColumnsForViewport(
			layoutTierWidthPx,
			plugGridLayoutWidthPx,
			browser
		);
	});

	const plugGridSizesForHost = $derived.by(() => {
		return gridPresenter.getPlugsGridSizesForViewport(layoutTierWidthPx, browser);
	});

	const plugsGridAutoRowHeight = $derived(
		gridPresenter.getPlugsGridAutoRowHeight(layoutTierWidthPx, browser)
	);

	let removePlugRuleModalOpen = $state(false);
	let plugRulePendingRemoval = $state<PlugRuleTableRowViewModel | null>(null);
	let removePlugRuleBusy = $state(false);

	setContext(plugsGridActionsKey, {
		toggleActive: async (vm: PlugRuleTableRowViewModel, on: boolean) => {
			const resultVm = await pagePresenter.togglePlugActive(vm, on);
			if (resultVm.ok) toast.success(on ? 'Plug enabled' : 'Plug paused');
			else toast.error(resultVm.error);
		},
		openEdit: (vm: PlugRuleTableRowViewModel) => pagePresenter.openSingleRuleEditor(vm),
		remove: (vm: PlugRuleTableRowViewModel) => {
			plugRulePendingRemoval = vm;
			removePlugRuleModalOpen = true;
		}
	});

	$effect(() => {
		if (!removePlugRuleModalOpen) {
			plugRulePendingRemoval = null;
			removePlugRuleBusy = false;
		}
	});

	$effect(() => {
		void workspaceId;
		filterPresenter.reset();
		void pagePresenter.syncWorkspaceAndCatalog();
	});

	$effect(() => {
		void plugRulesRowsVm;
		void filterPresenter.value;
		void plugsGridPageSize;
		plugsGridPage = 1;
	});

	$effect(() => {
		const total = plugsGridFilteredRowsVm.length;
		const pageCount = Math.max(1, Math.ceil(total / plugsGridPageSize) || 1);
		if (plugsGridPage > pageCount) {
			plugsGridPage = pageCount;
		}
	});

	$effect(() => {
		void pagePresenter.channelIndexForModal;
		pagePresenter.pendingNewForMethod = null;
	});

	$effect(() => {
		if (!pagePresenter.addPlugRuleModalOpen) pagePresenter.pendingNewForMethod = null;
	});

	function fieldDefaults(def: GlobalPlugCatalogEntryProgrammerModel, rowId?: string): Record<string, string> {
		const rowPm = rowId
			? gridPresenter.plugRulesRowsVm.find((r) => r.id === rowId)?.plugRowPm
			: undefined;
		return pagePresenter.upsertGlobalPlugPresenter.fieldDefaults(def, rowPm);
	}

	const handleAddPlugRuleModalOpenChange = (nextOpen: boolean): void => {
		pagePresenter.addPlugRuleModalOpen = nextOpen;
	};

	const handlePlugAddModalChannelIndexChange = (index: number): void => {
		pagePresenter.channelIndexForModal = index;
	};

	const handlePlugAddModalPendingNewForMethodChange = (method: string | null): void => {
		pagePresenter.pendingNewForMethod = method;
	};

	function getPlugEditFieldDefaults(
		def: GlobalPlugCatalogEntryProgrammerModel,
		rowPm: IntegrationPlugRowProgrammerModel
	): Record<string, string> {
		return pagePresenter.upsertGlobalPlugPresenter.fieldDefaults(def, rowPm);
	}

	const handleClosePlugSingleRuleEditor = (): void => {
		pagePresenter.closeSingleRuleEditor();
	};

	const handleSavePlugFromCatalog = async (
		def: GlobalPlugCatalogEntryProgrammerModel,
		values: Record<string, string>,
		plugId?: string
	): Promise<void> => {
		const resultVm = await pagePresenter.savePlugFromCatalog({ def, values, ...(plugId ? { plugId } : {}) });
		if (resultVm.ok) toast.success(plugId ? 'Rule updated' : 'Rule saved');
		else toast.error(resultVm.error);
	};

	const handleSavePlugFromSingleEditor = async (
		def: GlobalPlugCatalogEntryProgrammerModel,
		values: Record<string, string>,
		plugId: string,
		integrationId: string
	): Promise<void> => {
		const resultVm = await pagePresenter.savePlugFromSingleEditor({ def, values, plugId, integrationId });
		if (resultVm.ok) toast.success('Rule updated');
		else toast.error(resultVm.error);
	};

	const currentChannelForModalVm = $derived(supportedChannelsVm[channelIndexForModal] ?? null);

	const handleRemovePlugRuleModalCancel = (): void => {
		removePlugRuleModalOpen = false;
	};

	const handleConfirmRemovePlugRule = async (): Promise<void> => {
		const vm = plugRulePendingRemoval;
		if (!vm) return;
		removePlugRuleBusy = true;
		try {
			const resultVm = await pagePresenter.deletePlugRow(vm);
			if (resultVm.ok) {
				toast.success('Rule removed');
				removePlugRuleModalOpen = false;
			} else {
				toast.error(resultVm.error);
			}
		} finally {
			removePlugRuleBusy = false;
		}
	};
</script>

<svelte:head>
	<title>
		Auto Plugs — OpenQuok
	</title>
</svelte:head>

<AccountAreaPageHeaderSync
	title="Auto Plugs"
	currentPageLabel="Auto Plugs"
	headingId="account-plugs-heading"
	description="Global automation rules per connected channel — for example auto-reply when a post reaches a like threshold."
/>

{#if schedulerLocked}
	<SubscriptionSchedulerLockPanel
		title="Auto plugs require a plan"
		description="Subscribe to run per-channel automation rules after posts go live. Product listings and directory submit stay available on the free plan."
	/>
{:else}
<div class="mx-auto max-w-6xl min-w-0 px-4 py-8">
	<div class="mb-6 flex flex-wrap items-start justify-end gap-4">
		{#if supportedChannelsVm.length}
			<div class="flex flex-wrap items-center gap-2">
				<Button
					type="button"
					variant="primary"
					onclick={() => pagePresenter.openAddPlugRuleModal(0)}
				>
					<AbstractIcon name={icons.Plus.name} class="mr-2 size-4 shrink-0" width="16" height="16" />
					Add Global Rule
				</Button>

				<div class="relative">
					<Button
						type="button"
						variant="secondary"
						class="h-9 gap-2 whitespace-nowrap"
						onclick={() => filterPresenter.toggleAddFilterMenu()}
						disabled={!filterPresenter.addableFieldOptions.length || !filterPresenter.isReady}
					>
						<AbstractIcon name={icons.ListFilterPlus.name} class="size-4 shrink-0" width="16" height="16" />
						Add filters
						<AbstractIcon name={icons.ChevronDown.name} class="size-4 shrink-0 opacity-80" width="16" height="16" />
					</Button>
					{#if filterPresenter.addFilterMenuOpen}
						<div
							class="border-base-300 bg-base-100 absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-lg border shadow-lg"
						>
							{#each filterPresenter.addableFieldOptions as opt (opt.id)}
								<button
									type="button"
									class="hover:bg-base-200 flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-base-content"
									onclick={() => filterPresenter.addFilterForField(opt.id)}
								>
									<span class="truncate">{opt.label}</span>
								</button>
							{/each}
						</div>
					{/if}
				</div>

				<Button
					variant="outline"
					href={calendarPath}
					class="gap-2"
				>
					<AbstractIcon name={icons.CalendarClock.name} class="size-4 shrink-0" width="16" height="16" />
					Open calendar to configure internal rule
				</Button>
			</div>
		{/if}
	</div>

	{#if loading}
		<p class="text-sm text-base-content/60">
			Loading…
		</p>
	{:else if !workspaceId}
		<p class="text-sm text-base-content/60">
			Select a workspace to manage plugs.
		</p>
	{:else if !supportedChannelsVm.length}
		<div class="rounded-xl border border-base-300 bg-base-200/20 p-8 text-center">
			<p class="text-base-content/75">
				No channels with plug support yet. Connect Threads to get started.</p>
			<Button class="mt-4" variant="outline" onclick={() => void goto(accountPath)}>
				Go to Home
			</Button>
		</div>
	{:else}
		<div class="rounded-xl border border-base-300 bg-base-100 shadow-sm">
			{#if filterPresenter.hasAnyRule}
				<div class="border-base-300 border-b px-3 py-3">
					<p class="text-base-content/70 mb-2 text-xs font-medium tracking-wide uppercase">
						Filters
					</p>
					<div class="plugs-filter-builder min-w-0 overflow-x-auto">
						<FilterWillow fonts={false}>
							<FilterBuilder
								value={filterPresenter.value}
								fields={filterPresenter.fields}
								options={filterPresenter.buildOptions(plugRulesRowsVm)}
								type="line"
								init={(api: unknown) => filterPresenter.initFilterBuilderApi(api)}
								onchange={(ev: { value: { glue: 'and' | 'or'; rules: unknown[] } }) =>
									filterPresenter.applyChange(ev)}
							/>
						</FilterWillow>
					</div>
				</div>
			{:else}
				<div class="sr-only">
					<FilterWillow fonts={false}>
						<FilterBuilder
							value={filterPresenter.value}
							fields={filterPresenter.fields}
							options={filterPresenter.buildOptions(plugRulesRowsVm)}
							type="line"
							init={(api: unknown) => filterPresenter.initFilterBuilderApi(api)}
							onchange={(ev: { value: { glue: 'and' | 'or'; rules: unknown[] } }) =>
								filterPresenter.applyChange(ev)}
						/>
					</FilterWillow>
				</div>
			{/if}
			<div
				class="svar-grid-host--fit-content border-base-300 min-h-[200px] min-w-0 w-full overflow-x-auto {plugsGridFilteredRowsVm.length <= 80
					? 'svar-grid-host--body-auto-height'
					: ''}"
				bind:this={plugsGridHostEl}
			>
				<Willow fonts={false}>
					<Tooltip api={plugsGridApi}>
						<Grid
							data={plugsGridPagedRowsVm}
							columns={plugGridColumnsForHost}
							sizes={plugGridSizesForHost}
							autoRowHeight={plugsGridAutoRowHeight}
							cellStyle={gridPresenter.plugsGridCellStyle}
							select={false}
							header={true}
							init={(api: IApi) => {
								plugsGridApi = api;
							}}
						/>
					</Tooltip>
				</Willow>
			</div>

			<div class="svar-grid-pager border-base-300 border-t px-3 py-2">
				<CoreWillow fonts={false}>
					<Pager
						total={plugsGridFilteredRowsVm.length}
						bind:pageSize={plugsGridPageSize}
						bind:value={plugsGridPage}
					/>
				</CoreWillow>
			</div>

			{#if !plugRulesRowsVm.length}
				<p class="text-base-content/60 p-6 text-sm">
					No plug rules yet. Use <span class="font-medium text-base-content">Add Global rule</span> to choose a plug type and
					create one. Edit existing rows in the table.
				</p>
			{/if}
		</div>
	{/if}
</div>
{/if}

<AddPlugRuleModal
	open={pagePresenter.addPlugRuleModalOpen}
	onOpenChange={handleAddPlugRuleModalOpenChange}
	channelIndexForModal={pagePresenter.channelIndexForModal}
	onChannelIndexChange={handlePlugAddModalChannelIndexChange}
	pendingNewForMethod={pagePresenter.pendingNewForMethod}
	onPendingNewForMethodChange={handlePlugAddModalPendingNewForMethodChange}
	{supportedChannelsVm}
	{catalogForModalChannelVm}
	{currentChannelForModalVm}
	{fieldDefaults}
	onSaveCatalog={handleSavePlugFromCatalog}
/>

<EditPlugModal
	editorVm={singleRuleEditorVm}
	getFieldDefaults={getPlugEditFieldDefaults}
	onClose={handleClosePlugSingleRuleEditor}
	onSave={handleSavePlugFromSingleEditor}
/>

<RemovePlugRuleModal
	bind:open={removePlugRuleModalOpen}
	ruleTitle={plugRulePendingRemoval?.ruleTitle ?? ''}
	channelSummary={plugRulePendingRemoval ? `${plugRulePendingRemoval.channelName} · ${plugRulePendingRemoval.platformLabel}` : ''}
	busy={removePlugRuleBusy}
	onConfirm={handleConfirmRemovePlugRule}
	onCancel={handleRemovePlugRuleModalCancel}
/>

<style>
	:global(.svar-grid-host--fit-content .wx-area),
	:global(.svar-grid-host--fit-content .wx-grid) {
		height: auto;
	}

	:global(.svar-grid-host--fit-content .wx-table-box) {
		height: auto;
		overflow: visible;
	}

	:global(.svar-grid-host--fit-content .wx-scroll) {
		flex: none;
		overflow-x: auto !important;
		overflow-y: visible !important;
	}

	:global(.svar-grid-host--body-auto-height .wx-body) {
		height: auto !important;
		overflow: visible;
	}

	:global(.wx-grid .wx-row.wx-autoheight .wx-cell) {
		align-items: flex-start;
		padding-block: 0.35rem;
	}

	:global(.wx-area .tooltip) {
		max-width: min(36rem, 92vw);
		white-space: pre-wrap;
		text-align: start;
	}

	/* Grid theme: bridge SVAR CSS vars to DaisyUI semantic tokens. */
	.svar-grid-host--fit-content :global(.wx-willow-theme),
	.svar-grid-host--fit-content :global(.wx-willow-dark-theme) {
		--wx-color-font: var(--color-base-content);
		--wx-background: var(--color-base-100);
		--wx-background-alt: var(--color-base-200);
		--wx-border: 1px solid color-mix(in oklab, var(--color-base-content) 14%, transparent);

		--wx-table-border: var(--wx-border);
		--wx-table-header-border: var(--wx-border);
		--wx-table-header-cell-border: var(--wx-border);
		--wx-table-footer-cell-border: var(--wx-border);
		--wx-table-cell-border: var(--wx-border);

		--wx-table-header-background: color-mix(in oklab, var(--color-base-content) 12%, var(--color-base-100));
		--wx-table-select-background: color-mix(in oklab, var(--color-primary) 22%, var(--color-base-100));
		--wx-table-select-focus-background: color-mix(in oklab, var(--color-primary) 28%, var(--color-base-100));
		--wx-table-select-color: var(--color-base-content);
		--wx-table-select-border: inset 3px 0 var(--color-primary);
		--wx-table-fixed-column-right-border: 3px solid
			color-mix(in oklab, var(--color-base-content) 14%, transparent);

		--wx-table-editor-dropdown-border: var(--wx-border);
		--wx-table-editor-dropdown-shadow: 0 10px 30px
			color-mix(in oklab, var(--color-base-content) 18%, transparent);
	}

	/* Plug FilterBuilder: match templates styling + ensure menu icon is visible without SVAR icon-font. */
	.plugs-filter-builder :global(.wx-willow-theme),
	.plugs-filter-builder :global(.wx-willow-dark-theme) {
		--wx-filter-or-background: var(--color-primary);
		--wx-filter-or-font-color: var(--color-primary-content);
		--wx-filter-and-background: var(--color-accent);
		--wx-filter-and-font-color: var(--color-accent-content);
	}

	.plugs-filter-builder :global(.wx-toolbar.wx-line .wx-button) {
		display: none;
	}

	.plugs-filter-builder :global(.wx-rule .wx-menu-icon) {
		opacity: 1;
		background: var(--color-base-100);
		color: var(--color-base-content);
		border: 1px solid color-mix(in oklab, var(--color-base-content) 14%, transparent);
		box-shadow: 0 1px 0 color-mix(in oklab, var(--color-base-content) 10%, transparent);
		font-style: normal;
	}

	.plugs-filter-builder :global(.wx-rule .wx-menu-icon::before) {
		content: '⋮';
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		font-size: 16px;
		line-height: 1;
	}

	/* Pager: bridge SVAR Willow vars to DaisyUI (same pattern as home channels grid). */
	.svar-grid-pager :global(.wx-willow-theme),
	.svar-grid-pager :global(.wx-willow-dark-theme) {
		--wx-color-font: var(--color-base-content);
		--wx-color-font-alt: color-mix(in oklab, var(--color-base-content) 62%, transparent);
		--wx-color-font-disabled: color-mix(in oklab, var(--color-base-content) 38%, transparent);
		--wx-color-link: var(--color-primary);

		--wx-background: transparent;
		--wx-background-alt: var(--color-base-200);
		--wx-background-hover: color-mix(in oklab, var(--color-base-content) 8%, var(--color-base-200));

		--wx-border: 1px solid color-mix(in oklab, var(--color-base-content) 14%, transparent);
		--wx-icon-color: color-mix(in oklab, var(--color-base-content) 72%, transparent);

		--wx-input-font-color: var(--color-base-content);
		--wx-input-background: var(--color-base-100);
		--wx-input-border: 1px solid color-mix(in oklab, var(--color-base-content) 18%, transparent);
		--wx-input-border-focus: 1px solid var(--color-primary);
		--wx-input-placeholder-color: color-mix(in oklab, var(--color-base-content) 50%, transparent);

		height: auto !important;
		background: transparent;
	}

	.svar-grid-pager :global(.wx-pager) {
		padding: 0;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
		font-size: 0.875rem;
		line-height: 1.25rem;
		color: var(--color-base-content);
	}

	.svar-grid-pager :global(.wx-pager .wx-left),
	.svar-grid-pager :global(.wx-pager .wx-center),
	.svar-grid-pager :global(.wx-pager .wx-right) {
		color: var(--color-base-content);
	}

	.svar-grid-pager :global(.wx-pager .wx-right) {
		color: color-mix(in oklab, var(--color-base-content) 68%, transparent);
	}

	.svar-grid-pager :global(.wx-pager input) {
		background: var(--color-base-100);
		border-color: color-mix(in oklab, var(--color-base-content) 18%, transparent);
		color: var(--color-base-content);
	}

	.svar-grid-pager :global(.wx-pager input:focus) {
		border-color: var(--color-primary);
	}

	.svar-grid-pager :global(.wx-pager .wx-icon) {
		color: var(--color-base-content);
	}

	.svar-grid-pager :global(.wx-pager .wx-icon:hover) {
		background-color: color-mix(in oklab, var(--color-base-content) 8%, var(--color-base-200));
	}

	.svar-grid-pager :global(.wx-pager .wx-icon.wx-disabled) {
		color: color-mix(in oklab, var(--color-base-content) 35%, transparent);
	}
</style>
