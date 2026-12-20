<script lang="ts">
	import type { Snippet } from 'svelte';

	import LaunchDirectoryThemeScope from '$lib/ui/components/launch-showcase/LaunchDirectoryThemeScope.svelte';

	type Props = { children: Snippet };

	let { children }: Props = $props();
</script>

<LaunchDirectoryThemeScope fullHeight>
	{@render children()}
</LaunchDirectoryThemeScope>