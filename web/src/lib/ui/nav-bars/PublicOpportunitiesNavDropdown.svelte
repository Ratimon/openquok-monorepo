<script lang="ts">
	import { browser } from '$app/environment';
	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
	import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
	import { getRootPathPublicSkillBuilder } from '$lib/area-public/constants/getRootPathPublicTools';
	import {
		PUBLIC_OPPORTUNITIES_NAV_MAX_LISTINGS_PER_GROUP,
		PUBLIC_OPPORTUNITIES_NAV_SECTIONS,
		type PublicOpportunitiesNavGroupCatalog,
		type PublicOpportunitiesNavLinkCatalogItem,
		type PublicOpportunitiesNavLinkKey,
		type PublicOpportunitiesNavListingItem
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

	function closePanel() {
		open = false;
	}

	function splitIntoColumns<T>(items: readonly T[], columnCount: number): T[][] {
		if (columnCount <= 0 || items.length === 0) return [];
		const size = Math.ceil(items.length / columnCount);
		return Array.from({ length: columnCount }, (_, index) =>
			items.slice(index * size, (index + 1) * size)
		).filter((column) => column.length > 0);
	}

	function groupListingsForMenu(group: PublicOpportunitiesNavGroupCatalog): {
		items: readonly PublicOpportunitiesNavListingItem[];
		showSeeMore: boolean;
	} {
		if (group.items.length <= PUBLIC_OPPORTUNITIES_NAV_MAX_LISTINGS_PER_GROUP) {
			return { items: group.items, showSeeMore: false };
		}
		return {
			items: group.items.slice(0, PUBLIC_OPPORTUNITIES_NAV_MAX_LISTINGS_PER_GROUP),
			showSeeMore: true
		};
	}

	type NavGroupLayout = {
		columnCount: number;
		gridClass: string;
		wrapLabels: boolean;
	};

	const catalogNavWideLayout: NavGroupLayout = {
		columnCount: 2,
		gridClass: 'grid grid-cols-1 gap-x-10 gap-y-1.5 sm:grid-cols-2',
		wrapLabels: true
	};

	function layoutForSection(sectionId: PublicOpportunitiesNavTab): NavGroupLayout {
		if (sectionId === 'building-blocks' || sectionId === 'playbook') {
			return catalogNavWideLayout;
		}
		return {
			columnCount: 3,
			gridClass: 'grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3',
			wrapLabels: false
		};
	}

	let opportunitiesPanelClass = $derived(
		selectedTabId === 'building-blocks' || selectedTabId === 'playbook'
			? '!min-w-[min(100vw-2rem,50rem)] !max-w-[min(100vw-2rem,50rem)] !rounded-xl !border-base-content/10 !bg-base-200 !p-4'
			: '!min-w-[min(100vw-2rem,42rem)] !max-w-[min(100vw-2rem,42rem)] !rounded-xl !border-base-content/10 !bg-base-200 !p-4'
	);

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

{#snippet listingLink(item: PublicOpportunitiesNavListingItem, wrapLabel = false)}
	{@const marketing = hostedMarketingAnchorAttrs(item.pathname, page.url.origin)}
	<a
		href={marketing.href}
		target={marketing.target}
		rel={marketing.rel}
		onclick={handleNavigate}
		class="flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content transition-colors hover:bg-base-100/80 hover:text-primary"
	>
		<span
			class="grid size-7 shrink-0 place-items-center overflow-hidden rounded-md border border-white/10 bg-base-100/80 text-xs font-bold leading-none text-base-content/80"
			aria-hidden="true"
		>
			{#if item.logoSrc}
				<img src={item.logoSrc} alt="" width="28" height="28" class="size-7 object-cover" loading="lazy" />
			{:else if item.iconName}
				<AbstractIcon
					name={item.iconName}
					width="16"
					height="16"
					class="size-4"
					focusable="false"
				/>
			{:else}
				<span class="select-none">{item.label.slice(0, 1).toUpperCase()}</span>
			{/if}
		</span>
		<span
			class={wrapLabel
				? 'min-w-0 flex-1 text-pretty break-words leading-snug'
				: 'min-w-0 truncate'}
			title={item.label}
		>
			{item.label}
		</span>
	</a>
{/snippet}

{#snippet seeMoreLink(pathname: string, contextLabel: string)}
	{@const marketing = hostedMarketingAnchorAttrs(pathname, page.url.origin)}
	<a
		href={marketing.href}
		target={marketing.target}
		rel={marketing.rel}
		onclick={handleNavigate}
		class="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-base-content/80 transition-colors hover:bg-base-100/80 hover:text-primary"
		aria-label="See more in {contextLabel}"
	>
		<span
			class="grid size-7 shrink-0 place-items-center rounded-md border border-dashed border-base-content/20 bg-base-100/50"
			aria-hidden="true"
		>
			<AbstractIcon
				name={icons.ChevronRight.name}
				width="16"
				height="16"
				class="size-4 opacity-80"
				focusable="false"
			/>
		</span>
		<span class="truncate">See more</span>
	</a>
{/snippet}

{#snippet navGroup(
	group: PublicOpportunitiesNavGroupCatalog,
	isFirst: boolean,
	layout: NavGroupLayout
)}
	{@const menu = groupListingsForMenu(group)}
	{@const columns = splitIntoColumns(menu.items, layout.columnCount)}
	{@const showSeeMore = menu.showSeeMore || group.seeMoreAlways === true}
	{@const headingMarketing = hostedMarketingAnchorAttrs(group.headingPathname, page.url.origin)}
	<div class={isFirst ? '' : 'mt-3 border-t border-base-content/10 pt-3'}>
		<a
			href={headingMarketing.href}
			target={headingMarketing.target}
			rel={headingMarketing.rel}
			onclick={handleNavigate}
			class="mb-1 block rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-base-content/50 transition-colors hover:bg-base-100/80 hover:text-primary"
		>
			{group.heading}
		</a>
		<div class={layout.gridClass} aria-label={group.heading}>
			{#each columns as column, columnIndex (column.map((item) => item.slug).join('-'))}
				<div class="flex min-w-0 flex-col gap-0.5">
					{#each column as item (item.slug)}
						{@render listingLink(item, layout.wrapLabels)}
					{/each}
					{#if showSeeMore && columnIndex === columns.length - 1}
						{@render seeMoreLink(group.headingPathname, group.heading)}
					{/if}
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

{#snippet sectionNavContent(sectionId: PublicOpportunitiesNavTab, scrollable: boolean)}
	{@const section =
		PUBLIC_OPPORTUNITIES_NAV_SECTIONS.find((item) => item.id === sectionId) ?? activeSection}
	{@const layout = layoutForSection(sectionId)}
	{#if section}
		<div
			class={scrollable
				? 'flex max-h-[min(70vh,calc(100dvh-7rem))] flex-col'
				: 'flex flex-col'}
		>
			<div
				class={scrollable
					? 'min-h-0 flex-1 overflow-y-auto overscroll-y-contain pr-0.5 [-webkit-overflow-scrolling:touch]'
					: ''}
			>
				{#each section.groups as group, index (group.heading)}
					{@render navGroup(group, index === 0, layout)}
				{/each}
			</div>
			<div class="mt-2 shrink-0 border-t border-base-content/10 bg-base-200 pt-2">
				<div
					class="grid grid-cols-1 gap-x-6 gap-y-0.5 sm:grid-cols-2"
					aria-label="{section.label} hub links"
				>
					{#each section.footerLinks as link (link.key)}
						{@render footerLink(link)}
					{/each}
				</div>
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
				{@render sectionNavContent(section.id, true)}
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
		showCloseButton
	>
		{@render inlineContent()}
	</PublicNavCollapsibleSection>
{:else}
	<ShiftingTabDropdown
		bind:open
		bind:selectedTabId
		{tabs}
		panelAlign="start"
		panelClass={opportunitiesPanelClass}
		onClose={closePanel}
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

		{@render sectionNavContent(selectedTabId, true)}
	</ShiftingTabDropdown>
{/if}