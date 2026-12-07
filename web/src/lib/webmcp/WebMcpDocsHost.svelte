<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';

	import { docsConfig } from '$lib/docs/constants';
	import { createBrowserDocsToolDeps } from '$lib/docs/mcp/docsToolExecutors';
	import { registerDocsWebMcpTools } from '$lib/webmcp/registerDocsWebMcpTools';

	let enabled = $derived(docsConfig.site.webMcpEnabled === true);

	onMount(() => {
		if (!enabled) return;
		const deps = createBrowserDocsToolDeps(page.url.origin);
		return registerDocsWebMcpTools(deps);
	});
</script>