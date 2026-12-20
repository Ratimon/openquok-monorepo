/** Free workspaces without an active subscription or paid trial — scheduler and directory auto-submit stay locked. */
export function isSubscriptionSchedulerLocked(restrictFreeUser: boolean): boolean {
	return restrictFreeUser;
}