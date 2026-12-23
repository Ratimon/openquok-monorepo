export function launchProductReviewStarLabel(stars: number): string {
	if (!Number.isFinite(stars) || stars < 1) return '';
	if (stars <= 1) return 'Poor';
	if (stars === 2) return 'Fair';
	if (stars === 3) return 'Average';
	if (stars === 4) return 'Very good';
	return 'Excellent';
}