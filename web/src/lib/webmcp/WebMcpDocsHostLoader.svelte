<script lang="ts">
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import type { Component } from 'svelte';

	/** Client-only lazy host — keeps node-backed docs MCP executors out of the docs layout SSR graph. */
	let Host = $state<Component | null>(null);

	onMount(() => {
		if (!browser) return;
		void import('$lib/webmcp/WebMcpDocsHost.svelte')
			.then((mod) => {
				Host = mod.default;
			})
			.catch((err) => {
				if (import.meta.env.DEV) {
					console.warn('[WebMCP] Failed to load WebMcpDocsHost chunk', err);
				}
			});
	});
</script>

{#if Host}
	<Host />
{/if}