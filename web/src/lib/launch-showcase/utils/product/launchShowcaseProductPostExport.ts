import type { LaunchShowcaseNoteViewModel } from '$lib/launch-showcase/launch-showcase.types';
import type { LaunchShowcaseProductPostViewModel } from '$lib/area-public/PublicLaunchProductBySlugPage.presenter.svelte';
import { resolveLaunchShowcaseLeadPostPlatformLabel } from '$lib/launch-showcase/utils/chart/launchShowcaseLeadPostPreview';

export type LaunchShowcaseProductPostExportContext = {
	listingSlug: string;
	productName: string;
	postGroupId: string;
	publishedAt: string | null;
	onChart: boolean;
	communityNotes: LaunchShowcaseNoteViewModel[];
};

export type LaunchShowcaseProductPostExportRecord = {
	exportedAt: string;
	listing: {
		slug: string;
		productName: string;
		pageUrl: string;
	};
	postGroup: {
		id: string;
		publishedAt: string | null;
		onChart: boolean;
	};
	post: {
		id: string;
		platform: string;
		title: string | null;
		caption: string | null;
		postUrl: string;
		mediaKind: string;
	};
	communityNotes: Array<{
		id: string;
		questionText: string | null;
		body: string;
		score: number;
		ratingCount: number;
		createdAt: string;
	}>;
};

function csvCell(value: string): string {
	if (/[",\n\r]/.test(value)) {
		return `"${value.replace(/"/g, '""')}"`;
	}
	return value;
}

function safeFilenamePart(value: string): string {
	return value.replace(/[^a-z0-9-]+/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase();
}

export function buildLaunchShowcaseProductPostExportRecord(
	post: LaunchShowcaseProductPostViewModel,
	context: LaunchShowcaseProductPostExportContext
): LaunchShowcaseProductPostExportRecord {
	const platformLabel =
		resolveLaunchShowcaseLeadPostPlatformLabel(post.platform) ?? post.platform;
	const pageUrl =
		typeof window !== 'undefined' && window.location?.origin
			? `${window.location.origin}/products/${context.listingSlug}`
			: `/products/${context.listingSlug}`;

	return {
		exportedAt: new Date().toISOString(),
		listing: {
			slug: context.listingSlug,
			productName: context.productName,
			pageUrl
		},
		postGroup: {
			id: context.postGroupId,
			publishedAt: context.publishedAt,
			onChart: context.onChart
		},
		post: {
			id: post.id,
			platform: platformLabel,
			title: post.title?.trim() || null,
			caption: post.caption?.trim() || null,
			postUrl: post.postUrl,
			mediaKind: post.mediaKind
		},
		communityNotes: context.communityNotes.map((note) => ({
			id: note.id,
			questionText: note.questionText?.trim() || null,
			body: note.body.trim(),
			score: note.score,
			ratingCount: note.ratingCount,
			createdAt: note.createdAt
		}))
	};
}

export function launchShowcaseProductPostExportFilename(
	post: LaunchShowcaseProductPostViewModel,
	context: LaunchShowcaseProductPostExportContext,
	extension: 'csv' | 'json' | 'md'
): string {
	const slug = safeFilenamePart(context.listingSlug) || 'listing';
	const platform = safeFilenamePart(post.platform) || 'post';
	const shortId = safeFilenamePart(post.id.slice(0, 8)) || 'export';
	return `${slug}-${platform}-${shortId}.${extension}`;
}

export function launchShowcaseProductPostExportAsJson(
	record: LaunchShowcaseProductPostExportRecord
): string {
	return `${JSON.stringify(record, null, 2)}\n`;
}

export function launchShowcaseProductPostExportAsCsv(
	record: LaunchShowcaseProductPostExportRecord
): string {
	const row = {
		exported_at: record.exportedAt,
		listing_slug: record.listing.slug,
		product_name: record.listing.productName,
		product_page_url: record.listing.pageUrl,
		post_group_id: record.postGroup.id,
		post_group_published_at: record.postGroup.publishedAt ?? '',
		post_group_on_chart: record.postGroup.onChart ? 'true' : 'false',
		post_id: record.post.id,
		platform: record.post.platform,
		title: record.post.title ?? '',
		caption: record.post.caption ?? '',
		post_url: record.post.postUrl,
		media_kind: record.post.mediaKind,
		community_notes_json: JSON.stringify(record.communityNotes)
	};
	const headers = Object.keys(row);
	const values = headers.map((key) => csvCell(String(row[key as keyof typeof row])));
	return `${headers.join(',')}\n${values.join(',')}\n`;
}

export function launchShowcaseProductPostExportForAgent(
	record: LaunchShowcaseProductPostExportRecord
): string {
	const lines: string[] = [
		'# OpenQuok product post export',
		'',
		`Product: ${record.listing.productName} (${record.listing.pageUrl})`,
		`Post group: ${record.postGroup.id}${record.postGroup.onChart ? ' · on leaderboard' : ''}`,
		record.postGroup.publishedAt ? `Published: ${record.postGroup.publishedAt}` : null,
		'',
		'## Post',
		`- Platform: ${record.post.platform}`,
		record.post.title ? `- Title: ${record.post.title}` : null,
		`- URL: ${record.post.postUrl}`,
		`- Media: ${record.post.mediaKind}`,
		record.post.caption ? `- Caption: ${record.post.caption}` : null,
		'',
		'## Community notes'
	].filter((line): line is string => line != null);

	if (record.communityNotes.length === 0) {
		lines.push('- (none yet)');
	} else {
		for (const note of record.communityNotes) {
			lines.push('');
			if (note.questionText) {
				lines.push(`**Q:** ${note.questionText}`);
			}
			lines.push(note.body);
			lines.push(`_Score ${note.score} · ${note.ratingCount} rating${note.ratingCount === 1 ? '' : 's'}_`);
		}
	}

	lines.push('', '_Paste into your AI agent (ChatGPT, Claude, etc.) for analysis or follow-ups._');
	return `${lines.join('\n')}\n`;
}

export function downloadLaunchShowcaseProductPostExport(params: {
	content: string;
	filename: string;
	mimeType: string;
}): void {
	if (typeof document === 'undefined') return;
	const blob = new Blob([params.content], { type: params.mimeType });
	const href = URL.createObjectURL(blob);
	const anchor = document.createElement('a');
	anchor.href = href;
	anchor.download = params.filename;
	anchor.rel = 'noopener noreferrer';
	document.body.appendChild(anchor);
	anchor.click();
	anchor.remove();
	URL.revokeObjectURL(href);
}