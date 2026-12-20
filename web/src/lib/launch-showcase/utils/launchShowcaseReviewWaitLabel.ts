import type { LaunchShowcaseSku } from '$lib/launch-showcase/launch-showcase.types';

/** Human-readable review SLA copy for queued chart listings (matches launch-directory docs). */
export function launchShowcaseReviewWaitLabel(launchSku: LaunchShowcaseSku): string {
	return launchSku === 'free' ? '1–2 weeks' : '1–2 days';
}

export function launchShowcaseSubmittedToastMessage(launchSku: LaunchShowcaseSku): string {
	const wait = launchShowcaseReviewWaitLabel(launchSku);
	return `The listing is submitted. Wait for ${wait} for approval.`;
}