<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import type { SidebarLinkItem } from '$lib/ui/sidebar-expandable/types';

	import { browser } from '$app/environment';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { url } from '$lib/utils/path';
	import { protectedLayoutPagePresenter } from '$lib/area-protected';
	import {
		getRootPathSecretAdminArea,
		getRootPathSecretAdminFeedbackManager,
		getRootPathSecretAdminRoleManager,
		getRootPathSecretAdminPermissionManager,
		getRootPathSecretAdminBlogManager,
		getRootPathSecretAdminBullBoard,
		getRootPathSecretAdminConfigManager,
		getRootPathSecretAdminEmailManager,
		getRootPathSecretAdminCatalogManager,
		getRootPathSecretAdminLinkDirectoryManager,
		getRootPathSecretAdminLaunchShowcaseManager
	} from '$lib/area-admin/constants/getRootPathSecretAdminArea';
	import { getRootPathAccount } from '$lib/area-protected/getRootPathProtectedArea';
	import { icons } from '$data/icons';
	import ProtectedLayout from '$lib/ui/layouts/ProtectedLayout.svelte';

	// /secret-admin
	const rootPathSecretAdminArea = getRootPathSecretAdminArea();
	const secretAdminAreaHref = url(rootPathSecretAdminArea);

	// /secret-admin/feedback-manager
	const rootPathSecretAdminFeedbackManager = getRootPathSecretAdminFeedbackManager();
	const secretAdminFeedbackManagerHref = url(rootPathSecretAdminFeedbackManager);

	// /secret-admin/role-manager
	const rootPathSecretAdminRoleManager = getRootPathSecretAdminRoleManager();
	const secretAdminRoleManagerHref = url(rootPathSecretAdminRoleManager);

	// /secret-admin/permission-manager
	const rootPathSecretAdminPermissionManager = getRootPathSecretAdminPermissionManager();
	const secretAdminPermissionManagerHref = url(rootPathSecretAdminPermissionManager);

	// /secret-admin/email-manager
	const rootPathSecretAdminEmailManager = getRootPathSecretAdminEmailManager();
	const secretAdminEmailManagerHref = url(rootPathSecretAdminEmailManager);

	// /secret-admin/bull-board
	const rootPathSecretAdminBullBoard = getRootPathSecretAdminBullBoard();
	const secretAdminBullBoardHref = url(rootPathSecretAdminBullBoard);

	// /secret-admin/blog-manager
	const rootPathSecretAdminBlogManager = getRootPathSecretAdminBlogManager();
	const secretAdminBlogManagerHref = url(rootPathSecretAdminBlogManager);

	// /secret-admin/catalog-manager
	const rootPathSecretAdminCatalogManager = getRootPathSecretAdminCatalogManager();
	const secretAdminCatalogManagerHref = url(rootPathSecretAdminCatalogManager);

	// /secret-admin/link-directory-manager
	const rootPathSecretAdminLinkDirectoryManager = getRootPathSecretAdminLinkDirectoryManager();
	const secretAdminLinkDirectoryManagerHref = url(rootPathSecretAdminLinkDirectoryManager);

	const rootPathSecretAdminLaunchShowcaseManager = getRootPathSecretAdminLaunchShowcaseManager();
	const secretAdminLaunchShowcaseManagerHref = url(rootPathSecretAdminLaunchShowcaseManager);

	// /secret-admin/config-manager
	const rootPathSecretAdminConfigManager = getRootPathSecretAdminConfigManager();
	const secretAdminConfigManagerHref = url(rootPathSecretAdminConfigManager);

	// /account
	const rootPathAccount = getRootPathAccount();
	const accountHref = url(rootPathAccount);

	type Props = {
		children: Snippet;
		data: LayoutData;
	};

	let { children, data }: Props = $props();
	const currentUser = $derived((data as App.LayoutData)?.currentUser ?? null);
	const companyNameVm = $derived((data as App.LayoutData)?.companyNameVm ?? 'OpenQuok');

	const secretAdminLinks: SidebarLinkItem[] = [
		{ label: 'Admin Dashboard', href: secretAdminAreaHref, iconName: icons.Gauge.name },
		{ label: 'Feedback manager', href: secretAdminFeedbackManagerHref, iconName: icons.MessageCircle.name },
		{ label: 'Role manager', href: secretAdminRoleManagerHref, iconName: icons.UserCheck.name },
		{ label: 'Permission manager', href: secretAdminPermissionManagerHref, iconName: icons.User2.name },
		{ label: 'Email manager', href: secretAdminEmailManagerHref, iconName: icons.Mail.name },
		{ label: 'Queue dashboard', href: secretAdminBullBoardHref, iconName: icons.Activity.name },
		{ label: 'Blog Manager', href: secretAdminBlogManagerHref, iconName: icons.FileText.name },
		{
			label: 'Playbooks / building blocks manager',
			href: secretAdminCatalogManagerHref,
			iconName: icons.LayoutTemplate.name
		},
		{
			label: 'Link directory manager',
			href: secretAdminLinkDirectoryManagerHref,
			iconName: icons.Link.name
		},
		{
			label: 'Launch showcase',
			href: secretAdminLaunchShowcaseManagerHref,
			iconName: icons.ChartBar.name
		},
		{ label: 'Config manager', href: secretAdminConfigManagerHref, iconName: icons.Cog.name },
		{ label: 'Exit admin area', href: accountHref, iconName: icons.LogOut.name }
	];

	const notificationsDockPreview = $derived(protectedLayoutPagePresenter.getNotificationsDockPreview());

	function refreshDockBadge() {
		if (!browser) return;
		void protectedLayoutPagePresenter.refreshEditorDockNotifications();
	}

	onMount(refreshDockBadge);

	afterNavigate(refreshDockBadge);
</script>

<ProtectedLayout
	{currentUser}
	companyName={companyNameVm}
	mainLinks={secretAdminLinks}
	notificationsDockPreview={notificationsDockPreview}
	editorDockNotificationBadge={protectedLayoutPagePresenter.editorDockNotificationUnreadCount}
>
	{@render children?.()}
</ProtectedLayout>