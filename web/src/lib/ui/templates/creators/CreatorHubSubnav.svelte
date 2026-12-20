<script lang="ts">
	import {
		getRootPathPublicCreator,
		getRootPathPublicCreatorHelpfulNotes,
		getRootPathPublicCreatorTopPosts
	} from '$lib/area-public/constants/getRootPathPublicCreators';
	import { url } from '$lib/utils/path';

	type Active = 'overview' | 'top-posts' | 'helpful-notes';

	type Props = {
		username: string;
		active: Active;
	};

	let { username, active }: Props = $props();

	const overviewHref = $derived(url(`/${getRootPathPublicCreator(username)}`));
	const topPostsHref = $derived(url(`/${getRootPathPublicCreatorTopPosts(username)}`));
	const helpfulNotesHref = $derived(url(`/${getRootPathPublicCreatorHelpfulNotes(username)}`));

	function linkClass(isActive: boolean): string {
		return isActive
			? 'border-primary text-primary font-medium'
			: 'border-transparent text-base-content/70 hover:border-base-content/20 hover:text-base-content';
	}
</script>

<nav class="flex flex-wrap gap-x-4 gap-y-2 border-b border-base-content/10" aria-label="Creator sections">
	<a href={overviewHref} class="border-b-2 px-1 pb-3 text-sm {linkClass(active === 'overview')}">
		Overview
	</a>
	<a href={topPostsHref} class="border-b-2 px-1 pb-3 text-sm {linkClass(active === 'top-posts')}">
		Top posts
	</a>
	<a
		href={helpfulNotesHref}
		class="border-b-2 px-1 pb-3 text-sm {linkClass(active === 'helpful-notes')}"
	>
		Helpful notes
	</a>
</nav>