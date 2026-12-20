<script lang="ts" module>
	export { THEME_STORAGE_KEY, THEME_USER_SET_KEY } from '$lib/ui/daisyui/appThemes';
	export { ensureDefaultTheme } from '$lib/ui/daisyui/appThemes';
</script>

<script lang="ts">
	import { onMount } from 'svelte';

	import {
		DAISYUI_APP_THEMES,
		applyTheme,
		getNextTheme,
		isDaisyuiAppTheme,
		markThemeUserSet,
		readStoredTheme,
		syncDocumentThemeToRouteDefault
	} from '$lib/ui/daisyui/appThemes';

	type Props = {
		/** 'dock' = compact for use inside floating dock (same icon size as other dock items) */
		variant?: 'default' | 'dock';
	};

	let { variant = 'default' }: Props = $props();

	const iconClass = $derived(variant === 'dock' ? 'size-5' : 'w-6 h-6');
	const buttonClass = $derived(
		variant === 'dock'
			? 'absolute inset-0 w-full h-full rounded-full min-w-0 min-h-0 p-0 flex items-center justify-center text-base-content/70 hover:text-base-content transition-colors'
			: 'p-2 rounded-md text-base-content/70 hover:bg-base-200 hover:text-base-content transition-colors'
	);

	let currentTheme = $state<string>('forest');

	function refreshCurrentTheme() {
		if (typeof document === 'undefined') return;
		currentTheme = document.documentElement.getAttribute('data-theme') ?? 'forest';
	}

	onMount(() => {
		syncDocumentThemeToRouteDefault(window.location.pathname);
		refreshCurrentTheme();
		const root = document.documentElement;
		const mo = new MutationObserver(refreshCurrentTheme);
		mo.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
		return () => mo.disconnect();
	});

	function handleClick() {
		const current =
			document.documentElement.getAttribute('data-theme') ??
			readStoredTheme() ??
			DAISYUI_APP_THEMES[0];
		markThemeUserSet();
		applyTheme(getNextTheme(current));
		refreshCurrentTheme();
	}

	const nextTheme = $derived(
		getNextTheme(isDaisyuiAppTheme(currentTheme) ? currentTheme : 'forest')
	);

	const ariaLabel = $derived(
		`Theme: ${currentTheme}. Switch to ${nextTheme} (cycles forest, light, lemonade).`
	);
</script>

<button id="theme-switcher" type="button" onclick={handleClick} aria-label={ariaLabel} class={buttonClass}>
	{#if nextTheme === 'light'}
		<svg class={iconClass} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width={2}
				d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
			/>
		</svg>
	{:else if nextTheme === 'lemonade'}
		<svg class={iconClass} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width={2}
				d="M12 3c4 0 7 2.5 8 6.5-1 4-4 6.5-8 7.5S4 14 3 9.5C4 5.5 8 3 12 3z"
			/>
			<path stroke-linecap="round" stroke-width={2} d="M12 3v13.5M8 8l8 7M16 8l-8 7" />
		</svg>
	{:else}
		<svg class={iconClass} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
			<path
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width={2}
				d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
			/>
		</svg>
	{/if}
</button>