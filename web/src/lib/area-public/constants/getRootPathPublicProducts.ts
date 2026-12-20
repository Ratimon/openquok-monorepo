/** Route segment for the public products hub (no leading slash). */
export function getRootPathPublicProducts(): string {
	return 'products';
}

/** All categories index: `products/categories`. */
export function getRootPathPublicProductsCategories(): string {
	return `${getRootPathPublicProducts()}/categories`;
}

/** Products in one curated category: `products/categories/{categorySlug}`. */
export function getRootPathPublicProductsCategory(categorySlug: string): string {
	return `${getRootPathPublicProductsCategories()}/${encodeURIComponent(categorySlug)}`;
}

/** All tags index: `products/tags`. */
export function getRootPathPublicProductsTags(): string {
	return `${getRootPathPublicProducts()}/tags`;
}

/** Products with one tag: `products/tags/{tagSlug}`. */
export function getRootPathPublicProductsTag(tagSlug: string): string {
	return `${getRootPathPublicProductsTags()}/${encodeURIComponent(tagSlug)}`;
}

/** Approved product detail: `products/{listingSlug}`. */
export function getRootPathPublicProductDetail(listingSlug: string): string {
	return `${getRootPathPublicProducts()}/${encodeURIComponent(listingSlug)}`;
}