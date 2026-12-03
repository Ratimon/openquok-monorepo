import type { ListItem } from 'schema-dts';

import { expect } from 'vitest';

/** Runtime shape returned by `createPublicHeroStatBadgesSEOSchema` (tests only). */
export type HeroStatBadgesItemListNode = {
	'@type': 'ItemList';
	itemListElement: ListItem[];
};

/**
 * Read `itemListElement` from hero-stat JSON-LD without fighting `schema-dts` ItemList unions.
 */
export function listItemsFromHeroStatBadgeSchema(
	node: HeroStatBadgesItemListNode | null
): ListItem[] {
	expect(node).not.toBeNull();
	if (node == null) {
		return [];
	}
	const raw = node.itemListElement;
	expect(Array.isArray(raw)).toBe(true);
	return raw;
}