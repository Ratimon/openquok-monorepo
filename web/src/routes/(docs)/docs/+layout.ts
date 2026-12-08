import {
	docsTabs,
	generateNavigationFromSidebar,
	getDocsTabIdFromPathname,
	getNavigationForPath,
	preloadDocsRegistry,
	resolveDocsLocaleFromPathname
} from '$lib/docs/index';
import { docsSidebarMerged } from '$lib/docs/constants';
import type { LayoutLoad } from './$types';

export const prerender = true;

export const load: LayoutLoad = async ({ url }) => {
	const pathname = url.pathname;
	const locale = resolveDocsLocaleFromPathname(pathname);
	await preloadDocsRegistry(locale);
	return {
		navigation: getNavigationForPath(pathname, locale),
		navigationSearchIndex: generateNavigationFromSidebar(docsSidebarMerged, locale),
		activeDocsTabId: getDocsTabIdFromPathname(pathname),
		docsTabs,
		locale
	};
};
