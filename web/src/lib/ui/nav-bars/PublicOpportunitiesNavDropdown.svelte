<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
	import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
	import { getRootPathPublicSkillBuilder } from '$lib/area-public/constants/getRootPathPublicTools';
	import {
		PUBLIC_OPPORTUNITIES_NAV_SECTIONS,
		type PublicOpportunitiesNavCategoryCatalogItem,
		type PublicOpportunitiesNavGroupCatalog,
		type PublicOpportunitiesNavLinkCatalogItem,
		type PublicOpportunitiesNavLinkKey
	} from '$lib/content/constants/publicOpportunitiesNavCatalog';
	import {
		OPEN_PUBLIC_OPPORTUNITIES_NAV_EVENT,
		PUBLIC_NAVBAR_OPPORTUNITIES_ANCHOR_ID,
		type PublicOpportunitiesNavTab
	} from '$lib/config/constants/config';
	import { hostedMarketingAnchorAttrs } from '$lib/utils/hostedMarketingHref';
	import { isParentRoute, route } from '$lib/utils/path';

	import { ShiftingTabDropdown } from '$lib/ui/dropdown-shifting';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import PublicNavCollapsibleSection from '$lib/ui/nav-bars/PublicNavCollapsibleSection.svelte';

	type Props = {
		title: string;
		opportunitiesPath: string;
		tabClass?: string;
		whenSelected?: string;
		whenUnselected?: string;
		inline?: boolean;
		onAfterNavigate?: () => void;
	};

	const playbooksHubPath = route(getRootPathPublicPlaybooks());
	const buildingBlocksHubPath = route(getRootPathPublicBuildingBlocks());
	const skillBuilderPath = route(getRootPathPublicSkillBuilder());

	const footerLinkIcons: Record<PublicOpportunitiesNavLinkKey, string> = {
		'see-all': icons.Grid3x3.name,
		categories: icons.FolderInput.name,
		tags: icons.Tags.name,
		'skill-builder': icons.LayoutTemplate.name,
		'openquok-core': icons.OpenQuok.name,
		skills: icons.Terminal.name,
		mcp: icons.Bot.name,
		both: icons.FileText.name
	};

	const tabs = PUBLIC_OPPORTUNITIES_NAV_SECTIONS.map((section) => ({
		id: section.id,
		label: section.label
	}));

	let {
		title,
		opportunitiesPath,
		tabClass = '',
		whenSelected = '',
		whenUnselected = '',
		inline = false,
		onAfterNavigate
	}: Props = $props();

	let open = $state(false);
	let selectedTabId = $state<(typeof tabs)[number]['id']>('backlinks');

	let isActive = $derived(
		isParentRoute(page.url.pathname, opportunitiesPath) ||
			isParentRoute(page.url.pathname, playbooksHubPath) ||
			isParentRoute(page.url.pathname, buildingBlocksHubPath) ||
			isParentRoute(page.url.pathname, skillBuilderPath)
	);

	let activeSection = $derived(
		PUBLIC_OPPORTUNITIES_NAV_SECTIONS.find((section) => section.id === selectedTabId)
	);

	function handleNavigate() {
		open = false;
		onAfterNavigate?.();
	}

	function splitIntoColumns<T>(items: readonly T[], columnCount: number): T[][] {
		if (columnCount <= 0 || items.length === 0) return [];
		const size = Math.ceil(items.length / columnCount);
		return Array.from({ length: columnCount }, (_, index) =>
			items.slice(index * size, (index + 1) * size)
		).filter((column) => column.length > 0);
	}

	function isValidOpportunitiesTab(tab: unknown): tab is PublicOpportunitiesNavTab {
		return tab === 'backlinks' || tab === 'playbook' || tab === 'building-blocks';
	}

	$effect(() => {
		if (!browser) return;

		const handler = (event: Event) => {
			const tab = (event as CustomEvent<{ tab?: PublicOpportunitiesNavTab }>).detail?.tab;
			if (!isValidOpportunitiesTab(tab)) return;
			selectedTabId = tab;
			open = true;
		};

		window.addEventListener(OPEN_PUBLIC_OPPORTUNITIES_NAV_EVENT, handler);
		return () => window.removeEventListener(OPEN_PUBLIC_OPPORTUNITIES_NAV_EVENT, handler);
	});
</script>

