<script lang="ts">
	import type { Snippet } from 'svelte';

	import { page } from '$app/state';
	import {
		getRootPathSecretAdminArea,
		getRootPathSecretAdminLaunchShowcaseClaims,
		getRootPathSecretAdminLaunchShowcaseManager
	} from '$lib/area-admin/constants/getRootPathSecretAdminArea';
	import SecretAdminBreadcrumb from '$lib/ui/components/area-admin/SecretAdminBreadcrumb.svelte';
	import { cn } from '$lib/ui/helpers/common';
	import { url } from '$lib/utils/path';

	type Props = {
		children: Snippet;
	};

	let { children }: Props = $props();

	const secretAdminHref = url(getRootPathSecretAdminArea());
	const reviewHref = url(getRootPathSecretAdminLaunchShowcaseManager());
	const claimsHref = url(getRootPathSecretAdminLaunchShowcaseClaims());

	const onClaims = $derived(page.url.pathname.includes('/claims'));

	const breadcrumbItems = $derived([
		{ label: 'Platform admin', href: secretAdminHref },
		{ label: 'Launch showcase', href: onClaims ? reviewHref : null },
		...(onClaims ? [{ label: 'Outreach claims' }] : [])
	]);
</script>

<div class="px-4 pt-4 md:px-6">
	<SecretAdminBreadcrumb items={breadcrumbItems} />
</div>

<nav class="flex flex-wrap gap-2 border-b border-base-300 px-4 md:px-6">
	<a
		href={reviewHref}
		class={cn(
			'rounded-t-lg px-3 py-2 text-sm font-medium transition-colors',
			!onClaims ? 'bg-base-100 text-base-content' : 'text-base-content/60'
		)}
		aria-current={!onClaims ? 'page' : undefined}
	>
		Listing review
	</a>
	<a
		href={claimsHref}
		class={cn(
			'rounded-t-lg px-3 py-2 text-sm font-medium transition-colors',
			onClaims ? 'bg-base-100 text-base-content' : 'text-base-content/60'
		)}
		aria-current={onClaims ? 'page' : undefined}
	>
		Outreach claims
	</a>
</nav>

{@render children?.()}