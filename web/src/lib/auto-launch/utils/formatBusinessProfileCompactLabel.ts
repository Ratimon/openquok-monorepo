/** Short label for profile pickers: name and tagline only (no URL). */
export function formatBusinessProfileCompactLabel(
	name: string,
	tagline: string | null | undefined
): string {
	const trimmedName = name.trim();
	const trimmedTagline = tagline?.trim();
	if (!trimmedTagline) return trimmedName;
	return `${trimmedName} - ${trimmedTagline}`;
}