{#snippet categoryLink(item: PublicOpportunitiesNavCategoryCatalogItem)}
	{@const marketing = hostedMarketingAnchorAttrs(item.pathname, page.url.origin)}
	<a
		href={marketing.href}
		target={marketing.target}
		rel={marketing.rel}
		onclick={handleNavigate}
		class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content transition-colors hover:bg-base-100/80 hover:text-primary"
	>
		<span
			class="grid size-7 shrink-0 place-items-center rounded-md border border-white/10 bg-base-100/80 text-sm leading-none"
			aria-hidden="true"
		>
			{#if item.glyph}
				<span class="select-none">{item.glyph}</span>
			{:else if item.navIconKey}
				<AbstractIcon
					name={footerLinkIcons[item.navIconKey]}
					width="16"
					height="16"
					class="size-4"
					focusable="false"
				/>
			{:else}
				<AbstractIcon
					name={icons.FolderInput.name}
					width="16"
					height="16"
					class="size-4"
					focusable="false"
				/>
			{/if}
		</span>
		<span class="truncate">{item.label}</span>
	</a>
{/snippet}

{#snippet navGroup(group: PublicOpportunitiesNavGroupCatalog, isFirst: boolean)}
	{@const columns = splitIntoColumns(group.items, 3)}
	<div class={isFirst ? '' : 'mt-3 border-t border-base-content/10 pt-3'}>
		<p class="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-base-content/50">
			{group.heading}
		</p>
		<div
			class="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3"
			aria-label={group.heading}
		>
			{#each columns as column (column.map((item) => item.slug).join('-'))}
				<div class="flex min-w-0 flex-col gap-0.5">
					{#each column as item (item.slug)}
						{@render categoryLink(item)}
					{/each}
				</div>
			{/each}
		</div>
	</div>
{/snippet}

{#snippet footerLink(link: PublicOpportunitiesNavLinkCatalogItem)}
	{@const marketing = hostedMarketingAnchorAttrs(link.pathname, page.url.origin)}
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
				name={footerLinkIcons[link.key]}
				width="16"
				height="16"
				class="size-4"
				focusable="false"
			/>
		</span>
		<span class="truncate">{link.label}</span>
	</a>
{/snippet}

{#snippet sectionNavContent(sectionId: PublicOpportunitiesNavTab)}
	{@const section =
		PUBLIC_OPPORTUNITIES_NAV_SECTIONS.find((item) => item.id === sectionId) ?? activeSection}
	{#if section}
		{#each section.groups as group, index (group.heading)}
			{@render navGroup(group, index === 0)}
		{/each}
		<div class="mt-2 border-t border-base-content/10 pt-2">
			<div
				class="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2"
				aria-label="{section.label} hub links"
			>
				{#each section.footerLinks as link (link.key)}
					{@render footerLink(link)}
				{/each}
			</div>
		</div>
	{/if}
{/snippet}

{#snippet inlineContent()}
	<div class="space-y-4">
		{#each PUBLIC_OPPORTUNITIES_NAV_SECTIONS as section (section.id)}
			<div class={section.id === 'backlinks' ? '' : 'border-t border-base-content/10 pt-4'}>
				<p class="px-2 pb-1 text-xs font-semibold uppercase tracking-wide text-base-content/50">
					{section.label}
				</p>
				{@render sectionNavContent(section.id)}
			</div>
		{/each}
	</div>
{/snippet}

{#if inline}
	<PublicNavCollapsibleSection
		{title}
		{tabClass}
		{whenSelected}
		{whenUnselected}
		{isActive}
		contentClass="max-w-2xl"
	>
		{@render inlineContent()}
	</PublicNavCollapsibleSection>
{:else}
	<ShiftingTabDropdown
		bind:open
		bind:selectedTabId
		{tabs}
		panelAlign="start"
		panelClass="!min-w-[min(100vw-2rem,42rem)] !max-w-[min(100vw-2rem,42rem)] !rounded-xl !border-base-content/10 !bg-base-200 !p-4"
	>
		{#snippet trigger({ toggle, expanded })}
			<button
				type="button"
				id={PUBLIC_NAVBAR_OPPORTUNITIES_ANCHOR_ID}
				class="{tabClass} inline-flex scroll-mt-4 cursor-pointer items-center gap-1 border-none bg-transparent {isActive
					? whenSelected
					: whenUnselected}"
				aria-expanded={expanded}
				aria-haspopup="dialog"
				onclick={toggle}
			>
				{title}
				<span aria-hidden="true">
					<AbstractIcon
						name={icons.ChevronDown.name}
						width="16"
						height="16"
						class="size-4 shrink-0 opacity-70 transition-transform {expanded ? 'rotate-180' : ''}"
						focusable="false"
					/>
				</span>
			</button>
		{/snippet}

		{@render sectionNavContent(selectedTabId)}
	</ShiftingTabDropdown>
{/if}