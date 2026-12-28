export const postsLimitKey = Symbol('postsLimit');

/** Warning outline when create-post or calendar is upgrade-gated. */
export const SCHEDULING_LOCKED_BUTTON_CLASS =
	'border-warning/35 bg-warning/5 text-warning hover:border-warning/50 hover:bg-warning/10';

/** Monthly scheduling cap and subscription scheduler gate; set by {@link PostsLimitProvider}. */
export type PostsLimitContext = {
	isSchedulerAccessBlocked: () => boolean;
	isPostsLimitFull: () => boolean;
	isCreatePostLocked: () => boolean;
	/** Lock icon + upgrade styling for create-post actions. */
	createPostActionLabel: (defaultLabel: string) => string;
	isCalendarLocked: () => boolean;
	openUpgradeDialog: () => void;
	tryCreatePost: (run: () => void | Promise<void>) => void;
	tryOpenCalendar: (run: () => void | Promise<void>) => void;
	/** Optimistically adjust `posts.used` for draft ↔ scheduled moves and new schedules. */
	adjustPostsUsedThisMonth: (delta: number) => void;
};