import { browser } from '$app/environment';
import { afterNavigate } from '$app/navigation';

import { syncDocumentThemeToRouteDefault } from '$lib/ui/daisyui/appThemes';

/** Client-only: keep `html[data-theme]` aligned with route defaults until the user uses the theme switcher. */
export function registerAppThemeRouteSync(): void {
	if (!browser) return;

	syncDocumentThemeToRouteDefault(window.location.pathname);

	afterNavigate(({ to }) => {
		if (!to) return;
		syncDocumentThemeToRouteDefault(to.url.pathname);
	});
}