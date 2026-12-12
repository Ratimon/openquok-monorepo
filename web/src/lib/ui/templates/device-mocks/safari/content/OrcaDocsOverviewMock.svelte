<script lang="ts">
	import { icons } from '$data/icons';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';

	const navItems = ['What is Orca?', 'Install', 'Worktrees', 'Bots'];
	const sidebarSections = [
		{
			title: 'Getting started',
			links: ['Install', 'Your first session', 'Remote hosts']
		},
		{
			title: 'Capabilities',
			links: ['Parallel agents', 'Worktree terminals', 'Mobile companion']
		}
	];

	const actionCards = [
		{
			iconName: icons.CustomizedDrawnLaptop.name,
			title: 'macOS, Windows, Linux',
			description: 'Open-source agent IDE with GPU terminal and embedded browser.'
		},
		{
			iconName: icons.FolderCode.name,
			title: 'Git worktrees',
			description: 'Each workspace is its own branch until you merge.'
		},
		{
			iconName: icons.Sparkles.name,
			title: 'Agent skills',
			description: 'Drop openquok-core into ~/.claude/skills or .claude/skills in the worktree.'
		}
	];
</script>

<div
	class="pointer-events-none flex h-full min-h-full select-none flex-col bg-[#0f1419] text-lg text-white"
>
	<header class="flex items-center gap-4 border-b border-white/10 px-6 py-4">
		<AbstractIcon name={icons.Orca.name} class="size-8 shrink-0" width="32" height="32" />
		<div
			class="flex min-w-0 flex-1 items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-xl text-white/50"
		>
			<AbstractIcon name={icons.Search.name} class="size-5 shrink-0" width="20" height="20" />
			<span>Search docs…</span>
		</div>
	</header>

	<nav class="flex gap-6 overflow-hidden border-b border-white/10 px-6 py-3 text-lg text-white/50">
		{#each navItems as item, index (item)}
			<span class={index === 0 ? 'font-semibold text-white' : ''}>{item}</span>
		{/each}
	</nav>

	<div class="flex min-h-0 flex-1">
		<aside class="hidden w-56 shrink-0 border-r border-white/10 p-5 text-base text-white/60 sm:block">
			{#each sidebarSections as section (section.title)}
				<p class="mb-2 font-semibold text-white/80">{section.title}</p>
				<ul class="mb-5 space-y-1.5">
					{#each section.links as link (link)}
						<li>{link}</li>
					{/each}
				</ul>
			{/each}
		</aside>

		<main class="min-w-0 flex-1 space-y-6 overflow-hidden p-6">
			<h1 class="text-3xl font-semibold tracking-tight">What is Orca?</h1>
			<p class="max-w-xl text-lg leading-relaxed text-white/70">
				Run Claude Code, Codex, and other coding agents side by side in isolated git worktrees.
			</p>
			<div class="grid gap-4 md:grid-cols-3">
				{#each actionCards as card (card.title)}
					<div class="rounded-xl border border-white/10 bg-white/5 p-4">
						<AbstractIcon
							name={card.iconName}
							class="mb-3 size-6 text-cyan-400"
							width="24"
							height="24"
						/>
						<p class="font-semibold text-white">{card.title}</p>
						<p class="mt-1 text-base text-white/60">{card.description}</p>
					</div>
				{/each}
			</div>
		</main>
	</div>
</div>