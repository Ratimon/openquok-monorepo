export type SocialShareNetwork = 'x' | 'facebook' | 'linkedin';

/** Intent URLs for sharing a public page on social networks (opens in a new tab). */
export function buildSocialShareIntentUrl(
	network: SocialShareNetwork,
	pageUrl: string,
	title: string
): string {
	const encodedUrl = encodeURIComponent(pageUrl);
	const encodedTitle = encodeURIComponent(title.trim());

	switch (network) {
		case 'x':
			return `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`;
		case 'facebook':
			return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`;
		case 'linkedin':
			return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
	}
}