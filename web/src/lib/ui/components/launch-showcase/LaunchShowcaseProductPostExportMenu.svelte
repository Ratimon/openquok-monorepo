<script lang="ts">
	import type { LaunchShowcaseProductPostExportContext } from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExport';
	import type { LaunchShowcaseProductPostViewModel } from '$lib/launch-showcase/launch-showcase.types';
	import {
		buildLaunchShowcaseProductPostExportRecord,
		downloadLaunchShowcaseProductPostExport,
		launchShowcaseProductPostExportAsCsv,
		launchShowcaseProductPostExportAsJson,
		launchShowcaseProductPostExportFilename,
		launchShowcaseProductPostExportForAgent
	} from '$lib/launch-showcase/utils/product/launchShowcaseProductPostExport';

	import { icons } from '$data/icons';
	import { copyToClipboard } from '$lib/utils/clipboard';

	import AbstractIcon from '$lib/ui/icons/AbstractIcon.svelte';
	import * as DropdownMenu from '$lib/ui/dropdown-menu';
	import { toast } from '$lib/ui/sonner';

	type Props = {
		post: LaunchShowcaseProductPostViewModel;
		exportContext: LaunchShowcaseProductPostExportContext;
	};

	let { post, exportContext }: Props = $props();

	const exportRecord = $derived(
		buildLaunchShowcaseProductPostExportRecord(post, exportContext)
	);

	function exportCsv(): void {
		const content = launchShowcaseProductPostExportAsCsv(exportRecord);
		downloadLaunchShowcaseProductPostExport({
			content,
			filename: launchShowcaseProductPostExportFilename(post, exportContext, 'csv'),
			mimeType: 'text/csv;charset=utf-8'
		});
		toast.success('CSV download started.');
	}

	function exportJson(): void {
		const content = launchShowcaseProductPostExportAsJson(exportRecord);
		downloadLaunchShowcaseProductPostExport({
			content,
			filename: launchShowcaseProductPostExportFilename(post, exportContext, 'json'),
			mimeType: 'application/json;charset=utf-8'
		});
		toast.success('JSON download started.');
	}

	async function copyForAgent(): Promise<void> {
		const text = launchShowcaseProductPostExportForAgent(exportRecord);
		const ok = await copyToClipboard(text);
		if (ok) {
			toast.success('Copied for your AI agent.');
		} else {
			toast.error('Could not copy to clipboard.');
		}
	}
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="btn btn-outline btn-xs gap-1 border-base-300/80 bg-base-100 font-medium text-base-content/80 hover:bg-base-200/60"
		aria-label="Export post"
		onclick={(event) => event.stopPropagation()}
	>
		<AbstractIcon name={icons.Share2.name} class="size-3.5" width="14" height="14" aria-hidden="true" />
		Export
		<AbstractIcon
			name={icons.ChevronDown.name}
			class="size-3 opacity-70"
			width="12"
			height="12"
			aria-hidden="true"
		/>
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-52">
		<DropdownMenu.Item class="gap-2" onclick={() => exportCsv()}>
			<AbstractIcon name={icons.Table.name} class="size-4" width="16" height="16" />
			Export as CSV
		</DropdownMenu.Item>
		<DropdownMenu.Item class="gap-2" onclick={() => exportJson()}>
			<AbstractIcon name={icons.Braces.name} class="size-4" width="16" height="16" />
			Export as JSON
		</DropdownMenu.Item>
		<DropdownMenu.Item class="gap-2" onclick={() => void copyForAgent()}>
			<AbstractIcon name={icons.Bot.name} class="size-4" width="16" height="16" />
			Copy for AI agent
		</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>