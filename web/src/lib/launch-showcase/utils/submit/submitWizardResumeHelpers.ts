import type { LaunchShowcaseRepository } from '$lib/launch-showcase/LaunchShowcase.repository';
import type { LaunchShowcaseWorkspaceEntryViewModel } from '$lib/launch-showcase/launch-showcase.types';

/** First non-empty showcase post URL on a product detail payload (resume submit wizard). */
export function firstShowcasePostUrlFromProduct(
	productVm: Awaited<ReturnType<LaunchShowcaseRepository['getProductBySlug']>>
): string {
	if (!productVm?.postGroups?.length) return '';
	for (const group of productVm.postGroups) {
		for (const post of group.posts) {
			const url = post.postUrl?.trim();
			if (url) return url;
		}
	}
	return '';
}

/** Prefer ingested showcase post URL; fall back to DB draft columns on the entry row. */
export function resolveLeadPostUrlForResume(
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'draftLeadPostUrl'>,
	ingestedShowcasePostUrl: string
): string {
	const fromProduct = ingestedShowcasePostUrl.trim();
	if (fromProduct) return fromProduct;
	return entry.draftLeadPostUrl?.trim() ?? '';
}

export function resolveDraftIntegrationIdForResume(
	entry: Pick<LaunchShowcaseWorkspaceEntryViewModel, 'draftIntegrationId'>,
	currentIntegrationId: string
): string {
	if (currentIntegrationId.trim()) return currentIntegrationId.trim();
	return entry.draftIntegrationId?.trim() ?? '';
}