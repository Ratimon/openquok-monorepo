<script lang="ts">
	import type { CatalogHubNavCounts } from '$lib/ui/templates/public-hub/catalogHubNavCounts.types';

	import { getRootPathPublicBuildingBlocks } from '$lib/area-public/constants/getRootPathPublicBuildingBlocks';
	import { getRootPathPublicPlaybooks } from '$lib/area-public/constants/getRootPathPublicPlaybooks';
	import { cn } from '$lib/ui/helpers/common';
	import { route, url } from '$lib/utils/path';

	type ActiveHub = 'playbooks' | 'building-blocks';

	type Props = {
		active: ActiveHub;
		counts?: CatalogHubNavCounts | null;
		class?: string;
	};

	let { active, counts = null, class: className = '' }: Props = $props();

	// /playbooks
	const rootPathPublicPlaybooks = getRootPathPublicPlaybooks();
	const playbooksHubPath = route(rootPathPublicPlaybooks);
	const playbooksHubHref = url(playbooksHubPath);

	// /building-blocks
	const rootPathPublicBuildingBlocks = getRootPathPublicBuildingBlocks();
	const buildingBlocksHubPath = route(rootPathPublicBuildingBlocks);
	const buildingBlocksHubHref = url(buildingBlocksHubPath);

	function navLabel(id: ActiveHub, label: string): string {
		if (!counts) return label;
		const value = id === 'playbooks' ? counts.playbooks : counts.buildingBlocks;
		return `${value.toLocaleString()} ${label}`;
	}

	const links = $derived([
		{ id: 'playbooks' as const, label: 'Playbooks', href: playbooksHubHref },
		{ id: 'building-blocks' as const, label: 'Building Blocks', href: buildingBlocksHubHref }
	]);
</script>

<nav
	class={cn('flex flex-wrap justify-center gap-2', className)}
	aria-label="Playbooks and building blocks"
>
	{#each links as link (link.id)}
		<a
			href={link.href}
			class={cn(
				'btn btn-sm rounded-full tabular-nums',
				active === link.id ? 'btn-primary' : 'btn-ghost border border-base-content/10'
			)}
			aria-current={active === link.id ? 'page' : undefined}
		>
			{navLabel(link.id, link.label)}
		</a>
	{/each}
</nav>