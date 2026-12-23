/** Extract a YouTube video id from common watch / short URLs for embeds. */
export function launchShowcaseYoutubeVideoId(postUrl: string): string | null {
	const trimmed = postUrl.trim();
	if (!trimmed) return null;
	try {
		const url = new URL(trimmed);
		const host = url.hostname.replace(/^www\./, '');
		if (host === 'youtu.be') {
			const id = url.pathname.replace(/^\//, '').split('/')[0];
			return id || null;
		}
		if (host === 'youtube.com' || host === 'm.youtube.com') {
			if (url.pathname.startsWith('/watch')) {
				return url.searchParams.get('v');
			}
			if (url.pathname.startsWith('/shorts/')) {
				return url.pathname.split('/')[2] ?? null;
			}
			if (url.pathname.startsWith('/embed/')) {
				return url.pathname.split('/')[2] ?? null;
			}
		}
	} catch {
		return null;
	}
	return null;
}