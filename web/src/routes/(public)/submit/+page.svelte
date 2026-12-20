<script lang="ts">
	import type { PageData } from './$types';

	import { page } from '$app/state';
	import { icons } from '$data/icons';
	import { getRootPathPublicDocs } from '$lib/area-public/constants/getRootPathPublicDocs';
	import { getRootPathSignin } from '$lib/user-auth/constants/getRootpathUserAuth';
	import JsonLdHead from '$lib/ui/components/seo/JsonLdHead.svelte';
	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import Button from '$lib/ui/buttons/Button.svelte';
	import InternalLink from '$lib/ui/links/InternalLink.svelte';
	import { hostedMarketingHref } from '$lib/utils/hostedMarketingHref';
	import { absoluteUrl, route } from '$lib/utils/path';

	type Props = { data: PageData };

	let { data }: Props = $props();

	let schemaData = $derived(data.schemaData);
	let customTitle = $derived(data.customTitle);
	let customDescription = $derived(data.customDescription);

	const submitNewPath = route('submit/new');
	const signInHref = $derived(
		`${route(getRootPathSignin())}?redirectURL=${encodeURIComponent(submitNewPath)}`
	);
	const mcpSetupHref = $derived(
		hostedMarketingHref('/docs/getting-started-for-mcp', page.url.origin)
	);
	const isLoggedIn = $derived(data.isLoggedIn === true);
	const browserLaunchHref = $derived(isLoggedIn ? submitNewPath : signInHref);
</script>

<JsonLdHead {schemaData} />

<div class="mx-auto max-w-4xl px-4 py-12 md:py-16">
	<header class="max-w-2xl">
		<h1 class="text-3xl font-bold tracking-tight text-base-content md:text-4xl">{customTitle}</h1>
		<p class="mt-3 text-base text-base-content/75">{customDescription}</p>
	</header>

	<div class="mt-10 grid gap-6 md:grid-cols-2">
		<article class="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
			<div class="flex items-center gap-2 text-primary">
				<AbstractIcon name={icons.Globe.name} width="22" height="22" aria-hidden="true" />
				<h2 class="text-lg font-semibold text-base-content">Launch in your browser</h2>
			</div>
			<p class="mt-3 text-sm text-base-content/70">
				Sign in, complete your business profile, paste post URLs from connected accounts, and enter the
				free review queue.
			</p>
			<Button href={browserLaunchHref} variant="primary" class="mt-6 w-full">
				Continue in browser
			</Button>
		</article>

		<article class="rounded-2xl border border-base-300 bg-base-100 p-6 shadow-sm">
			<div class="flex items-center gap-2 text-primary">
				<AbstractIcon name={icons.Bot.name} width="22" height="22" aria-hidden="true" />
				<h2 class="text-lg font-semibold text-base-content">Launch from your agent</h2>
			</div>
			<p class="mt-3 text-sm text-base-content/70">
				Connect OpenQuok MCP, draft your product profile and launch plan, then approve the submission in
				<InternalLink href={submitNewPath} class="font-medium underline">/submit/new</InternalLink>.
			</p>
			<Button href={mcpSetupHref} variant="outline" class="mt-6 w-full" target="_blank">
				MCP setup docs
			</Button>
		</article>
	</div>
</div>