<script lang="ts">
	import type { PageData } from './$types';
	import type { CreateSocialPostChannelViewModel } from '$lib/channels';
	import type { SetRowViewModel, SetSnapshotViewModel } from '$lib/sets';
	import type { PostsLimitContext } from '$lib/ui/components/posts/postsLimitContext';
	import type { AccountHomeDashboardTab } from '$lib/ui/components/home/AccountHomeDashboardTabs.svelte';
	import {
		ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT,
		isLegacyAutoSubmitTabQuery,
		parseAccountHomeDashboardTab
	} from '$lib/ui/components/home/accountHomeDashboardTab';
	import type {
		AutoLaunchProfileMediaPatch,
		AutoLaunchProfileSavePayload
	} from '$lib/auto-launch/AutoLaunchProducts.presenter.svelte';
	import type {
		DeleteBusinessProfileModalData,
		DeleteBusinessProfileModalResult
	} from '$lib/auto-launch/deleteBusinessProfileModal.types';

	// --- App / routing ---
	import { browser } from '$app/environment';
	import { getContext } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { absoluteUrl, route, url } from '$lib/utils/path';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { scheduleDeferredWork } from '$lib/utils/scheduleDeferredWork';
	import { hasUserSetPostingScheduleTimezone } from '$lib/utils/postingSchedulePreferences';

	// --- Area & integrations ---
	import {
		getRootPathAccount,
		getRootPathCalendar,
		getRootPathPlugs,
		getRootPathTemplates,
		protectedCalendarPagePresenter,
		protectedHomePagePresenter,
		protectedLayoutPagePresenter,
		protectedSettingsPagePresenter,
		WorkspaceSettingsStatus
	} from '$lib/area-protected';
	import { getRootPathPublicDocs } from '$lib/area-public/constants/getRootPathPublicDocs';
	import { getRootPathPublicBlogPost } from '$lib/area-public/constants/getRootPathPublicBlog';
	import { getSetPresenter } from '$lib/sets';
	import { integrationOAuthCallbackPath } from '$lib/integrations/utils/oauthCallbackPath';
	import {
		ACCOUNT_BILLING_TAB_LAUNCH,
		ACCOUNT_BILLING_TAB_SOCIAL,
		accountBillingTabPathSegment,
		protectedAppBillingPresenter,
		isSubscriptionSchedulerLocked,
		ownedAccountBillingPresenter,
		tierDisplayName
	} from '$lib/billing';
	import { schedulerBillingSubscribePathSegment } from '$lib/billing/utils/subscriptionFeatureLocks';
	import { isUnlimitedTeamMembersPerWorkspace } from 'openquok-common';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { workspaceSettingsPresenter } from '$lib/settings';
	import { buildAccountSettingsSearchParams } from '$lib/settings/utils/buildAccountSettingsSearch';
	import { getPublicBrowserExtensionChromeStoreCtaHref } from '$lib/content/constants/landing/browser-extension-chrome-cta';
	import {
		GETTING_STARTED_BROWSER_EXTENSION_KIND,
		GETTING_STARTED_NOTICE_KIND,
		GETTING_STARTED_TIKTOK_WARMUP_KIND,
		isOnboardingCompleted,
		markOnboardingCompleted,
		persistHomeNoticeDismissed,
		firstRunExperiencePresenter,
		productTourResetPresenter,
		readHomeNoticeDismissed
	} from '$lib/onboarding';

	// --- Feedback ---
	import { fireProductEvent } from '$lib/product-analytics';
	import { toast } from '$lib/ui/sonner';

	// --- Data / icons ---
	import { icons } from '$data/icons';
	// --- UI ---
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import CreateSocialPostModal from '$lib/ui/components/posts/CreateSocialPostModal.svelte';
	import SetPickerDialog from '$lib/ui/components/posts/SetPickerDialog.svelte';
	import MoveChannelGroupModal from '$lib/ui/components/posts/MoveChannelGroupModal.svelte';
	import OnBoardingModal from '$lib/ui/components/onboarding/OnBoardingModal.svelte';
	import TimeTable from '$lib/ui/components/posts/TimeTable.svelte';
	import ShowChannelActionsModal from '$lib/ui/components/posts/ShowChannelActionsModal.svelte';
	import ShowPostActionsModal from '$lib/ui/components/posts/ShowPostActionsModal.svelte';
	import AbstractModal from '$lib/ui/modals/AbstractModal.svelte';
	import PostKanbanBoard from '$lib/ui/components/posts/kanban/PostKanbanBoard.svelte';
	import HomeAccountNoticeBanner from '$lib/ui/components/home/HomeAccountNoticeBanner.svelte';
	import AccountAreaPageHeaderSync from '$lib/ui/components/account/AccountAreaPageHeaderSync.svelte';
	import AccountGettingStartedModal from '$lib/ui/components/home/AccountGettingStartedModal.svelte';
	import AccountGettingStartedSidebarCard from '$lib/ui/components/home/AccountGettingStartedSidebarCard.svelte';
	import AccountHomeDashboardTabs from '$lib/ui/components/home/AccountHomeDashboardTabs.svelte';
	import AccountHomeNotificationsFeed from '$lib/ui/components/home/AccountHomeNotificationsFeed.svelte';
	import AccountLaunchpadTab from '$lib/ui/components/home/AccountLaunchpadTab.svelte';
	import AccountPlanOverviewSection from '$lib/ui/components/home/AccountPlanOverviewSection.svelte';
	import MyChannelsSection from '$lib/ui/components/channels/MyChannelsSection.svelte';
	import MyProductsTab from '$lib/ui/components/account/MyProductsTab.svelte';
	import MyWorkspacesSection from '$lib/ui/components/workspaces/MyWorkspacesSection.svelte';
	import { postsLimitKey } from '$lib/ui/components/posts/postsLimitContext';
	import {
		channelCapKey,
		countActiveChannels,
		openChannelLimitDialogForMutation,
		type ChannelCapContext
	} from '$lib/ui/components/channels/channelCapContext';

	// /account
	const rootPathAccount = getRootPathAccount();
	const accountPath = route(rootPathAccount);

	// /account/calendar
	const rootPathCalendar = getRootPathCalendar();
	const calendarPath = route(`${rootPathAccount}/${rootPathCalendar}`);

	const rootPathPlugs = getRootPathPlugs();
	const plugsPath = route(`${rootPathAccount}/${rootPathPlugs}`);

	const rootPathTemplates = getRootPathTemplates();
	const templatesPath = route(`${rootPathAccount}/${rootPathTemplates}`);

	const rootPathPublicDocs = getRootPathPublicDocs();
	const publicDocsPath = route(rootPathPublicDocs);
	const cliDocsHref = $derived(
		hostedMarketingHref(`${publicDocsPath}/getting-started-for-cli`, page.url.origin)
	);
	const mcpSetupGuidesHref = $derived(
		hostedMarketingHref(`${publicDocsPath}/mcp-setup-guides`, page.url.origin)
	);

	// /blog/how-to-warm-up-a-tiktok-account-to-reach-a-us-audience
	const tiktokWarmUpGuideHref = $derived(
		hostedMarketingHref(
			route(getRootPathPublicBlogPost('how-to-warm-up-a-tiktok-account-to-reach-a-us-audience')),
			page.url.origin
		)
	);
	const browserExtensionChromeStoreHref = $derived(
		`${getPublicBrowserExtensionChromeStoreCtaHref()}?utm_source=getting-started-checklist`
	);

	const pagePresenter = protectedHomePagePresenter;
	const autoLaunchProductsPresenter = pagePresenter.autoLaunchProductsPresenter;
	const postKanbanBoard = pagePresenter.postKanbanBoardPresenter;
	const channelsGridPresenter = pagePresenter.channelsGridTable;
	const channelsFilterPresenter = pagePresenter.channelsGridFilterBuilder;

	/** Stable ref for composer `bind:` chain (`pagePresenter.createSocialPostPresenter`). */
	let createSocialPostModalPresenter = $state.raw(pagePresenter.createSocialPostPresenter);

	type Props = {
		data: PageData;
	};

	let { data }: Props = $props();

	const postsLimitCtx = getContext<PostsLimitContext>(postsLimitKey);
	const channelCapCtx = getContext<ChannelCapContext | undefined>(channelCapKey);

	// --- Layout data ---
	let currentUser = $derived((data as App.LayoutData)?.currentUser ?? (page.data as App.LayoutData)?.currentUser ?? null);

	// --- Workspace + home VMs ---
	const accountRoot = $derived(accountPath);
	const accountSettingsWorkspaceHref = $derived(url(`${accountRoot}/settings?section=workspace`));
	const accountSettingsDeveloperOAuthHref = $derived(
		url(`${accountRoot}/settings?${buildAccountSettingsSearchParams('developers', { developerTab: 'apps' })}`)
	);
	const accountSettingsDeveloperApiKeyHref = $derived(
		url(`${accountRoot}/settings?${buildAccountSettingsSearchParams('developers')}`)
	);
	const accountSettingsTeamHref = $derived(url(`${accountRoot}/settings?section=workspace`));
	const accountSettingsTimezoneHref = $derived(
		url(`${accountRoot}/settings?${buildAccountSettingsSearchParams('timezone')}`)
	);
	const accountBillingHref = $derived(url(`${accountRoot}/billing`));
	const schedulerUpgradeHref = $derived(url(route(schedulerBillingSubscribePathSegment())));
	const accountLaunchBillingHref = $derived(
		url(route(accountBillingTabPathSegment(ACCOUNT_BILLING_TAB_LAUNCH)))
	);
	const accountSchedulerBillingHref = $derived(
		url(route(accountBillingTabPathSegment(ACCOUNT_BILLING_TAB_SOCIAL)))
	);
	const workspaceId = $derived(workspaceSettingsPresenter.currentWorkspaceId);
	const launchWorkspaceSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const launchWorkspaceEntries = $derived(launchShowcaseOwnerPresenter.entries);
	const launchWorkspaceEntriesLoading = $derived(launchShowcaseOwnerPresenter.loading);
	const autoSubmitLocked = $derived(
		isSubscriptionSchedulerLocked(protectedAppBillingPresenter.subscriptionSchedulerLocked)
	);

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || !browser) return;
		scheduleDeferredWork(() => {
			void postKanbanBoard.load(orgId);
		}, 'soon');
	});

	$effect(() => {
		if (!browser) return;
		scheduleDeferredWork(() => {
			void ownedAccountBillingPresenter.load();
		});
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || !browser) return;
		scheduleDeferredWork(() => {
			void launchShowcaseOwnerPresenter.loadWorkspaceSettings(orgId);
			void launchShowcaseOwnerPresenter.loadEntries(orgId);
		}, 'soon');
	});

	const listStatus = $derived(protectedHomePagePresenter.listStatus);
	const channelGroupSectionsVm = $derived(protectedHomePagePresenter.channelGroupSectionsVm);
	const channelGroupsVm = $derived(protectedHomePagePresenter.channelGroupsVm);
	const channelRowsUngroupedVm = $derived(
		protectedHomePagePresenter.channelRowsUngroupedVm
	);
	const connectedChannelsVm = $derived(protectedHomePagePresenter.connectedChannelsVm);

	const productsLoadingVm = $derived(autoLaunchProductsPresenter.loading);
	const productLaunchCardRowsVm = $derived(autoLaunchProductsPresenter.profileLaunchCardRowsVm);
	const publishedDirectoryDestinationsVm = $derived(autoLaunchProductsPresenter.publishedDestinationsVm);
	const productsEditingProfileVm = $derived(autoLaunchProductsPresenter.editingProfileVm);

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || listStatus !== 'ready') return;
		postKanbanBoard.setChannels(orgId, connectedChannelsVm);
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || !browser) return;
		scheduleDeferredWork(() => {
			void createSocialPostModalPresenter.loadWorkspaceTagsIfNeeded(orgId);
		});
	});

	const postKanbanColumnsVm = $derived(postKanbanBoard.columnsVm);
	const postKanbanColumnCountsVm = $derived(postKanbanBoard.columnCountsVm);
	const postKanbanColumnOptions = $derived(postKanbanBoard.columnOptions);
	const postKanbanSourceFilterOptions = $derived(postKanbanBoard.sourceFilterOptions);
	const postKanbanReviewFilterOptions = $derived(postKanbanBoard.reviewFilterOptions);
	const postKanbanUpcomingTimeFilterOptions = $derived(postKanbanBoard.upcomingTimeFilterOptions);
	const postKanbanPastTimeFilterOptions = $derived(postKanbanBoard.pastTimeFilterOptions);
	const postKanbanSourceFilter = $derived(postKanbanBoard.sourceFilter);
	const postKanbanReviewFilter = $derived(postKanbanBoard.reviewFilter);
	const postKanbanUpcomingTimeFilter = $derived(postKanbanBoard.upcomingTimeFilter);
	const postKanbanPastTimeFilter = $derived(postKanbanBoard.pastTimeFilter);
	const postKanbanAllGroups = $derived(postKanbanBoard.allGroups);
	const postKanbanSelectedGroupIds = $derived(postKanbanBoard.selectedGroupIds);
	const postKanbanAllSocialPlatforms = $derived(postKanbanBoard.allSocialPlatforms);
	const postKanbanSelectedSocialPlatformIdentifiers = $derived(
		postKanbanBoard.selectedSocialPlatformIdentifiers
	);
	const postKanbanAllTags = $derived(postKanbanBoard.allTags);
	const postKanbanSelectedTagNames = $derived(postKanbanBoard.selectedTagNames);
	const workspaceTagsVm = $derived(createSocialPostModalPresenter.tagsVm);
	const postKanbanPostsForTagFilter = $derived(postKanbanBoard.postsForChannelLookup);
	$effect(() => {
		postKanbanBoard.populateAllTagSelectionWhenEmpty(workspaceTagsVm, postKanbanPostsForTagFilter);
	});
	$effect(() => {
		postKanbanBoard.syncWorkspaceTags(workspaceTagsVm);
	});
	const postKanbanStatus = $derived(postKanbanBoard.status);
	const postKanbanError = $derived(postKanbanBoard.error);
	const postKanbanMovingPostGroup = $derived(postKanbanBoard.movingPostGroup);
	const connectedChannelCountVm = $derived(connectedChannelsVm.length);
	const activeChannelCountVm = $derived(countActiveChannels(connectedChannelsVm));
	const myWorkspacesCardsVm = $derived(pagePresenter.myWorkspacesCardsVm);
	const myWorkspacesStatus = $derived(pagePresenter.myWorkspacesStatus);
	const workspacesVm = $derived(workspaceSettingsPresenter.workspacesVm);
	const myWorkspacesOwnedCount = $derived(
		workspacesVm.filter((w) => w.workspaceRole === 'owner').length
	);
	const myWorkspacesTotalCount = $derived(workspacesVm.length);
	const currentWorkspaceCardVm = $derived(myWorkspacesCardsVm.find((c) => c.isCurrent) ?? null);
	const currentWorkspaceMemberCountVm = $derived(currentWorkspaceCardVm?.memberCount ?? 0);
	const subscriptionTierVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.subscription?.tier ??
			protectedAppBillingPresenter.pricingVm?.currentVm?.tier ??
			null
	);
	const ownedAccountTierVm = $derived(
		ownedAccountBillingPresenter.loaded
			? (ownedAccountBillingPresenter.tier ?? 'FREE')
			: null
	);
	const allowedWorkspaceCountVm = $derived(
		ownedAccountBillingPresenter.loaded
			? ownedAccountBillingPresenter.workspaceCap
			: (protectedAppBillingPresenter.pricingVm?.currentVm?.limits?.workspaces ?? null)
	);
	const allowedMemberCountPerWorkspaceVm = $derived.by(() => {
		const cap = ownedAccountBillingPresenter.loaded
			? ownedAccountBillingPresenter.teamMembersPerWorkspace
			: (protectedAppBillingPresenter.pricingVm?.currentVm?.limits?.teamMembersPerWorkspace ??
				null);
		if (cap == null || cap < 1 || isUnlimitedTeamMembersPerWorkspace(cap)) return null;
		return cap;
	});
	const allowedChannelCountVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.limits?.channelPerWorkspace ?? null
	);
	const postsUsedThisMonthVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.posts?.used ?? 0
	);
	const allowedPostsPerMonthVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.posts?.limit ?? null
	);
	const storageUsedBytesVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.drive?.used ?? 0
	);
	const storageTotalBytesVm = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.drive?.total ?? 0
	);
	const isSoloPlanVm = $derived(
		(ownedAccountTierVm ?? subscriptionTierVm) === 'SOLO'
	);
	const currentPlanLabel = $derived(
		tierDisplayName(ownedAccountTierVm ?? subscriptionTierVm ?? 'FREE')
	);
	const creatingWorkspace = $derived(
		workspaceSettingsPresenter.status === WorkspaceSettingsStatus.CREATING
	);
	const currentWorkspaceSocialChannelCount = $derived.by(() => {
		if (myWorkspacesStatus === 'ready') {
			const current = myWorkspacesCardsVm.find((c) => c.isCurrent);
			if (current) return current.socialChannelCount;
		}
		return connectedChannelsVm.filter((c) => (c.type ?? '').toLowerCase() === 'social').length;
	});
	const showPostKanbanBoard = $derived(
		Boolean(workspaceId) && currentWorkspaceSocialChannelCount > 0
	);
	const notificationsDockPreview = $derived(protectedLayoutPagePresenter.getNotificationsDockPreview());
	const feedUnreadCount = $derived(protectedLayoutPagePresenter.editorDockNotificationUnreadCount);

	let homeDashboardTab = $state<AccountHomeDashboardTab>('channels');
	let homeDashboardTabWorkspaceId = $state<string | null>(null);

	$effect(() => {
		if (!browser) return;
		const tabParam = page.url.searchParams.get('tab');
		if (!isLegacyAutoSubmitTabQuery(tabParam)) return;
		const next = new URL(page.url);
		next.searchParams.set('tab', ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT);
		const query = next.searchParams.toString();
		void goto(`${next.pathname}${query ? `?${query}` : ''}`, {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	});

	$effect(() => {
		const tabParam = page.url.searchParams.get('tab');
		const parsed = parseAccountHomeDashboardTab(tabParam);
		if (parsed) {
			homeDashboardTab = parsed;
		}
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || orgId === homeDashboardTabWorkspaceId) return;
		homeDashboardTabWorkspaceId = orgId;
		const tabParam = page.url.searchParams.get('tab');
		const parsedTab = parseAccountHomeDashboardTab(tabParam);
		if (parsedTab) {
			homeDashboardTab = parsedTab;
			return;
		}
		if (page.url.searchParams.get('edit')) {
			homeDashboardTab = ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT;
			return;
		}
		homeDashboardTab = showPostKanbanBoard ? 'posts' : 'channels';
	});

	let channelActionsOpen = $state(false);
	let channelActionsFor = $state<CreateSocialPostChannelViewModel | null>(null);

	// --- Modal open state ---
	let moveGroupOpen = $state(false);
	let moveGroupFor = $state<CreateSocialPostChannelViewModel | null>(null);

	let timeTableOpen = $state(false);
	let timeTableForVm = $state<CreateSocialPostChannelViewModel | null>(null);

	let createSocialPostOpen = $state(false);

	let kanbanActionsOpen = $state(false);
	let kanbanActionsPostGroup = $state<string | null>(null);
	let kanbanActionsFocusPostId = $state<string | null>(null);
	let kanbanActionsBusy = $state(false);
	let kanbanDeleteConfirmOpen = $state(false);

	let setPickOpen = $state(false);
	let setPickRowsVm = $state<SetRowViewModel[]>([]);
	let setPickFinish: ((v: SetSnapshotViewModel | null | undefined) => void) | null = null;

	async function chooseSetSnapshotForWorkspace(): Promise<SetSnapshotViewModel | null | undefined> {
		const oid = workspaceId;
		if (!oid) return undefined;
		const rows = await getSetPresenter.loadSetsListVm(oid);
		if (!rows.length) return null;
		return new Promise((resolve) => {
			setPickRowsVm = rows;
			setPickFinish = resolve;
			setPickOpen = true;
		});
	}

	function finishSetPick(value: SetSnapshotViewModel | null | undefined) {
		setPickOpen = false;
		setPickFinish?.(value);
		setPickFinish = null;
	}

	function handleSetPickRow(row: SetRowViewModel) {
		const snap = getSetPresenter.parseSnapshotFromContentStateless(row.content);
		if (!snap) {
			toast.error('This set could not be loaded.');
			return;
		}
		finishSetPick(snap);
	}

	// --- Composer & navigation ---
	async function openCreatePost(preselectIntegrationId: string | null) {
		postsLimitCtx.tryCreatePost(async () => {
			const oid = workspaceId;
			if (!oid) {
				toast.error('Create or select a workspace first.');
				return;
			}
			const picked = await chooseSetSnapshotForWorkspace();
			if (picked === undefined) return;
			createSocialPostModalPresenter.prepareOpen({
				preselectIntegrationId,
				preselectGroupId: null,
				setSnapshot: picked ?? null
			});
			createSocialPostOpen = true;
		});
	}

	function startCreatePostFromGettingStarted(): void {
		void openCreatePost(null);
	}

	async function openCreatePostForGroup(groupId: string) {
		postsLimitCtx.tryCreatePost(async () => {
			const oid = workspaceId;
			if (!oid) {
				toast.error('Create or select a workspace first.');
				return;
			}
			const picked = await chooseSetSnapshotForWorkspace();
			if (picked === undefined) return;
			createSocialPostModalPresenter.prepareOpen({
				preselectIntegrationId: null,
				preselectGroupId: groupId,
				autoCustomizeFirstSelected: true,
				setSnapshot: picked ?? null
			});
			createSocialPostOpen = true;
		});
	}

	function openKanbanPostActions(payload: { postGroup: string; postId: string }) {
		kanbanActionsPostGroup = payload.postGroup;
		kanbanActionsFocusPostId = payload.postId;
		kanbanActionsOpen = true;
	}

	function closeKanbanPostActions() {
		kanbanActionsOpen = false;
		kanbanActionsPostGroup = null;
		kanbanActionsFocusPostId = null;
		kanbanActionsBusy = false;
		kanbanDeleteConfirmOpen = false;
	}

	async function handleKanbanMoveCardToColumn(
		payload: Parameters<typeof postKanbanBoard.moveCardToColumn>[0],
		column: Parameters<typeof postKanbanBoard.moveCardToColumn>[1]
	) {
		const usageDelta = postKanbanBoard.postsUsageDeltaForMove(payload, column);
		if (usageDelta) {
			postsLimitCtx.adjustPostsUsedThisMonth(usageDelta);
		}
		const result = await postKanbanBoard.moveCardToColumn(payload, column);
		if (!result.ok && usageDelta) {
			postsLimitCtx.adjustPostsUsedThisMonth(-usageDelta);
		}
		return result;
	}

	function handleComposerScheduled() {
		void postKanbanBoard.refresh();
		const delta = createSocialPostModalPresenter.consumeLastPostsUsageRowDelta();
		if (delta) {
			postsLimitCtx.adjustPostsUsedThisMonth(delta);
		}
	}

	function handleComposerDraftSaved() {
		void postKanbanBoard.refresh();
		const delta = createSocialPostModalPresenter.consumeLastPostsUsageRowDelta();
		if (delta) {
			postsLimitCtx.adjustPostsUsedThisMonth(delta);
		}
	}

	function openEditKanbanPostGroup(postGroup: string) {
		if (!workspaceId) {
			toast.error('Create or select a workspace first.');
			return;
		}
		createSocialPostModalPresenter.prepareEdit(postGroup);
		createSocialPostOpen = true;
	}

	function duplicateKanbanPostGroup(postGroup: string) {
		if (!workspaceId) {
			toast.error('Create or select a workspace first.');
			return;
		}
		createSocialPostModalPresenter.prepareDuplicate(postGroup);
		createSocialPostOpen = true;
	}

	async function copyKanbanPostGroupText() {
		const pg = kanbanActionsPostGroup;
		if (!pg) return;
		kanbanActionsBusy = true;
		try {
			const resultVm = await postKanbanBoard.loadPostGroupJson(pg);
			if (!resultVm.ok) {
				toast.warning('Failed to copy post data.');
				return;
			}
			await navigator.clipboard.writeText(resultVm.json);
			toast.success('Post JSON copied to clipboard.');
		} catch {
			toast.warning('Failed to copy post data.');
		} finally {
			kanbanActionsBusy = false;
		}
	}

	function requestDeleteKanbanPostGroup() {
		if (!kanbanActionsPostGroup) return;
		kanbanDeleteConfirmOpen = true;
	}

	async function confirmDeleteKanbanPostGroup() {
		const pg = kanbanActionsPostGroup;
		if (!pg) return;
		kanbanDeleteConfirmOpen = false;
		kanbanActionsBusy = true;
		try {
			const resultVm = await postKanbanBoard.deletePostGroup(pg);
			if (resultVm.ok) {
				toast.success('Post deleted.');
				protectedCalendarPagePresenter.bumpCalendarRefresh();
				closeKanbanPostActions();
				return;
			}
			toast.error(resultVm.error);
		} finally {
			kanbanActionsBusy = false;
		}
	}

	async function previewKanbanPostGroup() {
		const id = kanbanActionsFocusPostId?.trim();
		if (!id) {
			toast.error('Could not preview this post.');
			return;
		}
		window.open(`/p/${id}?share=true`, '_blank');
	}

	function goToCalendar(groupId: string | null) {
		postsLimitCtx.tryOpenCalendar(() => {
			if (!workspaceId) {
				toast.error('Create or select a workspace first.');
				return;
			}
			const qs = groupId ? `?groupId=${encodeURIComponent(groupId)}` : '';
			void goto(`${accountRoot}/calendar${qs}`);
		});
	}

	function openMoveGroupModal(integration: CreateSocialPostChannelViewModel) {
		moveGroupFor = integration;
		moveGroupOpen = true;
	}

	function openTimeTableModal(integration: CreateSocialPostChannelViewModel) {
		timeTableForVm = integration;
		timeTableOpen = true;
	}

	// --- Effects: modal cleanup ---
	$effect(() => {
		if (!moveGroupOpen) {
			moveGroupFor = null;
		}
	});

	$effect(() => {
		if (!timeTableOpen) {
			timeTableForVm = null;
		}
	});

	$effect(() => {
		if (!channelActionsOpen) {
			channelActionsFor = null;
		}
	});

	/**
	 * Onboarding: dismissible home notices (no channels, solo upgrade, invite team) plus
	 * `OnBoardingModal` auto-open on first empty workspace when `onboarding:completed` is unset.
	 *
	 * Preview modal: delete `onboarding:completed` in DevTools, reload with zero channels.
	 * Preview notices: delete `home:notice:*` keys for the workspace id in localStorage.
	 */
	let onboardingDialogOpen = $state(false);
	let prevOnboardingWelcome = $state(false);
	let hasAutoOpenedOnboarding = $state(false);
	let noChannelsNoticeDismissed = $state(false);
	let inviteTeamNoticeDismissed = $state(false);
	let soloUpgradeNoticeDismissed = $state(false);

	let gettingStartedDismissed = $state(false);
	let gettingStartedModalOpen = $state(false);
	let tiktokWarmupDone = $state(false);
	let browserExtensionInstallDone = $state(false);

	const HOME_NOTICE_KIND_NO_CHANNELS = 'no-channels';
	const HOME_NOTICE_KIND_INVITE_TEAM = 'invite-team';
	const HOME_NOTICE_KIND_SOLO_UPGRADE = 'solo-upgrade';

	function persistHomeNoticeDismissedLocal(kind: string, orgId: string): void {
		if (!browser) return;
		persistHomeNoticeDismissed(kind, orgId);
	}

	function openOnboardingFlow(): void {
		onboardingDialogOpen = true;
	}

	function dismissNoChannelsNotice(): void {
		noChannelsNoticeDismissed = true;
		if (workspaceId) persistHomeNoticeDismissedLocal(HOME_NOTICE_KIND_NO_CHANNELS, workspaceId);
	}

	function dismissInviteTeamNotice(): void {
		inviteTeamNoticeDismissed = true;
		if (workspaceId) persistHomeNoticeDismissedLocal(HOME_NOTICE_KIND_INVITE_TEAM, workspaceId);
	}

	function dismissSoloUpgradeNotice(): void {
		soloUpgradeNoticeDismissed = true;
		if (workspaceId) persistHomeNoticeDismissedLocal(HOME_NOTICE_KIND_SOLO_UPGRADE, workspaceId);
	}

	function dismissGettingStartedSection(): void {
		gettingStartedModalOpen = false;
		gettingStartedDismissed = true;
		if (workspaceId) persistHomeNoticeDismissedLocal(GETTING_STARTED_NOTICE_KIND, workspaceId);
		productTourResetPresenter.bumpRevision();
	}

	function openGettingStartedModal(): void {
		gettingStartedModalOpen = true;
	}

	function markTiktokWarmupDone(): void {
		tiktokWarmupDone = true;
		if (workspaceId) {
			persistHomeNoticeDismissedLocal(GETTING_STARTED_TIKTOK_WARMUP_KIND, workspaceId);
		}
	}

	function markBrowserExtensionInstallDone(): void {
		browserExtensionInstallDone = true;
		if (workspaceId) {
			persistHomeNoticeDismissedLocal(GETTING_STARTED_BROWSER_EXTENSION_KIND, workspaceId);
		}
	}

	$effect(() => {
		const orgId = workspaceId;
		void productTourResetPresenter.revision;
		noChannelsNoticeDismissed = readHomeNoticeDismissed(HOME_NOTICE_KIND_NO_CHANNELS, orgId);
		inviteTeamNoticeDismissed = readHomeNoticeDismissed(HOME_NOTICE_KIND_INVITE_TEAM, orgId);
		soloUpgradeNoticeDismissed = readHomeNoticeDismissed(HOME_NOTICE_KIND_SOLO_UPGRADE, orgId);
		gettingStartedDismissed = readHomeNoticeDismissed(GETTING_STARTED_NOTICE_KIND, orgId);
		tiktokWarmupDone = readHomeNoticeDismissed(GETTING_STARTED_TIKTOK_WARMUP_KIND, orgId);
		browserExtensionInstallDone = readHomeNoticeDismissed(
			GETTING_STARTED_BROWSER_EXTENSION_KIND,
			orgId
		);
	});

	$effect(() => {
		firstRunExperiencePresenter.setOnboardingModalOpen(onboardingDialogOpen);
	});

	$effect(() => {
		if (!browser) return;
		if (firstRunExperiencePresenter.blocksOnboarding) return;
		if (!productTourResetPresenter.shouldOpenWizard) return;
		const homePath = accountPath;
		const currentPath = route(page.url.pathname);
		if (currentPath !== homePath && currentPath !== `${homePath}/`) return;
		onboardingDialogOpen = true;
		productTourResetPresenter.clearOpenWizardRequest();
	});

	/** At most one home notice; no connected channels wins over upgrade and invite. */
	const activeHomeNotice = $derived.by((): 'no-channels' | 'solo-upgrade' | 'invite-team' | null => {
		if (!workspaceId) return null;
		if (
			listStatus === 'ready' &&
			connectedChannelCountVm === 0 &&
			!noChannelsNoticeDismissed
		) {
			return 'no-channels';
		}
		if (
			isSoloPlanVm &&
			myWorkspacesStatus === 'ready' &&
			currentWorkspaceCardVm != null &&
			(myWorkspacesTotalCount <= 1 || currentWorkspaceMemberCountVm <= 1) &&
			!soloUpgradeNoticeDismissed
		) {
			return 'solo-upgrade';
		}
		if (
			myWorkspacesStatus === 'ready' &&
			currentWorkspaceCardVm != null &&
			currentWorkspaceMemberCountVm === 1 &&
			!inviteTeamNoticeDismissed
		) {
			return 'invite-team';
		}
		return null;
	});

	const showGettingStartedSection = $derived(
		Boolean(workspaceId) && listStatus === 'ready' && !gettingStartedDismissed
	);

	const homeHeaderDescription = $derived.by((): string | null => {
		if (listStatus === 'ready' && connectedChannelCountVm === 0) {
			const name = currentUser?.fullName ? `, ${currentUser.fullName}` : '';
			return `Welcome${name}! You are on the ${currentPlanLabel} plan.`;
		}
		if (currentUser?.fullName && currentUser?.email?.trim()) {
			return `Hi! ${currentUser.fullName} (${currentUser.email.trim()})`;
		}
		if (currentUser?.fullName) return `Hi! ${currentUser.fullName}`;
		if (currentUser?.email?.trim()) return `Signed in as ${currentUser.email.trim()}`;
		return null;
	});

	const hasChannelForGettingStarted = $derived(connectedChannelCountVm > 0);
	const hasScheduledPostForGettingStarted = $derived(
		postKanbanStatus === 'ready' &&
			(postKanbanColumnCountsVm.scheduled.total + postKanbanColumnCountsVm.published.total) > 0
	);
	const hasTimezoneForGettingStarted = $derived.by(() => {
		if (!browser) return false;
		void page.url.href;
		return hasUserSetPostingScheduleTimezone();
	});

	function openTimezoneSettingsFromGettingStarted(): void {
		void goto(accountSettingsTimezoneHref);
	}

	const gettingStartedChecklist = $derived([
		{
			id: 'tiktok-warmup',
			label: 'Warm up TikTok account (optional)',
			done: tiktokWarmupDone,
			href: tiktokWarmUpGuideHref,
			actionLabel: 'Mark done',
			onAction: markTiktokWarmupDone
		},
		{ id: 'account', label: 'Create an account', done: true },
		{
			id: 'channel',
			label: 'Add channel',
			done: hasChannelForGettingStarted,
			actionLabel: 'Add channel',
			onAction: openOnboardingFlow
		},
		{
			id: 'browser-extension',
			label: 'Install browser extension (optional)',
			done: browserExtensionInstallDone,
			href: browserExtensionChromeStoreHref,
			actionLabel: 'Mark done',
			onAction: markBrowserExtensionInstallDone
		},
		{
			id: 'timezone',
			label: 'Set timezone',
			done: hasTimezoneForGettingStarted,
			actionLabel: hasTimezoneForGettingStarted ? 'Settings' : 'Set timezone',
			showActionWhenDone: true,
			onAction: openTimezoneSettingsFromGettingStarted
		},
		{
			id: 'post',
			label: 'Schedule first post',
			done: hasScheduledPostForGettingStarted,
			actionLabel: 'Create post',
			onAction: startCreatePostFromGettingStarted,
			disabled: !hasChannelForGettingStarted
		}
	]);

	const gettingStartedAutomationLinks = $derived([
		{
			label: 'Open onboarding wizard',
			description: 'Connect channels, agents, and the CLI step by step.',
			iconName: icons.Settings.name,
			onClick: openOnboardingFlow
		},
		{
			label: 'MCP setup guides',
			description: 'Connect Cursor, Claude Code, Codex, and other MCP clients.',
			iconName: icons.BookOpen.name,
			href: mcpSetupGuidesHref,
			external: true
		},
		{
			label: 'CLI documentation',
			description: 'Install OpenClaw, Grok Bot, and more with the OpenQuok CLI.',
			iconName: icons.BookOpen.name,
			href: cliDocsHref,
			external: true
		},
	]);


	// --- Onboarding visibility (welcome flag + first-empty-workspace auto-open) ---
	$effect(() => {
		const w = protectedHomePagePresenter.showOnboardingWelcome;
		if (firstRunExperiencePresenter.blocksOnboarding) {
			prevOnboardingWelcome = w;
			return;
		}
		if (w && !prevOnboardingWelcome) {
			onboardingDialogOpen = true;
		}
		if (prevOnboardingWelcome && !w) {
			onboardingDialogOpen = false;
		}
		prevOnboardingWelcome = w;
	});

	$effect(() => {
		if (!onboardingDialogOpen && protectedHomePagePresenter.showOnboardingWelcome) {
			protectedHomePagePresenter.dismissOnboardingWelcome();
		}
	});

	$effect(() => {
		void firstRunExperiencePresenter.blocksOnboarding;
		if (firstRunExperiencePresenter.blocksOnboarding) return;
		if (protectedHomePagePresenter.showOnboardingWelcome && !onboardingDialogOpen) {
			onboardingDialogOpen = true;
		}
	});

	$effect(() => {
		void firstRunExperiencePresenter.blocksOnboarding;
		if (hasAutoOpenedOnboarding) return;
		if (firstRunExperiencePresenter.blocksOnboarding) return;
		if (!workspaceId) return;
		if (!currentUser) return;
		if (protectedHomePagePresenter.listStatus !== 'ready') return;
		const hasAnyChannels = connectedChannelCountVm > 0;
		if (hasAnyChannels) return;
		if (isOnboardingCompleted()) return;
		onboardingDialogOpen = true;
		hasAutoOpenedOnboarding = true;
	});

	// --- Channel mutations & post-connect query (Pattern B toasts in handlers / effect) ---
	function startAddAnotherChannel(identifier: string): void {
		const orgId = workspaceSettingsPresenter.currentWorkspaceId;
		if (!orgId) {
			toast.error('Create or select a workspace before connecting a channel.');
			return;
		}
		const connectPath = integrationOAuthCallbackPath(identifier);
		const qs = new URLSearchParams({ organizationId: orgId, returnTo: accountRoot });
		void goto(absoluteUrl(`${connectPath}?${qs}`));
	}

	async function handleRemoveChannel(id: string): Promise<boolean> {
		const resultVm = await protectedHomePagePresenter.removeChannel(id);
		if (resultVm.ok) {
			// Defer until after the delete dialog unmounts so hover/pointer state does not trap the toast.
			setTimeout(() => toast.success('Channel removed.'), 0);
			return true;
		}
		// Same deferral as success: the confirm dialog closes after this handler returns.
		setTimeout(() => toast.error(resultVm.error), 0);
		return false;
	}

	async function handleSetChannelDisabled(id: string, disabled: boolean): Promise<boolean> {
		const resultVm = await protectedHomePagePresenter.setChannelDisabled(id, disabled);
		if (resultVm.ok) {
			toast.success(disabled ? 'Channel disabled.' : 'Channel enabled.');
			return true;
		}
		openChannelLimitDialogForMutation(resultVm.limitKind, channelCapCtx);
		toast.error(resultVm.error);
		return false;
	}

	$effect(() => {
		const u = page.url;
		const added = u.searchParams.get('added');
		const msg = u.searchParams.get('msg');
		const onboarding = u.searchParams.get('onboarding');
		if (!added && !msg && onboarding !== 'true') return;
		void protectedHomePagePresenter.handlePostConnectQuery(u, goto).then((r) => {
			if (r.handled) {
				if (added) {
					fireProductEvent('channel_added', undefined, currentUser);
				}
				if (r.successToastMessage) {
					toast.success(r.successToastMessage);
				}
			}
		});
	});

	/**
	 * Workspace is loaded by account `+layout` (`afterNavigate` → dock refresh → `workspaceSettingsPresenter.load()`).
	 * Only react to `workspaceId` here — do not call `load()` then branch again, or list/customers fire twice per navigation.
	 */
	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || !browser) return;
		scheduleDeferredWork(() => {
			void protectedHomePagePresenter.loadHomeLists();
		}, 'soon');
	});

	$effect(() => {
		const orgId = workspaceId;
		if (!orgId || !browser) return;
		scheduleDeferredWork(() => {
			void autoLaunchProductsPresenter.loadProductsTab();
		}, 'soon');
	});

	$effect(() => {
		if (!browser) return;
		const editId = page.url.searchParams.get('edit');
		if (!editId) return;

		homeDashboardTab = ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT;

		void autoLaunchProductsPresenter.profilesVm;
		if (!autoLaunchProductsPresenter.profilesVm.some((profile) => profile.id === editId)) {
			return;
		}

		const composerTabParam = page.url.searchParams.get('profileComposerTab');
		const composerTab =
			composerTabParam === 'discovery' || composerTabParam === 'general'
				? composerTabParam
				: undefined;
		autoLaunchProductsPresenter.openEditComposer(editId, composerTab);

		const next = new URL(page.url);
		next.searchParams.delete('edit');
		next.searchParams.delete('profileComposerTab');
		if (!next.searchParams.get('tab')) {
			next.searchParams.set('tab', ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT);
		}
		const query = next.searchParams.toString();
		void goto(`${next.pathname}${query ? `?${query}` : ''}`, {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	});

	$effect(() => {
		const workspaceIdsKey = workspacesVm.map((w) => w.id).join(',');
		if (!workspaceIdsKey || !browser) return;
		scheduleDeferredWork(() => {
			void pagePresenter.loadMyWorkspacesOverview(currentUser);
		}, 'soon');
	});

	$effect(() => {
		if (!currentUser || !browser) return;
		scheduleDeferredWork(() => {
			void workspaceSettingsPresenter.loadPendingInvites();
		});
	});

	$effect(() => {
		const activeId = workspaceId;
		const cards = pagePresenter.myWorkspacesCardsVm;
		if (!cards.length || !activeId) return;
		let changed = false;
		const next = cards.map((card) => {
			const isCurrent = card.id === activeId;
			if (card.isCurrent === isCurrent) return card;
			changed = true;
			return { ...card, isCurrent };
		});
		if (changed) pagePresenter.myWorkspacesCardsVm = next;
	});

	async function handleProductsSaveProfile(
		values: AutoLaunchProfileSavePayload,
		uploadMediaForProfile: (profileId: string) => Promise<AutoLaunchProfileMediaPatch | undefined>
	): Promise<void> {
		const resultVm = await autoLaunchProductsPresenter.saveProfile(values, uploadMediaForProfile);
		if (!resultVm.ok) {
			toast.error(resultVm.error);
			return;
		}
		toast.success(
			resultVm.successToast ??
				(resultVm.created ? 'Business profile created.' : 'Business profile updated.')
		);
		if (resultVm.shouldRefreshChannelGroups) {
			void pagePresenter.loadChannelGroups();
		}
	}

	async function deleteBusinessProfileForModal(
		data: DeleteBusinessProfileModalData
	): Promise<DeleteBusinessProfileModalResult> {
		const resultVm = await autoLaunchProductsPresenter.deleteProfile(data.profileId);
		if (!resultVm.ok) {
			return { success: false, message: resultVm.error };
		}
		return {
			success: true,
			message: data.isVariant ? 'Directory variant removed.' : 'Business profile removed.'
		};
	}

	function handleSwitchWorkspace(nextWorkspaceId: string) {
		workspaceSettingsPresenter.switchWorkspace(nextWorkspaceId);
	}

	function handleOpenWorkspaceSettings(_targetWorkspaceId: string) {
		void goto(accountSettingsWorkspaceHref);
	}

	function handleOpenDeveloperOAuth(_targetWorkspaceId: string) {
		void goto(accountSettingsDeveloperOAuthHref);
	}

	function handleOpenDeveloperApiKey(_targetWorkspaceId: string) {
		void goto(accountSettingsDeveloperApiKeyHref);
	}

	async function handleAcceptPendingInvite(inviteId: string) {
		const result = await workspaceSettingsPresenter.acceptPendingInvite(inviteId);
		if (result.success) {
			void pagePresenter.loadMyWorkspacesOverview(currentUser);
		}
		return result;
	}

	async function handleCreateWorkspace(name: string) {
		const result = await protectedSettingsPagePresenter.createWorkspace(name);
		if (result.success) {
			void pagePresenter.loadMyWorkspacesOverview(currentUser);
		}
		return result;
	}

	$effect(() => {
		if (listStatus !== 'ready' || !workspaceId || !browser) return;
		scheduleDeferredWork(() => {
			void pagePresenter.loadMyWorkspacesOverview(currentUser);
		}, 'soon');
	});
</script>

<AccountAreaPageHeaderSync
	title="My Dashboard"
	currentPageLabel="My Dashboard"
	linkHome={false}
	headingId="account-home-heading"
	description={homeHeaderDescription}
/>

<div class="space-y-6 p-4 md:p-6">
	{#if activeHomeNotice}
		<div>
			{#if activeHomeNotice === 'no-channels'}
				<HomeAccountNoticeBanner
					iconName={icons.Info.name}
					tone="neutral"
					onDismiss={dismissNoChannelsNotice}
				>
					<p class="text-base-content/90">
						This workspace has no connected channels yet. Check
						<button
							type="button"
							class="link link-primary font-medium"
							onclick={openOnboardingFlow}
						>
							onboard flow
						</button>
						to get started, or grab an
						<a class="link link-primary font-medium" href={accountSettingsDeveloperApiKeyHref}>
							Auth key
						</a>
						to start automation using agents.
					</p>
					{#snippet actions()}
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="gap-1.5"
							onclick={openOnboardingFlow}
						>
							<AbstractIcon name={icons.Settings.name} class="size-4" width="16" height="16" />
							Go to onboarding
						</Button>
					{/snippet}
				</HomeAccountNoticeBanner>
			{:else if activeHomeNotice === 'solo-upgrade'}
				<HomeAccountNoticeBanner
					iconName={icons.Sparkles.name}
					tone="upgrade"
					onDismiss={dismissSoloUpgradeNotice}
				>
					<p class="text-base-content/90">
						Your Solo plan includes one workspace and one team member. Upgrade to add more workspaces,
						invite collaborators, and unlock unlimited posts per month limit.
					</p>
					{#snippet actions()}
						<Button
							type="button"
							variant="secondary"
							size="sm"
							class="gap-1.5"
							onclick={() => void goto(accountBillingHref)}
						>
							<AbstractIcon name={icons.ArrowUp.name} class="size-4" width="16" height="16" />
							Upgrade plan
						</Button>
					{/snippet}
				</HomeAccountNoticeBanner>
			{:else if activeHomeNotice === 'invite-team'}
				<HomeAccountNoticeBanner
					iconName={icons.Users.name}
					tone="neutral"
					onDismiss={dismissInviteTeamNotice}
				>
					<p class="text-base-content/90">
						Get more out of your workspace by inviting your team.
					</p>
					{#snippet actions()}
						<Button
							type="button"
							variant="outline"
							size="sm"
							class="gap-1.5"
							onclick={() => void goto(accountSettingsTeamHref)}
						>
							<AbstractIcon name={icons.Plus.name} class="size-4" width="16" height="16" />
							Invite team members
						</Button>
					{/snippet}
				</HomeAccountNoticeBanner>
			{/if}
		</div>
	{/if}

	<AccountPlanOverviewSection
		planLabel={currentPlanLabel}
		billingHref={accountBillingHref}
		ownedWorkspaceCount={myWorkspacesOwnedCount}
		allowedWorkspaceCount={allowedWorkspaceCountVm}
		teamMemberCount={currentWorkspaceMemberCountVm}
		allowedTeamMemberCount={allowedMemberCountPerWorkspaceVm}
		storageUsedBytes={storageUsedBytesVm}
		storageTotalBytes={storageTotalBytesVm}
	/>

	<div
		class="min-w-0 lg:grid lg:grid-cols-[minmax(240px,300px)_1fr] lg:items-start lg:gap-6"
	>
		<aside class="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
			{#if showGettingStartedSection}
				<AccountGettingStartedSidebarCard
					checklistItems={gettingStartedChecklist}
					onOpenChecklist={openGettingStartedModal}
				/>
			{/if}
			<MyWorkspacesSection
				layout="stack"
				compactSection
				cardsVm={myWorkspacesCardsVm}
				status={myWorkspacesStatus}
				ownedWorkspaceCount={myWorkspacesOwnedCount}
				allowedWorkspaceCount={allowedWorkspaceCountVm}
				allowedMemberCountPerWorkspace={allowedMemberCountPerWorkspaceVm}
				billingHref={accountBillingHref}
				creatingWorkspace={creatingWorkspace}
				pendingInvitesVm={workspaceSettingsPresenter.pendingInvitesVm}
				loadingPendingInvites={workspaceSettingsPresenter.loadingPendingInvites}
				acceptingInviteId={workspaceSettingsPresenter.acceptingInviteId}
				onAcceptPendingInvite={handleAcceptPendingInvite}
				onSwitchWorkspace={handleSwitchWorkspace}
				onOpenWorkspaceSettings={handleOpenWorkspaceSettings}
				onOpenDeveloperOAuth={handleOpenDeveloperOAuth}
				onOpenDeveloperApiKey={handleOpenDeveloperApiKey}
				onCreateWorkspace={handleCreateWorkspace}
			/>
		</aside>

		<div class="flex min-w-0 flex-col gap-4">
			<AccountHomeDashboardTabs
				bind:activeTab={homeDashboardTab}
				showPostsTab={showPostKanbanBoard}
				feedUnreadCount={feedUnreadCount}
			>
				{#snippet launchpad()}
					<AccountLaunchpadTab
						workspaceId={workspaceId}
						settings={launchWorkspaceSettings}
						entries={launchWorkspaceEntries}
						loading={launchWorkspaceEntriesLoading}
						launchesHref={accountLaunchBillingHref}
						postsUsedThisMonth={postsUsedThisMonthVm}
						allowedPostsPerMonth={allowedPostsPerMonthVm}
						billingHref={accountBillingHref}
						schedulerUpgradeHref={schedulerUpgradeHref}
					/>
				{/snippet}
				{#snippet products()}
					<MyProductsTab
						workspaceId={workspaceId}
						suggestedAuthEmail={currentUser?.email?.trim() ?? null}
						loading={productsLoadingVm}
						profileLaunchCardRowsVm={productLaunchCardRowsVm}
						publishedDestinations={publishedDirectoryDestinationsVm}
						onCreateDirectoryVariant={(mainProfileId, directorySiteKey) =>
							autoLaunchProductsPresenter.createDirectoryVariantForSite(
								mainProfileId,
								directorySiteKey
							)}
						bind:composerOpen={autoLaunchProductsPresenter.composerOpen}
						composerSubmitting={autoLaunchProductsPresenter.composerSubmitting}
						editingProfile={productsEditingProfileVm}
						composerInitialTab={autoLaunchProductsPresenter.composerInitialTab}
						onOpenCreate={() => autoLaunchProductsPresenter.openCreateComposer()}
						onOpenEdit={(profileId, tab) => autoLaunchProductsPresenter.openEditComposer(profileId, tab)}
						deleteBusinessProfileForModal={deleteBusinessProfileForModal}
						onSaveProfile={handleProductsSaveProfile}
						onComposerCancel={() => autoLaunchProductsPresenter.closeComposer()}
						onDirectoryListingSaved={(submission) => {
							autoLaunchProductsPresenter.applySubmission(submission);
						}}
						onDirectoryListingRemoved={({ productProfileId, submissionId }) => {
							autoLaunchProductsPresenter.removeSubmission(productProfileId, submissionId);
						}}
						{autoSubmitLocked}
					/>
				{/snippet}
				{#snippet channels()}
					<MyChannelsSection
						workspaceId={workspaceId}
						listStatus={listStatus}
						connectedChannelsVm={connectedChannelsVm}
						accountSettingsWorkspaceHref={accountSettingsWorkspaceHref}
						allowedChannelCount={allowedChannelCountVm}
						billingHref={accountBillingHref}
						schedulerUpgradeHref={schedulerUpgradeHref}
						postsUsedThisMonth={postsUsedThisMonthVm}
						allowedPostsPerMonth={allowedPostsPerMonthVm}
						launchSettings={launchWorkspaceSettings}
						launchEntries={launchWorkspaceEntries}
						launchLoading={launchWorkspaceEntriesLoading}
						{channelGroupSectionsVm}
						channelGroups={channelGroupsVm}
						{channelRowsUngroupedVm}
						channelsGridPresenter={channelsGridPresenter}
						channelsFilterPresenter={channelsFilterPresenter}
						continueSetupHref={(i) => pagePresenter.continueSetupHref(i)}
						onCreatePost={openCreatePost}
						onCreatePostForGroup={openCreatePostForGroup}
						onGoToCalendar={goToCalendar}
						onMoveToGroup={openMoveGroupModal}
						onEditTimeSlots={openTimeTableModal}
						onSetDisabled={handleSetChannelDisabled}
						onRemove={handleRemoveChannel}
						onAddAnotherChannel={startAddAnotherChannel}
						onOpenChannelActions={(integration) => {
							channelActionsFor = integration;
							channelActionsOpen = true;
						}}
					/>
				{/snippet}
				{#snippet posts()}
					{#if showPostKanbanBoard}
						<PostKanbanBoard
							embeddedInHomeTabs
							channels={connectedChannelsVm}
							allGroups={postKanbanAllGroups}
							selectedGroupIds={postKanbanSelectedGroupIds}
							allSocialPlatforms={postKanbanAllSocialPlatforms}
							selectedSocialPlatformIdentifiers={postKanbanSelectedSocialPlatformIdentifiers}
							allTags={postKanbanAllTags}
							selectedTagNames={postKanbanSelectedTagNames}
							tagsVm={workspaceTagsVm}
							kanbanPosts={postKanbanPostsForTagFilter}
							columnsVm={postKanbanColumnsVm}
							columnCountsVm={postKanbanColumnCountsVm}
							columnOptions={postKanbanColumnOptions}
							sourceFilterOptions={postKanbanSourceFilterOptions}
							reviewFilterOptions={postKanbanReviewFilterOptions}
							upcomingTimeFilterOptions={postKanbanUpcomingTimeFilterOptions}
							pastTimeFilterOptions={postKanbanPastTimeFilterOptions}
							sourceFilter={postKanbanSourceFilter}
							reviewFilter={postKanbanReviewFilter}
							upcomingTimeFilter={postKanbanUpcomingTimeFilter}
							pastTimeFilter={postKanbanPastTimeFilter}
							status={postKanbanStatus}
							error={postKanbanError}
							movingPostGroup={postKanbanMovingPostGroup}
							postsUsedThisMonth={postsUsedThisMonthVm}
							allowedPostsPerMonth={allowedPostsPerMonthVm}
							billingHref={accountBillingHref}
							schedulerUpgradeHref={schedulerUpgradeHref}
							launchSettings={launchWorkspaceSettings}
							launchEntries={launchWorkspaceEntries}
							launchLoading={launchWorkspaceEntriesLoading}
							calendarHref={calendarPath}
							onGroupFilterChange={(next) => postKanbanBoard.setGroupFilter(next)}
							onSocialPlatformFilterChange={(next) => postKanbanBoard.setSocialPlatformFilter(next)}
							onTagFilterChange={(next) => postKanbanBoard.setTagFilter(next)}
							onSourceFilterChange={(next) => postKanbanBoard.setSourceFilter(next)}
							onReviewFilterChange={(next) => postKanbanBoard.setReviewFilter(next)}
							onUpcomingTimeFilterChange={(next) => postKanbanBoard.setUpcomingTimeFilter(next)}
							onPastTimeFilterChange={(next) => postKanbanBoard.setPastTimeFilter(next)}
							onMoveCardToColumn={handleKanbanMoveCardToColumn}
							onToggleReviewed={(id, checked) => void postKanbanBoard.toggleReviewed(id, checked)}
							onNoteChange={(id, note) => void postKanbanBoard.updateNote(id, note)}
							onOpenPostActions={openKanbanPostActions}
							onEditPost={openEditKanbanPostGroup}
						/>
					{/if}
				{/snippet}
				{#snippet feed()}
					<AccountHomeNotificationsFeed
						preview={notificationsDockPreview}
						active={homeDashboardTab === 'feed'}
					/>
				{/snippet}
			</AccountHomeDashboardTabs>
		</div>
	</div>
</div>

<SetPickerDialog
	bind:open={setPickOpen}
	setsVm={setPickRowsVm}
	onPick={handleSetPickRow}
	onContinueWithout={() => finishSetPick(null)}
	onDismiss={() => finishSetPick(undefined)}
/>

<MoveChannelGroupModal bind:open={moveGroupOpen} integration={moveGroupFor} />

<TimeTable
	bind:open={timeTableOpen}
	integration={timeTableForVm}
/>

<ShowPostActionsModal
	open={kanbanActionsOpen}
	postGroup={kanbanActionsPostGroup}
	focusPostId={kanbanActionsFocusPostId}
	busy={kanbanActionsBusy}
	channels={connectedChannelsVm}
	channelLookupPosts={postKanbanBoard.postsForChannelLookup}
	loadPostGroup={(pg) => postKanbanBoard.getPostGroup(pg)}
	onClose={closeKanbanPostActions}
	onEdit={openEditKanbanPostGroup}
	onDuplicate={duplicateKanbanPostGroup}
	onCopy={copyKanbanPostGroupText}
	onDelete={requestDeleteKanbanPostGroup}
	onPreview={() => void previewKanbanPostGroup()}
/>

<AbstractModal
	bind:open={kanbanDeleteConfirmOpen}
	title="Are you sure?"
	description="Are you sure you want to delete this post?"
	confirmLabel="Yes, delete it!"
	cancelLabel="No, cancel!"
	onConfirm={() => void confirmDeleteKanbanPostGroup()}
	onCancel={() => (kanbanDeleteConfirmOpen = false)}
/>

<CreateSocialPostModal
	bind:open={createSocialPostOpen}
	bind:presenter={createSocialPostModalPresenter}
	workspaceId={workspaceId}
	connectedChannels={connectedChannelsVm}
	uploadUid={workspaceId ?? ''}
	onScheduled={handleComposerScheduled}
	onDraftSaved={handleComposerDraftSaved}
/>

<OnBoardingModal
	bind:open={onboardingDialogOpen}
	onOpenChange={(v) => {
		onboardingDialogOpen = v;
		if (!v) {
			markOnboardingCompleted();
			if (protectedHomePagePresenter.showOnboardingWelcome) {
				protectedHomePagePresenter.dismissOnboardingWelcome();
			}
		}
	}}
/>

<ShowChannelActionsModal
	open={channelActionsOpen}
	integration={channelActionsFor}
	workspaceId={workspaceId}
	continueSetupHref={(i) => protectedHomePagePresenter.continueSetupHref(i)}
	onClose={() => (channelActionsOpen = false)}
	onCreatePost={(i) => openCreatePost(i.id)}
	onMoveToGroup={openMoveGroupModal}
	onEditTimeSlots={openTimeTableModal}
	onSetDisabled={handleSetChannelDisabled}
	onRemove={handleRemoveChannel}
/>

{#if workspaceId && listStatus === 'ready'}
	<AccountGettingStartedModal
		bind:open={gettingStartedModalOpen}
		checklistItems={gettingStartedChecklist}
		automationLinks={gettingStartedAutomationLinks}
		onDismiss={dismissGettingStartedSection}
	/>
{/if}

