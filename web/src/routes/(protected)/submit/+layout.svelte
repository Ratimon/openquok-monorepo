<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import type { SidebarLinkItem } from '$lib/ui/sidebar-expandable/types';

	import { ACCOUNT_MAIN_SIDEBAR_LINKS } from '$lib/config';
	import {
		getRootPathAccount,
		getRootPathCalendar,
		protectedLayoutPagePresenter
	} from '$lib/area-protected';
	import { firstBillingGatePresenter, isSubscriptionSchedulerLocked } from '$lib/billing';
	import { route } from '$lib/utils/path';
	import LaunchDirectoryThemeScope from '$lib/ui/components/launch-showcase/LaunchDirectoryThemeScope.svelte';
	import ProtectedLayout from '$lib/ui/layouts/ProtectedLayout.svelte';

	type Props = { children: Snippet; data: LayoutData };

	let { children, data }: Props = $props();

	const currentUser = $derived((data as App.LayoutData)?.currentUser ?? null);
	const companyNameVm = $derived((data as App.LayoutData)?.companyNameVm ?? 'OpenQuok');
	const rootPathAccount = getRootPathAccount();
	const accountPath = route(rootPathAccount);
	const schedulerLocked = $derived(
		isSubscriptionSchedulerLocked(firstBillingGatePresenter.restrictFreeUser)
	);

	const mainLinks: SidebarLinkItem[] = $derived(
		ACCOUNT_MAIN_SIDEBAR_LINKS.map((link) => ({
			label: link.title,
			href: link.segment === '' ? accountPath : route(`${rootPathAccount}/${link.segment}`),
			iconName: link.iconName,
			locked: schedulerLocked && link.segment === getRootPathCalendar()
		}))
	);

	const notificationsDockPreview = $derived(protectedLayoutPagePresenter.getNotificationsDockPreview());
</script>

<ProtectedLayout
	{currentUser}
	companyName={companyNameVm}
	{mainLinks}
	notificationsDockPreview={notificationsDockPreview}
	editorDockNotificationBadge={protectedLayoutPagePresenter.editorDockNotificationUnreadCount}
>
	<LaunchDirectoryThemeScope>
		{@render children?.()}
	</LaunchDirectoryThemeScope>
</ProtectedLayout>