<script lang="ts">
	import { browser } from '$app/environment';
	import { onMount } from 'svelte';
	import type { Component } from 'svelte';

	/** Client-only lazy host — keeps node-backed MCP executors out of the public layout SSR graph. */
	let Provider = $state<Component | null>(null);

	onMount(() => {
		if (!browser) return;
		void import('$lib/webmcp/WebMcpProvider.svelte')
			.then((mod) => {
				Provider = mod.default;
			})
			.catch((err) => {
				if (import.meta.env.DEV) {
					console.warn('[WebMCP] Failed to load WebMcpProvider chunk', err);
				}
			});
	});
</script>

{#if Provider}
	<Provider />
{/if}