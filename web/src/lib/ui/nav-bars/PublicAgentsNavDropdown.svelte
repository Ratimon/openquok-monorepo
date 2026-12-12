<script lang="ts">
	import type { IconName } from '$data/icons';
	import type { PublicAgentLandingPageViewModel } from '$lib/content/constants/agents';
	import type { PublicMcpLandingPageViewModel } from '$lib/content/constants/mcps';

	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import { listPublicAgentsForHub } from '$lib/content/constants/agents';
	import { listPublicMcpLandingPages } from '$lib/content/constants/mcps';
	import { getRootPathPublicAgent } from '$lib/area-public/constants/getRootPathPublicAgents';
	import { hostedMarketingAnchorAttrs, hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { isParentRoute, route } from '$lib/utils/path';

	import * as DropdownMenu from '$lib/ui/dropdown-menu/index.js';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import PublicNavCollapsibleSection from '$lib/ui/nav-bars/PublicNavCollapsibleSection.svelte';
	import { useNavDropdownSmBreakpoint } from '$lib/ui/nav-bars/navDropdownSmBreakpoint.svelte';
	import {
		effectiveColumnCountForNavGrid,
		splitIntoColumns
	} from '$lib/utils/splitIntoColumns';

	type Props = {
		title: string;
		agentsPath: string;
		tabClass?: string;
		whenSelected?: string;
		whenUnselected?: string;
		inline?: boolean;
		onAfterNavigate?: () => void;
	};

	type AgentsNavEntry = {
		slug: string;
		label: string;
		icon: IconName;
		available: boolean;
	};

	let {
		title,
		agentsPath,
		tabClass = '',
		whenSelected = '',
		whenUnselected = '',
		inline = false,
		onAfterNavigate
	}: Props = $props();

	const navDropdownColumnCount = 3;
	const smBreakpoint = useNavDropdownSmBreakpoint();

	const agentHosts = sortByAgentLabel(listPublicAgentsForHub());
	const mcpClients = sortByAgentLabel(listPublicMcpLandingPages());
	const agentColumns = $derived(
		splitIntoColumns(
			agentHosts.map(toNavEntry),
			effectiveColumnCountForNavGrid(navDropdownColumnCount, smBreakpoint.isSmUp)
		)
	);
	const mcpColumns = $derived(
		splitIntoColumns(
			mcpClients.map(toNavEntry),
			effectiveColumnCountForNavGrid(navDropdownColumnCount, smBreakpoint.isSmUp)
		)
	);

	let isActive = $derived(isParentRoute(page.url.pathname, agentsPath));

	function sortByAgentLabel<T extends { agentLabel: string }>(items: readonly T[]): T[] {
		return [...items].sort((a, b) =>
			a.agentLabel.localeCompare(b.agentLabel, undefined, { sensitivity: 'base' })
		);
	}

	function toNavEntry(
		landingPage: PublicAgentLandingPageViewModel | PublicMcpLandingPageViewModel
	): AgentsNavEntry {
		return {
			slug: landingPage.slug,
			label: landingPage.agentLabel,
			icon: landingPage.icon,
			available: landingPage.available
		};
	}

	function entryHref(entry: AgentsNavEntry): string | undefined {
		if (!entry.available) return undefined;
		return hostedMarketingHref(route(getRootPathPublicAgent(entry.slug)), page.url.origin);
	}

	function entryAnchor(entry: AgentsNavEntry) {
		const href = entryHref(entry);
		if (!href) return undefined;
		return hostedMarketingAnchorAttrs(href, page.url.origin);
	}

	function handleNavigate() {
		onAfterNavigate?.();
	}

	const seeAll = $derived(hostedMarketingAnchorAttrs(agentsPath, page.url.origin));
</script>

{#snippet agentsNavContent()}
	<div>
		<p class="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-base-content/50">
			Autonomous Agent
		</p>
		<div
			class="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3"
			aria-label="Autonomous agent integrations"
		>
			{#each agentColumns as column (column.map((entry) => entry.slug).join('-'))}
				<div class="flex min-w-0 flex-col gap-0.5">
					{#each column as entry (entry.slug)}
						{@const marketing = entryAnchor(entry)}
						{#if marketing}
							<a
								href={marketing.href}
								target={marketing.target}
								rel={marketing.rel}
								onclick={handleNavigate}
								class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content transition-colors hover:bg-base-100/80 hover:text-primary"
							>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-base-100/80"
									aria-hidden="true"
								>
									<AbstractIcon
										name={entry.icon}
										width="16"
										height="16"
										class="size-4"
										focusable="false"
									/>
								</span>
								<span class="truncate">{entry.label}</span>
							</a>
						{:else}
							<span
								class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content/45"
								title="Coming soon"
							>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-md border border-white/5 bg-base-100/40"
									aria-hidden="true"
								>
									<AbstractIcon
										name={entry.icon}
										width="16"
										height="16"
										class="size-4 opacity-60"
										focusable="false"
									/>
								</span>
								<span class="truncate">{entry.label}</span>
							</span>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</div>
	<div class="mt-3 border-t border-base-content/10 pt-3">
		<p class="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-base-content/50">MCP</p>
		<div
			class="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3"
			aria-label="MCP client integrations"
		>
			{#each mcpColumns as column (column.map((entry) => entry.slug).join('-'))}
				<div class="flex min-w-0 flex-col gap-0.5">
					{#each column as entry (entry.slug)}
						{@const marketing = entryAnchor(entry)}
						{#if marketing}
							<a
								href={marketing.href}
								target={marketing.target}
								rel={marketing.rel}
								onclick={handleNavigate}
								class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content transition-colors hover:bg-base-100/80 hover:text-primary"
							>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-base-100/80"
									aria-hidden="true"
								>
									<AbstractIcon
										name={entry.icon}
										width="16"
										height="16"
										class="size-4"
										focusable="false"
									/>
								</span>
								<span class="truncate">{entry.label}</span>
							</a>
						{:else}
							<span
								class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content/45"
								title="Coming soon"
							>
								<span
									class="grid size-7 shrink-0 place-items-center rounded-md border border-white/5 bg-base-100/40"
									aria-hidden="true"
								>
									<AbstractIcon
										name={entry.icon}
										width="16"
										height="16"
										class="size-4 opacity-60"
										focusable="false"
									/>
								</span>
								<span class="truncate">{entry.label}</span>
							</span>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	</div>
	<div class="mt-2 border-t border-base-content/10 pt-2">
		<a
			href={seeAll.href}
			target={seeAll.target}
			rel={seeAll.rel}
			onclick={handleNavigate}
			class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content transition-colors hover:bg-base-100/80 hover:text-primary"
		>
			<span
				class="grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-base-100/80"
				aria-hidden="true"
			>
				<AbstractIcon
					name={icons.Grid3x3.name}
					width="16"
					height="16"
					class="size-4"
					focusable="false"
				/>
			</span>
			<span class="truncate">See All</span>
		</a>
	</div>
{/snippet}

{#if inline}
	<PublicNavCollapsibleSection
		{title}
		{tabClass}
		{whenSelected}
		{whenUnselected}
		{isActive}
		showCloseButton
	>
		{@render agentsNavContent()}
	</PublicNavCollapsibleSection>
{:else}
	<DropdownMenu.Root>
		<DropdownMenu.Trigger
			type="button"
			class="{tabClass} inline-flex cursor-pointer items-center gap-1 border-none bg-transparent {isActive
				? whenSelected
				: whenUnselected}"
		>
			{title}
			<span aria-hidden="true">
				<AbstractIcon
					name={icons.ChevronDown.name}
					width="16"
					height="16"
					class="size-4 shrink-0 opacity-70"
					focusable="false"
				/>
			</span>
		</DropdownMenu.Trigger>
		<DropdownMenu.Content
			align="center"
			sideOffset={10}
			class="w-[min(calc(100vw-2rem),42rem)] rounded-xl border border-base-content/10 bg-base-200 p-4 shadow-xl"
		>
			{@render agentsNavContent()}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
{/if}
