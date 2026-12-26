export type DeleteWorkspaceEntryModalData = {
	entryId: string;
	productName: string;
	slug: string;
};

export type DeleteWorkspaceEntryModalResult = {
	success: boolean;
	message: string;
};