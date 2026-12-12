import { browser } from '$app/environment';

const SM_MEDIA_QUERY = '(min-width: 640px)';

export function useNavDropdownSmBreakpoint() {
	let isSmUp = $state(
		browser ? window.matchMedia(SM_MEDIA_QUERY).matches : false
	);

	$effect(() => {
		if (!browser) return;
		const mediaQuery = window.matchMedia(SM_MEDIA_QUERY);
		const sync = () => {
			isSmUp = mediaQuery.matches;
		};
		sync();
		mediaQuery.addEventListener('change', sync);
		return () => mediaQuery.removeEventListener('change', sync);
	});

	return {
		get isSmUp() {
			return isSmUp;
		}
	};
}