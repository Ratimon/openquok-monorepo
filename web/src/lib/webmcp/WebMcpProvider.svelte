<script lang="ts">
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	import { docsConfig } from '$lib/docs/constants';
	import { registerCatalogWebMcpTools } from '$lib/webmcp/registerCatalogWebMcpTools';
	import { registerPublicPseoWebMcpTools } from '$lib/webmcp/registerPublicPseoWebMcpTools';
	import { registerRouteScopedWebMcpTools } from '$lib/webmcp/registerRouteScopedWebMcpTools';

	let enabled = $derived(docsConfig.site.webMcpEnabled === true);
	let siteUrl = $derived(page.url.origin);
	let pathname = $derived(page.url.pathname);

	const navigate = (path: string) => goto(path);

	onMount(() => {
		if (!enabled) return;

		const origin = page.url.origin;
		const globalCleanups = [
			registerCatalogWebMcpTools(origin),
			registerPublicPseoWebMcpTools({ siteUrl: origin, pathname: '', navigate })
		];

		return () => {
			for (const cleanup of globalCleanups) cleanup();
		};
	});

	$effect(() => {
		if (!enabled || typeof document === 'undefined') return;
		return registerRouteScopedWebMcpTools({ siteUrl, pathname, navigate });
	});
</script>