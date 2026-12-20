<script lang="ts">
	import type { PageData } from './$types';

	import { icons } from '$data/icons';
	import { getRootPathSignin, getRootPathSignup } from '$lib/user-auth/constants/getRootpathUserAuth';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import ExternalLink from '$lib/ui/links/ExternalLink.svelte';
	import { absoluteUrl, route } from '$lib/utils/path';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let claimVm = $derived(data.claimVm);
	let claimToken = $derived(data.claimToken);
	let isLoggedIn = $derived(data.isLoggedIn === true);

	const submitNewPath = $derived.by(() => {
		const base = route('submit/new');
		const query = new URLSearchParams({
			claim: claimVm.claimId,
			token: claimToken
		});
		return `${base}?${query.toString()}`;
	});

	const signUpHref = $derived(
		`${route(getRootPathSignup())}?redirectURL=${encodeURIComponent(submitNewPath)}`
	);

	const continueHref = $derived(isLoggedIn ? absoluteUrl(submitNewPath) : signUpHref);

	const signInHref = $derived(
		`${route(getRootPathSignin())}?redirectURL=${encodeURIComponent(submitNewPath)}`
	);

	const canClaim = $derived(
		!claimVm.alreadyClaimed && !claimVm.isExpired
	);
</script>

<div class="min-h-[70vh] bg-[#f9e5d8] text-neutral-950">
	<div class="mx-auto flex max-w-lg flex-col items-center px-4 py-14 md:py-20">
		<article class="w-full rounded-2xl border border-neutral-900/10 bg-white p-6 shadow-md md:p-8">
			{#if claimVm.logoUrl}
				<img
					src={claimVm.logoUrl}
					alt=""
					class="mx-auto size-16 rounded-xl object-cover"
					width="64"
					height="64"
				/>
			{:else}
				<div
					class="mx-auto flex size-16 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500"
					aria-hidden="true"
				>
					<AbstractIcon name={icons.Rocket.name} width="28" height="28" />
				</div>
			{/if}

			<h1 class="mt-4 text-center text-2xl font-bold tracking-tight">{claimVm.businessName}</h1>
			{#if claimVm.tagline}
				<p class="mt-2 text-center text-sm text-neutral-600">{claimVm.tagline}</p>
			{/if}

			{#if claimVm.sourceUrl}
				<p class="mt-4 text-center text-xs text-neutral-500">
					From
					<ExternalLink href={claimVm.sourceUrl} class="text-neutral-800 underline">
						your post
					</ExternalLink>
				</p>
			{/if}

			{#if claimVm.alreadyClaimed}
				<p class="mt-8 rounded-lg bg-neutral-100 px-4 py-3 text-center text-sm text-neutral-700">
					This outreach spot was already claimed. If that was not you, contact support.
				</p>
			{:else if claimVm.isExpired}
				<p class="mt-8 rounded-lg bg-neutral-100 px-4 py-3 text-center text-sm text-neutral-700">
					This invite has expired. Reply to the outreach email if you still want a listing.
				</p>
			{:else}
				<p class="mt-8 text-center text-sm text-neutral-700">
					Reserve a free review slot on the OpenQuok social chart. Complete sign-up, then finish your
					business profile on the next screen.
				</p>
				<Button
					href={continueHref}
					variant="primary"
					class="mt-6 w-full !bg-orange-600 !text-white hover:!bg-orange-700"
					disabled={!canClaim}
				>
					Claim my free spot
				</Button>
				{#if !isLoggedIn}
					<p class="mt-4 text-center text-xs text-neutral-500">
						Already have an account?
						<a href={signInHref} class="font-medium text-neutral-800 underline">Sign in</a>
					</p>
				{/if}
			{/if}
		</article>

		<p class="mt-8 max-w-sm text-center text-xs text-neutral-600/80">
			Private outreach link — not listed in search or the public chart until your listing is approved.
		</p>
	</div>
</div>