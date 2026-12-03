import type { SearchAction, WithActionConstraints } from 'schema-dts';

/** Sitelinks search box JSON-LD for the home `WebSite` node (`/blog?q=`). */
export function createWebSiteBlogSearchAction(siteOrigin: string): SearchAction {
	const action = {
		'@type': 'SearchAction',
		target: `${siteOrigin}/blog?q={search_term_string}`,
		'target-input': {
			'@type': 'PropertyValueSpecification',
			valueRequired: true,
			valueName: 'search_term_string'
		}
	} satisfies WithActionConstraints<SearchAction>;

	return action as SearchAction;
}