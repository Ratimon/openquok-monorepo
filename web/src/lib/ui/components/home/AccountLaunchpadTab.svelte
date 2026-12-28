<script lang="ts">
	import type {
		LaunchShowcaseWorkspaceEntryViewModel,
		LaunchShowcaseWorkspaceSettingsViewModel
	} from '$lib/launch-showcase/launch-showcase.types';
	import { formatLaunchWorkspaceEntitlementsOneLiner } from '$lib/launch-showcase/utils/product/formatLaunchWeeklyPostLists';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { icons } from '$data/icons';
	import { route, url } from '$lib/utils/path';

	import AccountWorkspaceLaunchListings from '$lib/ui/components/account/AccountWorkspaceLaunchListings.svelte';
	import AccountWorkspaceUsageStrip from '$lib/ui/components/home/AccountWorkspaceUsageStrip.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';

	type Props = {
		workspaceId: string | null;
		settings: LaunchShowcaseWorkspaceSettingsViewModel | null;
		entries: readonly LaunchShowcaseWorkspaceEntryViewModel[];
		loading: boolean;
		launchesHref: string;
		postsUsedThisMonth?: number;
		allowedPostsPerMonth?: number | null;
		billingHref?: string;
		schedulerUpgradeHref?: string;
	};

	let {
		workspaceId,
		settings,
		entries,
		loading,
		launchesHref,
		postsUsedThisMonth = 0,
		allowedPostsPerMonth = null,
		billingHref = '',
		schedulerUpgradeHref = ''
	}: Props = $props();

	const submitNewHref = $derived(url(route(`${getRootPathPublicSubmit()}/new`)));

	const entitlementsOneLiner = $derived(
		settings ? formatLaunchWorkspaceEntitlementsOneLiner(settings) : null
	);
</script>

<div class="min-w-0 space-y-4 rounded-xl border border-base-300 bg-base-100 p-4 shadow-sm sm:p-5">
	<AccountWorkspaceUsageStrip
		mode="launchpad"
		launchSettings={settings}
		launchEntries={entries}
		launchLoading={loading}
		{postsUsedThisMonth}
		{allowedPostsPerMonth}
		{billingHref}
		{schedulerUpgradeHref}
	/>

	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="min-w-0">
			<h2 class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>Product launches</h2>
		</div>
		<div class="flex shrink-0 flex-wrap items-center gap-2">
			<InternalLink href={launchesHref} class="link link-hover text-sm font-medium">
				Plans & post lists
			</InternalLink>
			<Button href={submitNewHref} variant="primary" size="sm" class="gap-1.5">
				<AbstractIcon name={icons.Plus.name} class="size-4" width="16" height="16" />
				Launch product
			</Button>
		</div>
	</div>

	<AccountWorkspaceLaunchListings
		{workspaceId}
		{entries}
		{loading}
		workspaceLaunchSettings={settings}
		variant="launchpad"
		{launchesHref}
		{submitNewHref}
	/>

	{#if entitlementsOneLiner}
		<p class="text-xs text-base-content/55">{entitlementsOneLiner}</p>
	{/if}
</div>