<script lang="ts">
	import type { Snippet } from 'svelte';

	import { setContext } from 'svelte';

	import { getRootPathAccount } from '$lib/area-protected';
	import { protectedAppBillingPresenter } from '$lib/billing';
	import { isSocialSchedulerAccessBlocked } from '$lib/billing/utils/schedulingAccess';
	import { schedulerBillingSubscribePathSegment } from '$lib/billing/utils/subscriptionFeatureLocks';
	import { route, url } from '$lib/utils/path';

	import {
		SCHEDULING_NOT_INCLUDED_MODAL_DESCRIPTION,
		SCHEDULING_NOT_INCLUDED_MODAL_TITLE
	} from '$lib/billing/constants/schedulingLockedCopy';
	import AccountStatsLockedUpgradeModal from '$lib/ui/components/home/AccountStatsLockedUpgradeModal.svelte';
	import PostsLimitUpgradeModal from '$lib/ui/components/posts/PostsLimitUpgradeModal.svelte';
	import { postsLimitKey, type PostsLimitContext } from '$lib/ui/components/posts/postsLimitContext';

	type Props = {
		children: Snippet;
	};

	let { children }: Props = $props();

	let postsUpgradeDialogOpen = $state(false);
	let schedulerUpgradeDialogOpen = $state(false);

	const allowedPostsPerMonth = $derived(
		protectedAppBillingPresenter.pricingVm?.currentVm?.posts?.limit ?? null
	);
	const schedulerUpgradeHref = $derived(
		url(route(schedulerBillingSubscribePathSegment()))
	);
	const billingHref = $derived(url(`${route(getRootPathAccount())}/billing`));

	function readIsSchedulerAccessBlocked(): boolean {
		return isSocialSchedulerAccessBlocked({
			subscriptionSchedulerLocked: protectedAppBillingPresenter.subscriptionSchedulerLocked,
			allowedPostsPerMonth
		});
	}

	function readIsPostsLimitFull(): boolean {
		const pricingVm = protectedAppBillingPresenter.pricingVm;
		const posts = pricingVm?.currentVm?.posts;
		const limit = posts?.limit;
		if (limit == null || limit < 1) return false;
		return (posts?.used ?? 0) >= limit;
	}

	function readIsCreatePostLocked(): boolean {
		return readIsSchedulerAccessBlocked() || readIsPostsLimitFull();
	}

	function createPostActionLabel(defaultLabel: string): string {
		if (readIsSchedulerAccessBlocked()) return 'Upgrade to schedule';
		if (readIsPostsLimitFull()) return 'Post limit reached';
		return defaultLabel;
	}

	function openUpgradeDialog() {
		if (readIsSchedulerAccessBlocked()) {
			schedulerUpgradeDialogOpen = true;
			return;
		}
		if (readIsPostsLimitFull()) {
			postsUpgradeDialogOpen = true;
		}
	}

	function tryCreatePost(run: () => void | Promise<void>) {
		if (readIsSchedulerAccessBlocked()) {
			schedulerUpgradeDialogOpen = true;
			return;
		}
		if (readIsPostsLimitFull()) {
			postsUpgradeDialogOpen = true;
			return;
		}
		void run();
	}

	function tryOpenCalendar(run: () => void | Promise<void>) {
		if (readIsSchedulerAccessBlocked()) {
			schedulerUpgradeDialogOpen = true;
			return;
		}
		void run();
	}

	function adjustPostsUsedThisMonth(delta: number) {
		if (!delta) return;
		const pricingVm = protectedAppBillingPresenter.pricingVm;
		if (!pricingVm) return;
		const currentVm = pricingVm.currentVm;
		if (!currentVm?.posts || currentVm.posts.limit == null) return;

		const nextUsed = Math.max(0, currentVm.posts.used + delta);
		protectedAppBillingPresenter.pricingVm = {
			plansVm: pricingVm.plansVm,
			billingEnabled: pricingVm.billingEnabled,
			currentVm: {
				...currentVm,
				posts: { ...currentVm.posts, used: nextUsed }
			}
		};
	}

	setContext(postsLimitKey, {
		isSchedulerAccessBlocked: readIsSchedulerAccessBlocked,
		isPostsLimitFull: readIsPostsLimitFull,
		isCreatePostLocked: readIsCreatePostLocked,
		createPostActionLabel,
		isCalendarLocked: readIsSchedulerAccessBlocked,
		openUpgradeDialog,
		tryCreatePost,
		tryOpenCalendar,
		adjustPostsUsedThisMonth
	} satisfies PostsLimitContext);
</script>

{@render children()}

<PostsLimitUpgradeModal bind:open={postsUpgradeDialogOpen} upgradeHref={billingHref} />

<AccountStatsLockedUpgradeModal
	bind:open={schedulerUpgradeDialogOpen}
	title={SCHEDULING_NOT_INCLUDED_MODAL_TITLE}
	description={SCHEDULING_NOT_INCLUDED_MODAL_DESCRIPTION}
	upgradeHref={schedulerUpgradeHref}
/>