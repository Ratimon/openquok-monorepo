<script lang="ts">
	import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected';
	import { getRootPathPublicSubmit } from '$lib/area-public/constants/getRootPathPublicSubmit';
	import { launchShowcaseOwnerPresenter } from '$lib/launch-showcase/index';
	import { isLaunchShowcaseEntryAcceptingPosts } from '$lib/launch-showcase/utils/submit/isLaunchShowcaseEntryAcceptingPosts';
	import {
		accountLaunchCheckoutHref,
		isLaunchListingResumable,
		listingNeedsLaunchCheckout,
		submitWizardResumeSearchParams
	} from '$lib/launch-showcase/utils/product/accountProductsLaunchActions';
	import Button from '$lib/ui/buttons/Button.svelte';
	import { route, url } from '$lib/utils/path';

	const overview = $derived(launchShowcaseOwnerPresenter.overview);
	const loading = $derived(launchShowcaseOwnerPresenter.loading);
	const workspaceLaunchSettings = $derived(launchShowcaseOwnerPresenter.workspaceSettings);

	const addPostHref = $derived(
		overview
			? url(route(`${getRootPathAccount()}/${getRootPathProducts()}/${overview.entry.slug}/add-post`))
			: null
	);
	const canAddPost = $derived(
		overview ? isLaunchShowcaseEntryAcceptingPosts(overview.entry.status) : false
	);
	const submitNewHref = $derived(url(route(`${getRootPathPublicSubmit()}/new`)));
	const draftResumeCard = $derived.by(() => {
		if (!overview || !isLaunchListingResumable(overview.entry.status)) return null;
		const continueHref = url(
			route(
				`${getRootPathPublicSubmit()}/new?${submitWizardResumeSearchParams({ entryId: overview.entry.id })}`
			)
		);
		const checkoutHref = listingNeedsLaunchCheckout(overview.entry, workspaceLaunchSettings)
			? url(accountLaunchCheckoutHref(overview.entry.id))
			: null;
		return { continueHref, checkoutHref };
	});
</script>

{#if draftResumeCard}
	<div class="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4 sm:p-5">
		<h3 class="text-base font-semibold">
			Finish your launch
		</h3>
		<p class="mt-1 max-w-2xl text-sm text-base-content/70">
			This product is still a draft. Resume the launch wizard to review your profile and posts, or
			complete checkout if you left during payment.
		</p>
		<div class="mt-4 flex flex-wrap gap-2">
			<Button href={draftResumeCard.continueHref} variant="primary" size="sm">
				Continue launch
			</Button>
			{#if draftResumeCard.checkoutHref}
				<Button href={draftResumeCard.checkoutHref} variant="outline" size="sm">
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
			<a href={submitNewHref} class="link link-primary">launch a new product</a>.
		</p>
	</div>
	{#if canAddPost && addPostHref}
		<Button href={addPostHref} variant="primary" size="sm" class="shrink-0">
			List another post
		</Button>
	{/if}
</div>
{#if loading && !overview}
	<p class="mt-4 text-sm text-base-content/70">Loading…</p>
{:else if overview}
	<dl class="mt-4 grid gap-4 text-sm sm:grid-cols-2">
		<div>
			<dt class="text-base-content/60">Status</dt>
			<dd class="font-medium capitalize">{overview.entry.status}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Launch plan</dt>
			<dd class="font-medium capitalize">{overview.entry.launchSku}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Posts listed this week</dt>
			<dd class="font-medium">
				{#if overview.weeklyNewListingsLimit == null}
					Unlimited ({overview.weeklyNewListingsUsed} added)
				{:else}
					{overview.weeklyNewListingsUsed} / {overview.weeklyNewListingsLimit}
				{/if}
			</dd>
		</div>
		<div>
			<dt class="text-base-content/60">On leaderboard</dt>
			<dd class="font-medium">{overview.onChartPostGroups}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Listed post groups</dt>
			<dd class="font-medium">{overview.totalPostGroups}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Website link</dt>
			<dd class="font-medium">{overview.entry.websiteFollow ? 'Dofollow' : 'Nofollow'}</dd>
		</div>
		<div>
			<dt class="text-base-content/60">Approved</dt>
			<dd>
				{overview.entry.approvedAt
					? new Date(overview.entry.approvedAt).toLocaleString()
					: '—'}
			</dd>
		</div>
	</dl>
{:else}
	<p class="mt-4 text-sm text-base-content/70">Could not load listing overview.</p>
{/if}