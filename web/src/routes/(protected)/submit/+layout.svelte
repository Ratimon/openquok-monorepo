<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import type { SidebarLinkItem } from '$lib/ui/sidebar-expandable/types';

	import { ACCOUNT_MAIN_SIDEBAR_LINKS } from '$lib/config';
	import {
		getRootPathAccount,
		protectedLayoutPagePresenter
	} from '$lib/area-protected';
	import { protectedAppBillingPresenter, isSubscriptionSchedulerLocked } from '$lib/billing';
	import {
		isSchedulerSidebarSegment,
		schedulerBillingSubscribePathSegment
	} from '$lib/billing/utils/subscriptionFeatureLocks';
	import { route, url } from '$lib/utils/path';
	import LaunchDirectoryThemeScope from '$lib/ui/components/launch-showcase/LaunchDirectoryThemeScope.svelte';
	import ProtectedLayout from '$lib/ui/layouts/ProtectedLayout.svelte';

	type Props = { children: Snippet; data: LayoutData };

	let { children, data }: Props = $props();

	const currentUser = $derived((data as App.LayoutData)?.currentUser ?? null);
	const companyNameVm = $derived((data as App.LayoutData)?.companyNameVm ?? 'OpenQuok');
	const rootPathAccount = getRootPathAccount();
	const accountPath = route(rootPathAccount);
	const schedulerLocked = $derived(
		isSubscriptionSchedulerLocked(protectedAppBillingPresenter.subscriptionSchedulerLocked)
	);
	const schedulerBillingHref = url(route(schedulerBillingSubscribePathSegment()));

	const mainLinks: SidebarLinkItem[] = $derived(
		ACCOUNT_MAIN_SIDEBAR_LINKS.map((link) => {
			const locked = schedulerLocked && isSchedulerSidebarSegment(link.segment);
			return {
				label: link.title,
				href: link.segment === '' ? accountPath : route(`${rootPathAccount}/${link.segment}`),
				iconName: link.iconName,
				locked,
				lockedHref: locked ? schedulerBillingHref : undefined
			};
		})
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