<script lang="ts">
	import { protectedAccountProductOverviewPagePresenter } from '$lib/area-protected';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import Button from '$lib/ui/buttons/Button.svelte';

	const pagePresenter = protectedAccountProductOverviewPagePresenter;
	const workspaceLaunchSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);
	const pageVm = $derived(pagePresenter.overviewPageVm(workspaceLaunchSettings));
</script>

{#if pageVm.draftResumeCard}
	<div class="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
		<h3 class="text-base font-semibold">
			Finish your launch
		</h3>
		<p class="mt-1 max-w-2xl text-sm text-base-content/70">
			This product is still a draft. Resume the launch wizard to review your profile and posts, or
			complete checkout if you left during payment.
		</p>
		<div class="mt-4 flex flex-wrap gap-2">
			<Button href={pageVm.draftResumeCard.continueHref} variant="primary" size="sm">
				Continue launch
			</Button>
			{#if pageVm.draftResumeCard.checkoutHref}
				<Button href={pageVm.draftResumeCard.checkoutHref} variant="outline" size="sm">
					Complete checkout
				</Button>
			{/if}
		</div>
	</div>
{/if}

<div class="flex flex-wrap items-start justify-between gap-3">
	<div class="min-w-0 space-y-1">
		<h2 class="text-lg font-semibold">Overview</h2>
		<p class="max-w-2xl text-sm text-base-content/70">
			Add social posts here to grow this product page. For another product page or brand,
			<a href={pageVm.submitNewHref} class="link link-primary">launch a new product</a>.
		</p>
	</div>
	{#if pageVm.canAddPost && pageVm.addPostHref}
		<Button href={pageVm.addPostHref} variant="primary" size="sm" class="shrink-0">
			List another post
		</Button>
	{/if}
</div>
{#if pageVm.loading && !pageVm.overview}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if pageVm.overview}
	<dl class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
		<div>
			<dt class="text-base-content/60">Status</dt>
			<dd class="font-medium capitalize">{pageVm.overview.entry.status}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Launch plan</dt>
			<dd class="font-medium capitalize">{pageVm.overview.entry.launchSku}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Posts listed this week</dt>
			<dd class="font-medium">
				{#if pageVm.overview.weeklyNewListingsLimit == null}
					Unlimited ({pageVm.overview.weeklyNewListingsUsed} added)
				{:else}
					{pageVm.overview.weeklyNewListingsUsed} / {pageVm.overview.weeklyNewListingsLimit}
				{/if}
			</dd>
		</div>
		<div>
			<dt class="text-base-content/60">On leaderboard</dt>
			<dd class="font-medium">{pageVm.overview.onChartPostGroups}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Listed post groups</dt>
			<dd class="font-medium">{pageVm.overview.totalPostGroups}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Website link</dt>
			<dd class="font-medium">{pageVm.overview.entry.websiteFollow ? 'Dofollow' : 'Nofollow'}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Approved</dt>
			<dd>
				{pageVm.overview.entry.approvedAt
					? new Date(pageVm.overview.entry.approvedAt).toLocaleString()
					: '—'}
			</dd>
		</div>
	</dl>
{:else}
	<p class="mt-4 text-sm text-base-content/70">Could not load listing overview.</p>
{/if}