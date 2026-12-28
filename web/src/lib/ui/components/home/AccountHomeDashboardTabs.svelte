<script lang="ts">
	import type { Snippet } from 'svelte';

	import { icons } from '$data/icons';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import * as Tabs from '$lib/ui/tabs';

	import {
		ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT,
		ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD,
		type AccountHomeDashboardTab
	} from './accountHomeDashboardTab';

	export type { AccountHomeDashboardTab };

	type Props = {
		activeTab?: AccountHomeDashboardTab;
		showPostsTab: boolean;
		feedUnreadCount?: number;
		channels: Snippet;
		launchpad: Snippet;
		products: Snippet;
		posts: Snippet;
		feed: Snippet;
	};

	let {
		activeTab = $bindable<AccountHomeDashboardTab>('channels'),
		showPostsTab,
		feedUnreadCount = 0,
		channels,
		launchpad,
		products,
		posts,
		feed
	}: Props = $props();

	const tabTriggerClass =
		'relative inline-flex h-auto min-h-14 shrink-0 flex-col items-center justify-center gap-1 rounded-md border-0 !border-b-0 bg-transparent px-3 py-2.5 text-center text-xs font-medium leading-tight text-base-content/65 transition-colors sm:min-h-[3.75rem] sm:gap-1.5 sm:px-3.5 sm:py-3 sm:text-sm hover:bg-base-content/10 hover:text-base-content [&.tab-active]:bg-primary [&.tab-active]:font-semibold [&.tab-active]:text-primary-content [&.tab-active]:shadow-md';
	const tabLabelClass = 'whitespace-nowrap';
	const tabIconClass = 'size-[1.125rem] shrink-0 sm:size-5';
</script>

<div class="min-w-0 space-y-4">
	<div class="min-w-0">
		<Tabs.Root bind:value={activeTab} class="min-w-0">
			<Tabs.List
				class="flex w-full min-w-0 flex-wrap gap-1 rounded-xl bg-base-200 p-1 sm:w-auto"
			>
				<Tabs.Trigger value="channels" class={tabTriggerClass}>
					<AbstractIcon
						name={icons.Grid2x2.name}
						class={tabIconClass}
						width="20"
						height="20"
						aria-hidden="true"
					/>
					<span class={tabLabelClass}>Channels</span>
				</Tabs.Trigger>
				<Tabs.Trigger value="posts" class={tabTriggerClass}>
					<AbstractIcon
						name={icons.Columns2.name}
						class={tabIconClass}
						width="20"
						height="20"
						aria-hidden="true"
					/>
					<span class={tabLabelClass}>Posts</span>
				</Tabs.Trigger>
				<Tabs.Trigger value={ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD} class={tabTriggerClass}>
					<AbstractIcon
						name={icons.Rocket.name}
						class={tabIconClass}
						width="20"
						height="20"
						aria-hidden="true"
					/>
					<span class={tabLabelClass}>Launchpad</span>
				</Tabs.Trigger>
				<Tabs.Trigger value={ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT} class={tabTriggerClass}>
					<AbstractIcon
						name={icons.Globe.name}
						class={tabIconClass}
						width="20"
						height="20"
						aria-hidden="true"
					/>
					<span class={tabLabelClass}>Auto-submit</span>
				</Tabs.Trigger>
				<Tabs.Trigger value="feed" class={tabTriggerClass}>
					<AbstractIcon
						name={icons.Bell.name}
						class={tabIconClass}
						width="20"
						height="20"
						aria-hidden="true"
					/>
					<span class={tabLabelClass}>Feed</span>
					{#if feedUnreadCount > 0}
						<span
							class="absolute right-1 top-1 flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full bg-primary px-0.5 text-[9px] font-semibold leading-none text-primary-content sm:right-0.5 sm:top-0.5"
							aria-hidden="true"
						>
							{feedUnreadCount > 99 ? '99+' : String(feedUnreadCount)}
						</span>
					{/if}
				</Tabs.Trigger>
			</Tabs.List>
		</Tabs.Root>
	</div>

	<div class="min-w-0">
		{#if activeTab === 'channels'}
			{@render channels()}
		{:else if activeTab === ACCOUNT_HOME_DASHBOARD_TAB_LAUNCHPAD}
			{@render launchpad()}
		{:else if activeTab === ACCOUNT_HOME_DASHBOARD_TAB_AUTO_SUBMIT}
			{@render products()}
		{:else if activeTab === 'posts' && showPostsTab}
			<div class="min-w-0 overflow-x-auto">
				{@render posts()}
			</div>
		{:else if activeTab === 'posts' && !showPostsTab}
			<p class="rounded-lg border border-dashed border-base-300 bg-base-100/50 px-4 py-8 text-center text-sm text-base-content/70">
				Connect a social channel on the Channels tab to manage posts on the board.
			</p>
		{:else if activeTab === 'feed'}
			{@render feed()}
		{/if}
	</div>
</div>
