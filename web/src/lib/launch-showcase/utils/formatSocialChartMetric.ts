export function formatSocialChartCount(value: number): string {
	if (!Number.isFinite(value)) return '0';
	if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
	if (value >= 10_000) return `${Math.round(value / 1_000)}K`;
	if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
	return String(Math.round(value));
}

export function formatSocialChartRankDelta(delta: number | null): string | null {
	if (delta == null) return 'New';
	if (delta > 0) return `+${delta}`;
	if (delta < 0) return `${delta}`;
	return '—';
}