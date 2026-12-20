<script lang="ts">
	import type { Snippet } from 'svelte';

	type Props = {
		children: Snippet;
		/** When true, scope fills at least the viewport main column (public product/chart pages). */
		fullHeight?: boolean;
	};

	let { children, fullHeight = false }: Props = $props();
</script>

<!-- Theme comes from `html[data-theme]` (see appThemes + ThemeSwitcher). This wrapper only provides layout/surface. -->
<div
	class="launch-directory-theme bg-base-100 text-base-content {fullHeight ? 'min-h-screen' : 'min-h-full'}"
>
	{@render children()}
</div>