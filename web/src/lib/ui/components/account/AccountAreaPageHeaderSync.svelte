<script lang="ts">
	import {
		accountAreaPageHeaderPresenter,
		type AccountAreaBreadcrumbLink
	} from '$lib/area-protected/AccountAreaPageHeader.presenter.svelte';
	import type { PublicHeroStyledSegment } from '$lib/ui/templates/titles/publicHeroTitle.types';

	type Props = {
		title: string;
		titleStyledSegments?: PublicHeroStyledSegment[];
		currentPageLabel?: string;
		intermediateBreadcrumbs?: AccountAreaBreadcrumbLink[];
		linkHome?: boolean;
		headingId?: string;
		description?: string | null;
		actionLabel?: string | null;
		onAction?: (() => void) | null;
	};

	let {
		title,
		titleStyledSegments,
		currentPageLabel,
		intermediateBreadcrumbs,
		linkHome = true,
		headingId,
		description = null,
		actionLabel = null,
		onAction = null
	}: Props = $props();

	$effect(() => {
		accountAreaPageHeaderPresenter.set({
			title,
			titleStyledSegments,
			currentPageLabel,
			intermediateBreadcrumbs,
			linkHome,
			headingId,
			description,
			actionLabel,
			onAction
		});
		return () => {
			accountAreaPageHeaderPresenter.clear();
		};
	});
</script>
