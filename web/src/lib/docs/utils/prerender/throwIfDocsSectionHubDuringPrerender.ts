import { building } from '$app/environment';
import { getAllDocs, isDocSectionHubSlug } from '$lib/docs/content';
import { error } from '@sveltejs/kit';

/**
 * Section index docs (e.g. `creating-posts` with child pages) must not be written during
 * prerender. A static file at `…/creating-posts` blocks child paths such as
 * `creating-posts/threads-and-comments` on Linux (see Kit route conflicts). Hubs still SSR
 * at runtime; `handleHttpError` + `isDocsSectionHubPathForPrerender` ignore this 404 in logs.
 */
export function throwIfDocsSectionHubDuringPrerender(slug: string, locale?: string): void {
	if (!building || !slug) return;

	const allSlugs = getAllDocs(locale).map((doc) => doc.slug);
	if (isDocSectionHubSlug(slug, allSlugs)) {
		throw error(404, `Docs section index (SSR-only): ${slug}`);
	}
}