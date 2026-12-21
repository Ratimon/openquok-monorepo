<script lang="ts">
	import { page } from '$app/state';

	import type { PublicLaunchProductPostGroupCommunityBindingViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
	import { launchShowcaseCommunityPresenter } from '$lib/launch-showcase/index';
	import type { LaunchShowcaseProductPageViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import { withAuthRedirectQuery } from '$lib/posts/utils/buildGuestComposerAuthHrefs';
	import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
	import { absoluteUrl, route } from '$lib/utils/path';
	import { icons } from '$data/icons';

	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import SignInRequiredDialog from '$lib/ui/components/auth/SignInRequiredDialog.svelte';
	import LaunchShowcaseProductPostGroupCommunity from '$lib/ui/components/launch-showcase/LaunchShowcaseProductPostGroupCommunity.svelte';
	import LaunchShowcasePublicProductShareDialog from '$lib/ui/components/launch-showcase/LaunchShowcasePublicProductShareDialog.svelte';
	import { cn } from '$lib/ui/helpers/common';

	type Props = {
		productVm: LaunchShowcaseProductPageViewModel;
		isLoggedIn: boolean;
		showPostGroupCommunity: boolean;
		sidebarCommunityBinding: PublicLaunchProductPostGroupCommunityBindingViewModel | null;
		class?: string;
	};

	let {
		productVm,
		isLoggedIn,
		showPostGroupCommunity,
		sidebarCommunityBinding,
		class: className = ''
	}: Props = $props();

	let profile = $derived(productVm.profile);
	let followed = $state(false);
	let followBusy = $state(false);
	let shareOpen = $state(false);
	let showSignInDialog = $state(false);
	let signInDialogTitle = $state('Sign in to continue');
	let signInDialogDescription = $state('Sign in to use community features on the social chart.');

	const signInHref = $derived(
		absoluteUrl(
			withAuthRedirectQuery(
				route(getRootPathSignin()),
				`${page.url.pathname}${page.url.search}`
			)
		)
	);

	const isOwner = $derived(productVm.viewerIsOwner === true);
	const showFollow = $derived(
		productVm.status === 'approved' && !productVm.isSharePreview && !isOwner
	);

	const discoveryRows = $derived(
		[
			{ label: 'Categories', items: profile.categories },
			{ label: 'Use cases', items: profile.useCases },
			{ label: 'Target audiences', items: profile.targetAudiences },
			{ label: 'Platforms', items: profile.platforms },
			{ label: 'Tech stack', items: profile.techStack },
			{ label: 'Alternatives', items: profile.alternatives }
		].filter((row) => row.items.length > 0)
	);

	const hasDiscovery = $derived(discoveryRows.length > 0);

	$effect(() => {
		followed = productVm.viewerIsFollowing === true;
	});

	function promptSignIn(title: string, description: string): void {
		signInDialogTitle = title;
		signInDialogDescription = description;
		showSignInDialog = true;
	}

	async function onFollowToggle(): Promise<void> {
		if (!showFollow || followBusy) return;
		if (!isLoggedIn) {
			promptSignIn(
				'Sign in to follow',
				'Follow businesses on the chart to unlock the submit gate and track listings you care about.'
			);
			return;
		}
		followBusy = true;
		try {
			const result = followed
				? await launchShowcaseCommunityPresenter.unfollowListing(productVm.entryId)
				: await launchShowcaseCommunityPresenter.followListing(productVm.entryId);
			if (result === 'auth_required') {
				promptSignIn('Sign in to follow', 'Sign in to follow this business on the chart.');
				return;
			}
			if (result === 'ok') followed = !followed;
		} finally {
			followBusy = false;
		}
	}
</script>

{#snippet metaRow(label: string, value: string)}
	<div class="flex items-baseline justify-between gap-3 text-sm">
		<dt class="shrink-0 text-base-content/55">{label}</dt>
		<dd class="min-w-0 text-end font-medium text-base-content">{value}</dd>
	</div>
{/snippet}

<aside
	class={cn(
		'min-w-0 lg:sticky lg:top-24 lg:z-30 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto',
		className
	)}
>
	<div class="rounded-2xl border border-base-300/80 bg-base-100 shadow-sm">
		<div class="border-b border-dashed border-base-300/80 p-4">
			<Button
				type="button"
				variant="outline"
				class="min-h-10 w-full gap-2"
				onclick={() => {
					shareOpen = true;
				}}
			>
				<AbstractIcon name={icons.Share2.name} width="18" height="18" aria-hidden="true" />
				Share
			</Button>
		</div>

		<div class="border-b border-dashed border-base-300/80 p-4">
			<p class="text-xs font-medium tracking-wide text-base-content/50 uppercase">Publisher</p>
			<div class="mt-2 flex items-center gap-3">
				{#if profile.logoUrl}
					<img
						src={profile.logoUrl}
						alt=""
						class="h-11 w-11 rounded-xl border border-base-300 object-cover"
						width="44"
						height="44"
					/>
				{/if}
				<div class="min-w-0 flex-1">
					<p class="truncate font-semibold text-base-content">{profile.name}</p>
					{#if profile.tagline}
						<p class="line-clamp-2 text-xs text-base-content/65">{profile.tagline}</p>
					{/if}
				</div>
				{#if showFollow}
					<Button
						type="button"
						variant={followed ? 'primary' : 'outline'}
						size="sm"
						class="shrink-0 gap-1"
						disabled={followBusy}
						onclick={() => void onFollowToggle()}
					>
						{followed ? 'Following' : 'Follow'}
					</Button>
				{/if}
			</div>
		</div>

		<dl class="space-y-3 p-4 text-sm">
			{#if productVm.approvedAt}
				{@render metaRow('Launch date', new Date(productVm.approvedAt).toLocaleDateString())}
			{/if}
			{#if profile.pricingLabel}
				<div class="flex items-center justify-between gap-3">
					<dt class="text-base-content/55">Pricing</dt>
					<dd>
						<span class="badge badge-primary badge-outline badge-sm font-medium"
							>{profile.pricingLabel}</span
						>
					</dd>
				</div>
			{/if}
			{#if profile.isOpenSource}
				{@render metaRow('Open source', 'Yes')}
			{/if}
			{#if profile.repositoryUrl}
				<div class="flex items-baseline justify-between gap-3 text-sm">
					<dt class="shrink-0 text-base-content/55">Repository</dt>
					<dd class="min-w-0 text-end">
						<ExternalLink
							href={profile.repositoryUrl}
							class="link link-primary text-sm font-medium"
							trusted
						>
							Source code
						</ExternalLink>
					</dd>
				</div>
			{/if}
		</dl>

		{#if hasDiscovery}
			<div class="border-t border-dashed border-base-300/80 p-4">
				<h2 class="text-sm font-semibold text-base-content">Discovery</h2>
				<dl class="mt-3 space-y-3">
					{#each discoveryRows as row (row.label)}
						<div>
							<dt class="text-xs font-medium text-base-content/55">{row.label}</dt>
							<dd class="mt-1.5 flex flex-wrap gap-1.5">
								{#each row.items as item (item)}
									<span class="badge badge-ghost badge-sm">{item}</span>
								{/each}
							</dd>
						</div>
					{/each}
				</dl>
				{#if profile.tags.length > 0}
					<div class="mt-4">
						<p class="text-xs font-medium text-base-content/55">Tags</p>
						<div class="mt-1.5 flex flex-wrap gap-1.5">
							{#each profile.tags as tag (tag)}
								<span class="badge badge-outline badge-sm">#{tag}</span>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		{:else if profile.tags.length > 0}
			<div class="border-t border-dashed border-base-300/80 p-4">
				<h2 class="text-sm font-semibold text-base-content">Tags</h2>
				<div class="mt-2 flex flex-wrap gap-1.5">
					{#each profile.tags as tag (tag)}
						<span class="badge badge-outline badge-sm">#{tag}</span>
					{/each}
				</div>
			</div>
		{/if}

		{#if profile.socialLinks.length > 0}
			<div class="border-t border-dashed border-base-300/80 p-4">
				<h2 class="text-sm font-semibold text-base-content">Socials</h2>
				<ul class="mt-2 flex flex-col gap-1.5">
					{#each profile.socialLinks as link (link.key)}
						<li>
							<ExternalLink
								href={link.url}
								class="link link-primary text-sm font-medium"
								trusted
							>
								{link.label}
							</ExternalLink>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>

	{#if showPostGroupCommunity && sidebarCommunityBinding}
		<div class="mt-4">
			<LaunchShowcaseProductPostGroupCommunity
				panelVm={sidebarCommunityBinding.panelVm}
				handlers={sidebarCommunityBinding.handlers}
			/>
		</div>
	{:else if showPostGroupCommunity}
		<p class="mt-4 text-xs text-base-content/55">Community notes load after you sign in.</p>
	{/if}
</aside>

<LaunchShowcasePublicProductShareDialog
	bind:open={shareOpen}
	listingSlug={productVm.slug}
	productName={profile.name}
	tagline={profile.tagline}
	logoUrl={profile.logoUrl}
/>

<SignInRequiredDialog
	bind:open={showSignInDialog}
	{signInHref}
	title={signInDialogTitle}
	description={signInDialogDescription}
/>