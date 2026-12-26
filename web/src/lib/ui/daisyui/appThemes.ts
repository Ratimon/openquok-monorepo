import { getRootPathAccount, getRootPathProducts } from '$lib/area-protected/getRootPathProtectedArea';
import { isLaunchDirectoryPublicPathname } from '$lib/launch-showcase/utils/shared/isLaunchDirectoryPublicPathname';
import { route } from '$lib/utils/path';

export const THEME_STORAGE_KEY = 'theme';
export const THEME_USER_SET_KEY = 'theme_user_set';

export const DAISYUI_APP_THEMES = ['forest', 'light', 'lemonade'] as const;
export type DaisyuiAppTheme = (typeof DAISYUI_APP_THEMES)[number];

export const MARKETING_DEFAULT_THEME = 'forest' satisfies DaisyuiAppTheme;
export const LAUNCH_DIRECTORY_DEFAULT_THEME = 'lemonade' satisfies DaisyuiAppTheme;

export function isDaisyuiAppTheme(value: string): value is DaisyuiAppTheme {
	return (DAISYUI_APP_THEMES as readonly string[]).includes(value);
}

export function isLightDaisyuiTheme(theme: string): boolean {
	return theme === 'light' || theme === 'lemonade';
}

/** Account product listing manager (`/account/products`, …). */
export function isLaunchDirectoryAccountProductsPathname(pathname: string): boolean {
	const base = route(`${getRootPathAccount()}/${getRootPathProducts()}`);
	const path = pathname.replace(/\/$/, '') || '/';
	return path === base || path.startsWith(`${base}/`);
}

export function isLaunchDirectoryRoutePathname(pathname: string): boolean {
	return (
		isLaunchDirectoryPublicPathname(pathname) || isLaunchDirectoryAccountProductsPathname(pathname)
	);
}

export function resolveRouteDefaultTheme(pathname: string): DaisyuiAppTheme {
	return isLaunchDirectoryRoutePathname(pathname)
		? LAUNCH_DIRECTORY_DEFAULT_THEME
		: MARKETING_DEFAULT_THEME;
}

export function isThemeUserSet(): boolean {
	if (typeof window === 'undefined') return false;
	try {
		return localStorage.getItem(THEME_USER_SET_KEY) === 'true';
	} catch {
		return false;
	}
}

export function markThemeUserSet(): void {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(THEME_USER_SET_KEY, 'true');
	} catch {
		/* ignore */
	}
}

export function readStoredTheme(): DaisyuiAppTheme | null {
	if (typeof window === 'undefined') return null;
	try {
		const stored = localStorage.getItem(THEME_STORAGE_KEY);
		if (stored && isDaisyuiAppTheme(stored)) return stored;
	} catch {
		/* ignore */
	}
	return null;
}

type ApplyThemeOptions = {
	/** When false, only updates `html[data-theme]` (route defaults). Default true for the switcher. */
	persist?: boolean;
};

export function applyTheme(theme: DaisyuiAppTheme, options?: ApplyThemeOptions): void {
	if (typeof document === 'undefined') return;
	document.documentElement.setAttribute('data-theme', theme);
	if (options?.persist === false) return;
	try {
		localStorage.setItem(THEME_STORAGE_KEY, theme);
	} catch {
		/* ignore */
	}
}

/**
 * Apply the route’s default theme on `html`: lemonade on launch-directory routes (incl. `/`), forest elsewhere.
 * Does not read or write theme `localStorage` — navigation always wins over a prior switcher choice.
 */
export function syncDocumentThemeToRouteDefault(pathname: string): void {
	if (typeof document === 'undefined') return;
	applyTheme(resolveRouteDefaultTheme(pathname), { persist: false });
}

export function getNextTheme(current: string): DaisyuiAppTheme {
	const i = DAISYUI_APP_THEMES.indexOf(
		isDaisyuiAppTheme(current) ? current : MARKETING_DEFAULT_THEME
	);
	return DAISYUI_APP_THEMES[(i + 1) % DAISYUI_APP_THEMES.length];
}

/**
 * Apply stored user theme, or a fixed default, or the current route default when `defaultTheme` is omitted.
 */
export function ensureDefaultTheme(defaultTheme?: DaisyuiAppTheme): void {
	if (typeof document === 'undefined') return;
	if (defaultTheme) {
		applyTheme(defaultTheme, { persist: false });
		return;
	}
	syncDocumentThemeToRouteDefault(window.location.pathname);
}