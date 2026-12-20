/** Route segment for the public creators hub (no leading slash). */
export function getRootPathPublicCreators(): string {
	return 'creators';
}

/** Public creator profile page: `creators/{username}` (no leading slash). */
export function getRootPathPublicCreator(username: string): string {
	return `${getRootPathPublicCreators()}/${encodeURIComponent(username)}`;
}

/** Public building block detail: `creators/{username}/building-blocks/{slug}` (no leading slash). */
export function getRootPathPublicCreatorBuildingBlock(
	username: string,
	listingSlug: string
): string {
	return `${getRootPathPublicCreator(username)}/building-blocks/${encodeURIComponent(listingSlug)}`;
}

/** Public playbook detail: `creators/{username}/playbooks/{slug}` (no leading slash). */
export function getRootPathPublicCreatorPlaybook(username: string, listingSlug: string): string {
	return `${getRootPathPublicCreator(username)}/playbooks/${encodeURIComponent(listingSlug)}`;
}

/** Public creator chart posts: `creators/{username}/top-posts`. */
export function getRootPathPublicCreatorTopPosts(username: string): string {
	return `${getRootPathPublicCreator(username)}/top-posts`;
}

/** Public creator community notes: `creators/{username}/helpful-notes`. */
export function getRootPathPublicCreatorHelpfulNotes(username: string): string {
	return `${getRootPathPublicCreator(username)}/helpful-notes`;
}
