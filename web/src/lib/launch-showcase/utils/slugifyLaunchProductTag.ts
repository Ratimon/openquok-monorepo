/** Mirrors Postgres `launch_showcase_slugify_tag` and backend `slugifyLaunchProductTag`. */
export function slugifyLaunchProductTag(label: string): string {
	const trimmed = label.trim();
	if (!trimmed) return '';
	const slug = trimmed
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
	return slug;
}