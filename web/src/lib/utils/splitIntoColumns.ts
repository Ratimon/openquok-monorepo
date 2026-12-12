/** Split items into vertical columns with balanced counts (difference ≤ 1 per column). */
export function splitIntoColumns<T>(items: readonly T[], columnCount: number): T[][] {
	if (columnCount <= 0 || items.length === 0) return [];
	const size = Math.ceil(items.length / columnCount);
	return Array.from({ length: columnCount }, (_, index) =>
		items.slice(index * size, (index + 1) * size)
	).filter((column) => column.length > 0);
}

/**
 * Nav dropdowns use `grid-cols-2 sm:grid-cols-3` (or `grid-cols-1 sm:grid-cols-2`).
 * Slice count must match visible grid columns or wrapped stacks pile on the left.
 */
export function effectiveColumnCountForNavGrid(configuredColumnCount: number, isSmUp: boolean): number {
	if (configuredColumnCount <= 1) return configuredColumnCount;
	if (isSmUp) return configuredColumnCount;
	if (configuredColumnCount >= 3) return 2;
	return 1;
}