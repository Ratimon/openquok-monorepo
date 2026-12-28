<script lang="ts">
	import type { DockNotificationsPreview } from '$lib/ui/floating-dock/types';

	import { untrack } from 'svelte';

	import NotificationDropdownPanel from '$lib/ui/components/notifications/NotificationDropdownPanel.svelte';
	import { ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS } from '$lib/ui/components/home/accountHomeDashboardTab';

	type Props = {
		preview: DockNotificationsPreview;
		/** When true, loads the paginated preview (same as opening the header bell). */
		active?: boolean;
	};

	let { preview, active = false }: Props = $props();

	$effect(() => {
		if (!active) return;
		untrack(() => {
			void preview.onOpen();
		});
	});
</script>

<div
	class="flex min-h-[min(50vh,28rem)] flex-col overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm"
>
	<div class="border-b border-base-300 px-4 py-3">
		<h2 id="account-home-notifications-heading" class={ACCOUNT_HOME_DASHBOARD_TAB_HEADING_CLASS}>
			Notifications
		</h2>
	</div>
	<div class="flex min-h-0 flex-1 flex-col">
		<NotificationDropdownPanel
			previewItemsVm={preview.items}
			previewLoading={preview.loading}
			previewEmptyMessage={preview.emptyMessage}
			totalItems={preview.total}
			currentPage={preview.currentPage}
			itemsPerPage={preview.itemsPerPage}
			totalPages={preview.totalPages}
			setCurrentPage={preview.setCurrentPage}
			setItemsPerPage={preview.setItemsPerPage}
			paginateToFirstPage={preview.paginateToFirstPage}
			paginateToLastPage={preview.paginateToLastPage}
			footerHref={preview.footerHref}
			footerLabel={preview.footerLabel}
			onDeleteNotification={preview.onDeleteNotification}
		/>
	</div>
</div>
