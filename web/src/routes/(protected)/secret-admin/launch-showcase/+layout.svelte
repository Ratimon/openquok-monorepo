<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SettingsNavItem, SettingsSidebarContext } from '$lib/ui/sidebar-main/types';

	import { page } from '$app/state';
	import { setContext } from 'svelte';
	import { LAUNCH_SHOWCASE_SIDEBAR_KEY } from '$lib/ui/templates/sidebar-secondary-context';
	import { url } from '$lib/utils/path';
	import {
		getRootPathSecretAdminLaunchShowcaseClaims,
		getRootPathSecretAdminLaunchShowcaseManager,
		getRootPathSecretAdminLaunchShowcaseReview
	} from '$lib/area-admin/constants/getRootPathSecretAdminArea';

	import SidebarSecondary from '$lib/ui/templates/SidebarSecondary.svelte';

	const baseHref = url(getRootPathSecretAdminLaunchShowcaseManager());
	const reviewHref = url(getRootPathSecretAdminLaunchShowcaseReview());
	const claimsHref = url(getRootPathSecretAdminLaunchShowcaseClaims());

	type SectionId = 'dashboard' | 'listing_review' | 'outreach_claims';

	type Props = {
		children: Snippet;
	};

	let { children }: Props = $props();

	const navItems: SettingsNavItem<SectionId>[] = [
		{ id: 'dashboard', label: 'Dashboard' },
		{ id: 'listing_review', label: 'Listing review' },
		{ id: 'outreach_claims', label: 'Outreach claims' }
	];

	function getCurrentSectionFromPathname(pathname: string): SectionId {
		if (pathname.includes('/claims')) return 'outreach_claims';
		if (pathname.includes('/review')) return 'listing_review';
		return 'dashboard';
	}

	const ctx: SettingsSidebarContext<SectionId> = {
		navItems,
		getCurrentSection: () => getCurrentSectionFromPathname(page.url.pathname),
		getSectionTitle: () => {
			const current = getCurrentSectionFromPathname(page.url.pathname);
			return navItems.find((i) => i.id === current)?.label ?? 'Launch showcase';
		},
		getBasePath: () => baseHref,
		getItemHref: (id) => {
			if (id === 'dashboard') return baseHref;
			if (id === 'listing_review') return reviewHref;
			return claimsHref;
		},
		getHeaderTitle: () => 'Launch showcase'
	};

	setContext(LAUNCH_SHOWCASE_SIDEBAR_KEY, ctx);
</script>

<SidebarSecondary contextKey={LAUNCH_SHOWCASE_SIDEBAR_KEY} centerContent={false}>
	{@render children?.()}
</SidebarSecondary>